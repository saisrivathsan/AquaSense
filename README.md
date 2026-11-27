# AquaSense — SIH1291: Crowdsourced Mapping of Water-Related Issues

> Production-ready full-stack platform to crowdsource, validate, visualize, and predict urban flooding and water-quality issues across India.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Next.js 14)                         │
│                                                                     │
│  /dashboard  ──→  Google Maps Heatmap + MarkerClusterer             │
│                   Predictive Flood Zones (Circle overlays)          │
│                   Flooded Road Polylines + Emergency Routing        │
│                                                                     │
│  /report     ──→  3-Step Wizard (Location → Photo → Details)        │
│                   GPS detect · Camera capture · EXIF preview        │
│                   Client-side AI preview (confidence badge)         │
│                                                                     │
│  /admin      ──→  Filter by ward/district · Status updates          │
│                   Analytics charts (Recharts) · Trust leaderboard   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTPS (REST / multipart)
┌──────────────────────────────▼──────────────────────────────────────┐
│                       FastAPI Backend (Python 3.11)                 │
│                                                                     │
│  POST /api/reports                                                  │
│    1. Validate file type + size                                     │
│    2. MobileNetV3 CV model → is_water_issue + severity              │
│    3. EXIF GPS cross-reference (anti-fake)                          │
│    4. Upload to S3 (original + thumbnail)                           │
│    5. INSERT into PostgreSQL/PostGIS                                │
│    6. Award Civic-Trust points                                      │
│    7. Instant alert if reporter is Gold+ tier                       │
│                                                                     │
│  Celery Beat (every 5 min):                                         │
│    FloodPredictionEngine → Elevation API + OpenWeatherMap           │
│    → upsert prediction_zones → broadcast via WebSocket             │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────────────┐
│                  PostgreSQL 15 + PostGIS 3.4                        │
│                                                                     │
│  water_reports   — GEOMETRY(POINT,4326), GIST index                │
│  prediction_zones — GEOMETRY(POINT,4326), radius, probability       │
│  road_closures   — GEOMETRY(LINESTRING,4326)                        │
│  users           — trust_score, trust_tier                          │
│  trust_events    — audit log                                        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🗄️ PostGIS Schema — Key Design Decisions

| Table | Spatial Column | Index | Purpose |
|---|---|---|---|
| `water_reports` | `GEOMETRY(POINT,4326)` | GIST | Report geolocation |
| `prediction_zones` | `GEOMETRY(POINT,4326)` | GIST | Flood risk centre |
| `road_closures` | `GEOMETRY(LINESTRING,4326)` | GIST | Flooded road segments |

**Spatial queries used:**
- `ST_Within(location, ST_MakeEnvelope(...))` — bounding-box filter
- `ST_DWithin(location, ST_Point(lng,lat)::geography, radius_m)` — nearby search
- `ST_ClusterDBSCAN(location, eps, minPoints)` — report clustering for heatmap tiles
- `ST_Elevation` (via Google Maps API, not PostGIS) — topography analysis

---

## 🤖 Patent-Worthy Features

### 1. Predictive Topography Flooding
- Clusters high/critical reports with DBSCAN-style grouping
- Samples an 8×8 elevation grid via Google Maps Elevation API
- Combines `elevation_delta + report_density + rain_mm/hr` in a logistic formula
- Outputs probabilistic flood zones with TTL — displayed as amber circles

### 2. AI Anti-Spam Validation
- MobileNetV3-Small fine-tuned on AquaSet-10k (10 000 flood images)
- 5-class output: `[no_issue, low, medium, high, critical]`
- EXIF GPS cross-reference: rejects reports where photo GPS > 500 m from reported GPS
- Hard-reject at > 85% no-issue confidence; soft-flag below threshold

### 3. Dynamic Emergency Routing
- Flooded roads stored as PostGIS LINESTRING closures
- `/api/emergency-route` builds a waypoint list to avoid closure segments
- Opens Google Maps Directions URL with `avoid=ferries` + closure waypoints

### 4. Civic-Trust Scoring
- Bronze → Silver → Gold → Platinum tier system
- Gold+ reporters trigger instant SMS/push priority alerts
- Silver+ reporters bypass async CV spam-check queue
- Full audit trail in `trust_events` table

---

## 🚀 Quick Start

### Prerequisites
- Docker + Docker Compose
- Google Maps API key (with Maps JS, Elevation, Geocoding, Directions APIs enabled)
- OpenWeatherMap API key

```bash
# 1. Clone and configure
git clone https://github.com/your-org/aquasense
cd aquasense
cp .env.example .env
# Edit .env with your API keys

# 2. Launch all services
docker compose up --build

# Frontend: http://localhost:3000
# API docs: http://localhost:8000/api/docs
# Admin:    http://localhost:3000/admin
```

---

## 📁 Project Structure

```
aquasense/
├── frontend/                    # Next.js 14 App Router
│   ├── app/
│   │   ├── dashboard/page.tsx   # ← Live map dashboard
│   │   ├── report/page.tsx      # ← 3-step report wizard
│   │   └── admin/page.tsx       # ← Admin portal
│   ├── components/
│   │   ├── map/
│   │   │   ├── FilterPanel.tsx
│   │   │   ├── ReportDrawer.tsx
│   │   │   ├── StatsBar.tsx
│   │   │   ├── WeatherBadge.tsx
│   │   │   └── EmergencyRoutingPanel.tsx
│   │   └── report/
│   └── types/index.ts
│
├── backend/                     # FastAPI + Python 3.11
│   └── app/
│       ├── main.py              # App entry point
│       ├── core/config.py       # Pydantic settings
│       ├── models/report.py     # SQLAlchemy + PostGIS ORM
│       ├── api/routes/reports.py # REST endpoints
│       ├── ml/validator.py      # ← MobileNetV3 CV pipeline
│       └── services/
│           ├── prediction_engine.py  # ← Flood prediction
│           └── trust_engine.py       # ← Civic-trust scoring
│
├── database/
│   └── migrations/
│       └── 001_initial_schema.sql   # PostGIS schema
│
├── docker-compose.yml
└── .env.example
```

---

## 🔑 API Keys Required

| Key | Purpose | Free Tier |
|---|---|---|
| Google Maps JS API | Map rendering, heatmap, clusters | ✅ (with billing) |
| Google Elevation API | Flood topography prediction | ✅ (\$5/1000 req) |
| Google Geocoding API | Address → GPS reverse lookup | ✅ (\$5/1000 req) |
| Google Directions API | Emergency routing | ✅ (\$5/1000 req) |
| OpenWeatherMap | Live precipitation data | ✅ (free 1000/day) |
| AWS S3 / Supabase | Image storage | ✅ (free tier) |
