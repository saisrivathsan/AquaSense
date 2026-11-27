"use client";

import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Shield,
  Sparkles,
  Star,
  ThumbsUp,
  Waves,
} from "lucide-react";
import { toast } from "sonner";
import { cn, SEVERITY_CONFIG, formatRelativeTime } from "@/lib/utils";
import type { PredictionZone, RoadClosure, Severity, WaterReport } from "@/types";

export const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  flooding: "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80",
  waterlogging: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80",
  drainage: "https://images.unsplash.com/photo-1574786198875-49f5d09fe2d5?auto=format&fit=crop&w=800&q=80",
  contamination: "https://images.unsplash.com/photo-1617155093730-a8bf47be792d?auto=format&fit=crop&w=800&q=80",
  water_quality: "https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?auto=format&fit=crop&w=800&q=80",
};

export const getIncidentImage = (report: WaterReport | any): string => {
  if (report.imageUrl && report.imageUrl.trim() && !report.imageUrl.includes("placehold.co")) {
    return report.imageUrl;
  }
  if (report.mediaUrl && report.mediaUrl.trim() && !report.mediaUrl.includes("placehold.co")) {
    return report.mediaUrl;
  }
  if (report.thumbnailUrl && report.thumbnailUrl.trim() && !report.thumbnailUrl.includes("placehold.co")) {
    return report.thumbnailUrl;
  }
  return CATEGORY_FALLBACK_IMAGES[report.category] || CATEGORY_FALLBACK_IMAGES["flooding"];
};

interface LeafletMapProps {
  reports: WaterReport[];
  zones: PredictionZone[];
  closures: RoadClosure[];
  showHeatmap: boolean;
  showPredictions: boolean;
  showClosures: boolean;
  selectedReport: WaterReport | null;
  onSelectReport: (report: WaterReport) => void;
  activeRoutePolyline?: [number, number][] | null;
}

// ─── Custom Leaflet Water Issue Marker Icons ──────────────────────────────────
const createCustomMarkerIcon = (severity: Severity, category: string, isSelected: boolean) => {
  const colorMap: Record<Severity, { bg: string; border: string; pulseClass: string; emoji: string }> = {
    critical: { bg: "#ef4444", border: "#fca5a5", pulseClass: "water-pulse-critical", emoji: "🚨" },
    high:     { bg: "#f97316", border: "#fdba74", pulseClass: "water-pulse-high",     emoji: "🌊" },
    medium:   { bg: "#eab308", border: "#fde047", pulseClass: "water-pulse-medium",   emoji: "💦" },
    low:      { bg: "#22c55e", border: "#86efac", pulseClass: "water-pulse-low",      emoji: "💧" },
  };

  const config = colorMap[severity] || colorMap.medium;
  const size = isSelected ? 46 : 38;

  const html = `
    <div class="relative flex items-center justify-center cursor-pointer transition-transform hover:scale-110" style="width: ${size}px; height: ${size}px;">
      <div class="absolute inset-0 rounded-full ${config.pulseClass}" style="background-color: ${config.bg}; opacity: 0.85;"></div>
      <div class="relative flex items-center justify-center rounded-full text-xs font-black shadow-xl" style="width: ${size - 6}px; height: ${size - 6}px; background-color: #0f172a; border: 2px solid ${isSelected ? '#ffffff' : config.border};">
        <span>${config.emoji}</span>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-leaflet-water-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

// ─── Glowing Red Pinpoint Icon for User's Live GPS ───────────────────────────
const createUserGPSIcon = () => {
  const html = `
    <div class="relative flex items-center justify-center cursor-pointer" style="width: 48px; height: 48px;">
      <div class="absolute inset-0 rounded-full animate-ping bg-red-600 opacity-60"></div>
      <div class="absolute inset-1.5 rounded-full water-pulse-critical bg-red-500 opacity-80"></div>
      <div class="relative flex items-center justify-center rounded-full shadow-2xl bg-red-600 border-2 border-white text-white" style="width: 28px; height: 28px;">
        <div class="w-3 h-3 rounded-full bg-white animate-pulse"></div>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-user-gps-marker",
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -24],
  });
};

