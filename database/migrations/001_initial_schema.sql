-- AquaSense Initial Schema Migration
-- Requires PostgreSQL 15 + PostGIS 3.4

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- for fast ILIKE on address fields

-- ── Enums ─────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE severity_enum    AS ENUM ('low','medium','high','critical');
  CREATE TYPE status_enum      AS ENUM ('pending','validated','in_progress','resolved','rejected');
  CREATE TYPE category_enum    AS ENUM ('flooding','waterlogging','water_quality','drainage','contamination');
  CREATE TYPE trust_tier_enum  AS ENUM ('bronze','silver','gold','platinum');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Users ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    name            TEXT NOT NULL,
    avatar_url      TEXT,
    is_admin        BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    trust_score     INTEGER NOT NULL DEFAULT 0 CHECK (trust_score >= 0),
    trust_tier      trust_tier_enum NOT NULL DEFAULT 'bronze',
    report_count    INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_trust_score ON users(trust_score DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ── Water Reports ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS water_reports (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title             TEXT NOT NULL,
    description       TEXT NOT NULL,
    category          category_enum NOT NULL,
    severity          severity_enum NOT NULL,
    status            status_enum   NOT NULL DEFAULT 'pending',

    -- PostGIS spatial column — POINT geometry, WGS-84
    location          GEOMETRY(POINT, 4326) NOT NULL,
    address           TEXT,
    ward              TEXT,
    district          TEXT,
    state             TEXT,

    -- Media
    image_url         TEXT NOT NULL,
    thumbnail_url     TEXT,

    -- Reporter
    reporter_id       UUID NOT NULL REFERENCES users(id),

    -- AI Validation
    ai_confidence     NUMERIC(5,4) NOT NULL DEFAULT 0.0,
    ai_severity_score NUMERIC(5,4) NOT NULL DEFAULT 0.0,
    exif_match        BOOLEAN NOT NULL DEFAULT FALSE,
    is_spam           BOOLEAN NOT NULL DEFAULT FALSE,

    -- Predictive
    is_flood_risk     BOOLEAN NOT NULL DEFAULT FALSE,
    flood_probability NUMERIC(5,4),

    upvotes           INTEGER NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at       TIMESTAMPTZ
);

-- Spatial index (GIST) — essential for ST_Within, ST_DWithin, ST_ClusterDBSCAN
CREATE INDEX IF NOT EXISTS idx_reports_location  ON water_reports USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_reports_severity  ON water_reports(severity);
CREATE INDEX IF NOT EXISTS idx_reports_status    ON water_reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_category  ON water_reports(category);
CREATE INDEX IF NOT EXISTS idx_reports_created   ON water_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_ward      ON water_reports(ward);
CREATE INDEX IF NOT EXISTS idx_reports_district  ON water_reports(district);
CREATE INDEX IF NOT EXISTS idx_reports_reporter  ON water_reports(reporter_id);
-- Full-text index on address for quick search
CREATE INDEX IF NOT EXISTS idx_reports_address_trgm ON water_reports USING GIN(address gin_trgm_ops);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_reports_updated ON water_reports;
CREATE TRIGGER trg_reports_updated
    BEFORE UPDATE ON water_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Trust Events ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trust_events (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id),
    delta      INTEGER NOT NULL,
    reason     TEXT NOT NULL,
    report_id  UUID REFERENCES water_reports(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trust_events_user   ON trust_events(user_id);
CREATE INDEX IF NOT EXISTS idx_trust_events_report ON trust_events(report_id);

-- ── Prediction Zones ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prediction_zones (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center          GEOMETRY(POINT, 4326) NOT NULL,
    radius_meters   NUMERIC NOT NULL,
    probability     NUMERIC(5,4) NOT NULL,
    elevation_delta NUMERIC(8,3) NOT NULL,
    weather_factor  NUMERIC(8,3) NOT NULL DEFAULT 0,
    triggered_by    JSONB DEFAULT '[]',
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_zones_center  ON prediction_zones USING GIST(center);
CREATE INDEX IF NOT EXISTS idx_zones_expires ON prediction_zones(expires_at);

-- ── Road Closures ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS road_closures (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    polyline   GEOMETRY(LINESTRING, 4326) NOT NULL,
    reason     TEXT NOT NULL,
    severity   severity_enum NOT NULL,
    report_ids JSONB DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_closures_polyline ON road_closures USING GIST(polyline);
CREATE INDEX IF NOT EXISTS idx_closures_expires  ON road_closures(expires_at);

-- ── Useful spatial views ───────────────────────────────────────────────────────
-- Active high-risk reports (last 24 h, not spam)
CREATE OR REPLACE VIEW v_active_high_risk AS
SELECT
    id, title, severity, status, category,
    ST_X(location::geometry) AS lng,
    ST_Y(location::geometry) AS lat,
    ward, district,
    ai_confidence, is_flood_risk, flood_probability,
    created_at
FROM water_reports
WHERE
    is_spam     = FALSE
    AND status  IN ('pending','validated','in_progress')
    AND severity IN ('high','critical')
    AND created_at > NOW() - INTERVAL '24 hours';

-- Cluster density by ward (last 7 days)
CREATE OR REPLACE VIEW v_ward_density AS
SELECT
    ward,
    district,
    COUNT(*)                                    AS total_reports,
    COUNT(*) FILTER (WHERE severity='critical') AS critical_count,
    COUNT(*) FILTER (WHERE is_flood_risk)       AS flood_risk_count,
    MAX(created_at)                             AS latest_report
FROM water_reports
WHERE
    is_spam    = FALSE
    AND created_at > NOW() - INTERVAL '7 days'
GROUP BY ward, district
ORDER BY total_reports DESC;

COMMENT ON TABLE water_reports   IS 'Core crowdsourced water-issue reports with PostGIS location';
COMMENT ON TABLE prediction_zones IS 'AI-predicted flood risk zones from elevation + weather + report clustering';
COMMENT ON TABLE road_closures   IS 'Flooded/blocked roads for emergency routing avoidance';
COMMENT ON TABLE trust_events    IS 'Audit log for civic-trust score mutations';
