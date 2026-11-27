"""
Predictive Topography Flooding Engine
=======================================
Algorithm:
  1. Cluster active high/critical reports using DBSCAN-style spatial grouping
  2. For each cluster, call Google Elevation API for surrounding grid points
  3. Identify low-lying neighbours (≤ THRESHOLD metres below cluster centre)
  4. Fetch live precipitation from OpenWeatherMap
  5. Compute flood probability = f(elevation_delta, report_density, rain_intensity)
  6. Upsert PredictionZone rows; emit WebSocket broadcast to connected clients

This runs as a Celery periodic task every 5 minutes.
"""

from __future__ import annotations

import asyncio
import json
import logging
import math
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.report import WaterReport, PredictionZone, SeverityEnum

logger   = logging.getLogger(__name__)
settings = get_settings()

# ── Grid sampling parameters ──────────────────────────────────────────────────
ELEVATION_GRID_STEPS = 8          # 8×8 grid around cluster centre
GRID_RADIUS_METERS   = 500.0      # sample within 500 m radius


class FloodPredictionEngine:
    """
    Stateless service — call predict_flood_zones() to run one cycle.
    """

    def __init__(self) -> None:
        self.http = httpx.AsyncClient(timeout=10.0)

    async def predict_flood_zones(self, db: AsyncSession) -> list[dict[str, Any]]:
        """
        Main entry: returns list of upserted prediction zone dicts.
        """
        # 1. Load active high/critical reports from last 12 h
        cutoff = datetime.now(timezone.utc) - timedelta(hours=12)
        result = await db.execute(
            select(WaterReport)
            .where(
                WaterReport.status.in_(["pending", "validated", "in_progress"]),
                WaterReport.severity.in_([SeverityEnum.high, SeverityEnum.critical]),
                WaterReport.created_at >= cutoff,
                WaterReport.is_spam.is_(False),
            )
        )
        reports: list[WaterReport] = list(result.scalars().all())

        if not reports:
            logger.info("No qualifying reports — skipping prediction cycle")
            return []

        # 2. Spatial clustering (simple radius grouping)
        clusters = self._cluster_reports(reports, radius_m=settings.FLOOD_RADIUS_METERS)

        zones: list[dict] = []
        for cluster in clusters:
            if len(cluster) < settings.FLOOD_MIN_REPORTS_TRIGGER:
                continue

            # Cluster centroid
            avg_lat = sum(r.location_lat for r in cluster) / len(cluster)
            avg_lng = sum(r.location_lng for r in cluster) / len(cluster)

            try:
                zone = await self._analyse_cluster(avg_lat, avg_lng, cluster)
                if zone:
                    await self._upsert_zone(db, zone)
                    zones.append(zone)
            except Exception as exc:
                logger.error(f"Cluster analysis failed: {exc}", exc_info=True)

        await db.commit()
        logger.info(f"Prediction cycle complete — {len(zones)} zones upserted")
        return zones

    async def _analyse_cluster(
        self,
        center_lat: float,
        center_lng: float,
        reports: list[WaterReport],
    ) -> dict[str, Any] | None:
        """
        1. Fetch elevation data for surrounding grid
        2. Fetch current precipitation
        3. Compute flood probability
        """
        # Elevation grid
        grid_points = self._build_elevation_grid(center_lat, center_lng, GRID_RADIUS_METERS, ELEVATION_GRID_STEPS)
        elevations  = await self._fetch_elevations(grid_points)

        if not elevations:
            return None

        center_elevation = elevations[len(elevations) // 2]   # centre of grid
        neighbours       = [e for i, e in enumerate(elevations) if i != len(elevations) // 2]
        elevation_delta  = center_elevation - (sum(neighbours) / len(neighbours))

        # Rain data
        rain_mm_hr = await self._fetch_precipitation(center_lat, center_lng)

        # Flood probability formula (heuristic; replace with XGBoost model in production):
        #   P = σ(w1*|delta| + w2*density + w3*rain - bias)
        w1      = 0.04   # elevation weight
        w2      = 0.15   # report-density weight
        w3      = 0.08   # rain intensity weight
        bias    = 1.5
        density = min(len(reports) / 10, 1.0)
        raw     = w1 * abs(min(elevation_delta, 0)) + w2 * density + w3 * min(rain_mm_hr / 20, 1.0) - bias
        prob    = 1 / (1 + math.exp(-raw))   # sigmoid → [0, 1]

        if prob < 0.25:                       # don't create zone for low-probability areas
            return None

        return {
            "center_lat":     center_lat,
            "center_lng":     center_lng,
            "radius_meters":  GRID_RADIUS_METERS,
            "probability":    round(prob, 3),
            "elevation_delta": round(elevation_delta, 2),
            "weather_factor": rain_mm_hr,
            "triggered_by":   json.dumps([str(r.id) for r in reports]),
            "expires_at":     datetime.now(timezone.utc) + timedelta(hours=settings.PREDICTION_TTL_HOURS),
        }

    async def _fetch_elevations(self, points: list[tuple[float, float]]) -> list[float]:
        """Call Google Maps Elevation API for a list of (lat, lng) points."""
        locations = "|".join(f"{lat},{lng}" for lat, lng in points)
        url = (
            f"https://maps.googleapis.com/maps/api/elevation/json"
            f"?locations={locations}&key={settings.GMAPS_API_KEY}"
        )
        resp = await self.http.get(url)
        data = resp.json()
        if data.get("status") != "OK":
            logger.error(f"Elevation API error: {data.get('status')} — {data.get('error_message')}")
            return []
        return [r["elevation"] for r in data["results"]]

    async def _fetch_precipitation(self, lat: float, lng: float) -> float:
        """Return current rain intensity in mm/hr from OpenWeatherMap."""
        url = (
            f"https://api.openweathermap.org/data/2.5/weather"
            f"?lat={lat}&lon={lng}&appid={settings.OPEN_WEATHER_API_KEY}&units=metric"
        )
        try:
            resp = await self.http.get(url)
            data = resp.json()
            rain = data.get("rain", {}).get("1h", 0.0)
            return float(rain)
        except Exception:
            return 0.0

    async def _upsert_zone(self, db: AsyncSession, zone: dict) -> None:
        """Insert or update a prediction zone in PostGIS."""
        point_wkt = f"SRID=4326;POINT({zone['center_lng']} {zone['center_lat']})"
        await db.execute(
            text("""
                INSERT INTO prediction_zones
                    (id, center, radius_meters, probability, elevation_delta,
                     weather_factor, triggered_by, expires_at, created_at)
                VALUES
                    (gen_random_uuid(), ST_GeomFromEWKT(:center), :radius,
                     :prob, :elev_delta, :weather, :triggered, :expires, NOW())
                ON CONFLICT DO NOTHING
            """),
            {
                "center":    point_wkt,
                "radius":    zone["radius_meters"],
                "prob":      zone["probability"],
                "elev_delta": zone["elevation_delta"],
                "weather":   zone["weather_factor"],
                "triggered": zone["triggered_by"],
                "expires":   zone["expires_at"],
            },
        )

    @staticmethod
    def _build_elevation_grid(
        lat: float, lng: float, radius_m: float, steps: int
    ) -> list[tuple[float, float]]:
        """
        Create a uniform grid of (lat, lng) points around a centre for elevation sampling.
        Uses equirectangular approximation (accurate for <50 km).
        """
        pts: list[tuple[float, float]] = []
        deg_per_m_lat = 1 / 111_320
        deg_per_m_lng = 1 / (111_320 * math.cos(math.radians(lat)))
        step = radius_m / (steps // 2)

        for i in range(-steps // 2, steps // 2 + 1):
            for j in range(-steps // 2, steps // 2 + 1):
                pts.append((
                    lat + i * step * deg_per_m_lat,
                    lng + j * step * deg_per_m_lng,
                ))
        return pts

    @staticmethod
    def _cluster_reports(
        reports: list[WaterReport], radius_m: float
    ) -> list[list[WaterReport]]:
        """
        Greedy spatial clustering — O(n²) acceptable for city-scale datasets (n < 10 000).
        Replace with PostGIS ST_ClusterDBSCAN for larger datasets.
        """
        visited  : set[int] = set()
        clusters : list[list[WaterReport]] = []

        for i, r in enumerate(reports):
            if i in visited:
                continue
            cluster = [r]
            visited.add(i)
            for j, other in enumerate(reports):
                if j in visited:
                    continue
                d = _haversine(r.location_lat, r.location_lng, other.location_lat, other.location_lng)
                if d <= radius_m:
                    cluster.append(other)
                    visited.add(j)
            clusters.append(cluster)

        return clusters


def _haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R  = 6_371_000.0
    φ1 = math.radians(lat1)
    φ2 = math.radians(lat2)
    Δφ = math.radians(lat2 - lat1)
    Δλ = math.radians(lng2 - lng1)
    a  = math.sin(Δφ / 2) ** 2 + math.cos(φ1) * math.cos(φ2) * math.sin(Δλ / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