// ─── Smooth Map Pan/Fly Controller ────────────────────────────────────────────
function MapController({
  selectedReport,
  center,
  zoom,
}: {
  selectedReport: WaterReport | null;
  center?: [number, number];
  zoom?: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedReport && selectedReport.location) {
      map.flyTo([selectedReport.location.lat, selectedReport.location.lng], 15, {
        duration: 1.2,
      });
    } else if (center) {
      map.flyTo(center, zoom || map.getZoom(), { duration: 1.2 });
    }
  }, [selectedReport, center, zoom, map]);

  return null;
}

export default function LeafletMap({
  reports,
  zones,
  closures,
  showHeatmap,
  showPredictions,
  showClosures,
  selectedReport,
  onSelectReport,
  activeRoutePolyline,
}: LeafletMapProps) {
  const [mapTileStyle, setMapTileStyle] = useState<"dark" | "osm" | "satellite">("dark");
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [userAddress, setUserAddress] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState<number>(5);

  // All-India Central Perspective (covers North, South, East, West, Central)
  const indiaCenter: [number, number] = [21.7679, 78.8718];

  const handleLocateMe = () => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      toast.info("Acquiring high-accuracy GPS coordinates…");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
          setMapZoom(16);

          try {
            const res = await fetch(`/api/geocode?lat=${coords[0]}&lng=${coords[1]}`);
            if (res.ok) {
              const data = await res.json();
              setUserAddress(data.address || `${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}`);
            }
          } catch {
            setUserAddress(`${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}`);
          }

          toast.success("GPS Location Acquired! Pinpoint marked in Red.");
        },
        (error) => {
          console.warn("Geolocation fallback:", error);
          toast.error("GPS access denied. Centering on default region.");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      toast.error("Geolocation is not supported by your browser.");
    }
  };

  const handleResetToAllIndia = () => {
    setUserLocation(null);
    setUserAddress(null);
    setMapZoom(5);
    toast.info("Viewing All-India Water Incidents Map");
  };

  // 100% Free Public Tile Servers - Zero API keys or watermarks
  const tileLayers = {
    dark: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      attribution: '&copy; <a href="https://www.esri.com/">Esri</a> &copy; OpenStreetMap contributors',
    },
    osm: {
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
    satellite: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: '&copy; <a href="https://www.esri.com/">Esri, Maxar, Earthstar Geographics</a>',
    },
  };

  return (
    <div className="relative w-full h-full min-h-[520px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#0b0f15]">
      {/* Top Floating Style & View Switcher */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-wrap items-center gap-2">
        <div className="flex items-center p-1 bg-[#0f172a]/95 backdrop-blur-md border border-white/15 rounded-2xl shadow-xl">
          <button
            onClick={() => setMapTileStyle("dark")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition",
              mapTileStyle === "dark"
                ? "bg-eco-500 text-white shadow-eco"
                : "text-gray-400 hover:text-white"
            )}
          >
            Dark Matter
          </button>
          <button
            onClick={() => setMapTileStyle("osm")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition",
              mapTileStyle === "osm"
                ? "bg-eco-500 text-white shadow-eco"
                : "text-gray-400 hover:text-white"
            )}
          >
            OSM Streets
          </button>
          <button
            onClick={() => setMapTileStyle("satellite")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition",
              mapTileStyle === "satellite"
                ? "bg-eco-500 text-white shadow-eco"
                : "text-gray-400 hover:text-white"
            )}
          >
            Satellite
          </button>
        </div>

        {/* My GPS Button */}
        <button
          onClick={handleLocateMe}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 backdrop-blur-md border border-red-400/30 rounded-2xl text-[11px] font-black text-white uppercase tracking-wider shadow-xl transition"
          title="Center on my GPS location (Red Pinpoint)"
        >
          <Crosshair className="w-3.5 h-3.5 text-white animate-spin" />
          <span>My GPS</span>
        </button>

        {/* All-India Zoom Button */}
        <button
          onClick={handleResetToAllIndia}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#0f172a]/95 hover:bg-[#1e293b] backdrop-blur-md border border-white/15 rounded-2xl text-[11px] font-bold text-gray-200 hover:text-white uppercase tracking-wider shadow-xl transition"
          title="Fit view to All-India"
        >
          <span>🇮🇳 All-India</span>
        </button>
      </div>

      {/* Top Right Live Telemetry Badge */}
      <div className="absolute top-4 right-4 z-[1000] hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-[#0f172a]/95 backdrop-blur-md border border-white/15 rounded-2xl text-[11px] text-gray-300 shadow-xl">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        <span className="font-extrabold text-white">All-India Water Grid Telemetry</span>
        <span className="text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded text-[9px] uppercase">
          0 Keys Required
        </span>
      </div>

      {/* Main Leaflet Map Canvas */}
      <MapContainer
        key={mapTileStyle}
        center={indiaCenter}
        zoom={mapZoom}
        scrollWheelZoom={true}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          url={tileLayers[mapTileStyle].url}
          attribution={tileLayers[mapTileStyle].attribution}
          maxZoom={19}
        />

        <MapController
          selectedReport={selectedReport}
          center={userLocation || indiaCenter}
          zoom={userLocation ? 16 : 5}
        />

        {/* ─── 0. User's Live Pinpoint GPS Red Location Marker ─── */}
        {userLocation && (
          <React.Fragment>
            <Circle
              center={userLocation}
              radius={180}
              pathOptions={{
                fillColor: "#ef4444",
                fillOpacity: 0.25,
                color: "#dc2626",
                weight: 2,
              }}
            />
            <Marker position={userLocation} icon={createUserGPSIcon()}>
              <Popup>
                <div className="p-3 space-y-2 min-w-[220px]">
                  <div className="flex items-center gap-1.5 text-red-500 font-black text-xs uppercase tracking-wider">
                    <Crosshair className="w-3.5 h-3.5 text-red-500" />
                    <span>Your Current GPS Location</span>
                  </div>
                  <p className="text-xs font-bold text-white">
                    {userAddress || `${userLocation[0].toFixed(5)}, ${userLocation[1].toFixed(5)}`}
                  </p>
                  <p className="text-[10px] text-gray-400 bg-white/5 p-2 rounded-xl border border-white/10">
                    Live Geolocation pinpointed via browser hardware GPS.
                  </p>
                </div>
              </Popup>
            </Marker>
          </React.Fragment>
        )}

        {/* ─── 1. Water Issue Radiant Heatmap Circles ─── */}
        {showHeatmap &&
          reports.map((report) => {
            if (!report.location) return null;
            const isCritical = report.severity === "critical";
            const isHigh = report.severity === "high";
            const radius = isCritical ? 14000 : isHigh ? 9000 : 5000;
            const color = isCritical ? "#ef4444" : isHigh ? "#f97316" : "#eab308";

            return (
              <Circle
                key={`heat-${report.id}`}
                center={[report.location.lat, report.location.lng]}
                radius={radius}
                pathOptions={{
                  fillColor: color,
                  fillOpacity: 0.28,
                  color: color,
                  weight: 1.5,
                  opacity: 0.65,
                }}
              />
            );
          })}

        {/* ─── 2. Topography Predicted Flood Zones (Open-Meteo Elevation Model) ─── */}
        {showPredictions &&
          zones.map((zone) => (
            <React.Fragment key={`zone-frag-${zone.id}`}>
              <Circle
                center={[zone.center.lat, zone.center.lng]}
                radius={zone.radiusMeters * 5}
                pathOptions={{
                  fillColor: "#06b6d4",
                  fillOpacity: Math.max(zone.probability * 0.35, 0.15),
                  color: "#0891b2",
                  weight: 2,
                  dashArray: "6, 8",
                }}
              >
                <Popup>
                  <div className="p-3 space-y-2 min-w-[220px]">
                    <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs uppercase tracking-wider">
                      <Waves className="w-3.5 h-3.5" />
                      <span>Topography Flood Forecast</span>
                    </div>
                    <p className="text-sm font-black text-white">
                      {Math.round(zone.probability * 100)}% Inundation Probability
                    </p>
                    <p className="text-xs text-gray-300">
                      Elevation Delta: <span className="text-cyan-300 font-bold">{zone.elevationDelta}m</span> below ridge
                    </p>
                    <div className="text-[10px] text-gray-400 bg-white/5 p-2 rounded-xl border border-white/10">
                      Calculated via Open-Meteo Worldwide 90m Elevation Grid & Monsoon Rain Rates.
                    </div>
                  </div>
                </Popup>
              </Circle>
            </React.Fragment>
          ))}

        {/* ─── 3. Road Closures & Flooded Barrier Polylines ─── */}
        {showClosures &&
          closures.map((closure) => {
            const positions: [number, number][] = closure.polyline.map((p) => [p.lat, p.lng]);
            return (
              <Polyline
                key={`closure-${closure.id}`}
                positions={positions}
                pathOptions={{
                  color: "#ef4444",
                  weight: 5,
                  opacity: 0.9,
                  dashArray: "10, 10",
                }}
              >
                <Popup>
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-red-400 font-bold text-xs">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>ROAD IMPASSABLE</span>
                    </div>
                    <p className="text-xs font-semibold text-white">
                      {closure.reason}
                    </p>
                  </div>
                </Popup>
              </Polyline>
            );
          })}

        {/* ─── 4. OSRM Emergency Safe Evacuation Route ─── */}
        {activeRoutePolyline && activeRoutePolyline.length > 0 && (
          <Polyline
            positions={activeRoutePolyline}
            pathOptions={{
              color: "#38bdf8",
              weight: 6,
              opacity: 0.95,
            }}
          />
        )}

        {/* ─── 5. Water Issue Custom Markers & Rich Photo Popups ─── */}
        {reports.map((report) => {
          if (!report.location || typeof report.location.lat !== "number" || typeof report.location.lng !== "number") {
            return null;
          }
          const isSelected = selectedReport?.id === report.id;
          const markerIcon = createCustomMarkerIcon(report.severity, report.category, isSelected);
          const photoUrl = getIncidentImage(report);

          return (
            <Marker
              key={`marker-${report.id}`}
              position={[report.location.lat, report.location.lng]}
              icon={markerIcon}
              eventHandlers={{
                click: () => onSelectReport(report),
              }}
            >
              <Popup>
                <div className="p-4 space-y-3 min-w-[280px] max-w-[320px]">
                  {/* Category & Relative Time */}
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-eco-400">
                      {report.category.replace("_", " ")}
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium">
                      {formatRelativeTime(report.createdAt)}
                    </span>
                  </div>

                  {/* Title & Address */}
                  <div>
                    <h4 className="text-sm font-extrabold text-white leading-snug">
                      {report.title}
                    </h4>
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-eco-400 shrink-0" />
                      <span className="truncate">{report.location.address || report.address || "Reported Location"}</span>
                    </p>
                  </div>

                  {/* Photo Evidence Image with Category Fallback */}
                  <div className="relative w-full h-36 rounded-2xl overflow-hidden border border-white/15 bg-black/40">
                    <img
                      src={photoUrl}
                      alt={report.title}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          CATEGORY_FALLBACK_IMAGES[report.category] || CATEGORY_FALLBACK_IMAGES["flooding"];
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2.5 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white border border-white/20">
                      {report.category.toUpperCase()} EVIDENCE
                    </span>
                  </div>

                  {/* Status & Severity Badges */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase",
                        report.severity === "critical"
                          ? "bg-red-500/20 text-red-400 border border-red-500/30"
                          : report.severity === "high"
                          ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                          : report.severity === "medium"
                          ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      )}
                    >
                      {report.severity}
                    </span>
                    <span className="text-[10px] text-gray-300 font-bold bg-white/5 border border-white/10 px-2 py-0.5 rounded-md uppercase">
                      {report.status.replace("_", " ")}
                    </span>
                    <span className="text-[10px] text-eco-400 font-bold bg-eco-500/10 border border-eco-500/30 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      AI Verified
                    </span>
                  </div>

                  {/* Inspect Details Button */}
                  <button
                    onClick={() => onSelectReport(report)}
                    className="w-full py-2.5 bg-eco-500 hover:bg-eco-600 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-eco transition"
                  >
                    Inspect Full Report
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Bottom Summary Pill */}
      <div className="absolute bottom-4 left-4 z-[1000] p-3 bg-[#0f172a]/95 backdrop-blur-md border border-white/15 rounded-2xl shadow-xl flex items-center gap-4 text-xs text-gray-300">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="font-bold text-white">{reports.filter((r) => r.severity === "critical").length} Critical</span>
        </div>
        <div className="w-px h-3.5 bg-white/20" />
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
          <span className="font-bold text-white">{reports.filter((r) => r.severity === "high").length} High</span>
        </div>
        <div className="w-px h-3.5 bg-white/20" />
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
          <span className="font-bold text-white">{zones.length} Topography Zones</span>
        </div>
      </div>
    </div>
  );
}