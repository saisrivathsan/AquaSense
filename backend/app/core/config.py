"""Application-wide settings — loaded from environment variables / .env file."""

from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # ── App ──────────────────────────────────────────────────────────────────
    APP_NAME: str = "AquaSense API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000", "https://aquasense.in"]

    # ── Database ─────────────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://aquasense:secret@db:5432/aquasense"

    # ── Auth ─────────────────────────────────────────────────────────────────
    SECRET_KEY: str = "CHANGE_ME_IN_PRODUCTION_TO_RANDOM_256_BIT_STRING"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # ── Google APIs ──────────────────────────────────────────────────────────
    GMAPS_API_KEY: str = ""
    OPEN_WEATHER_API_KEY: str = ""

    # ── S3 / Object Storage ──────────────────────────────────────────────────
    S3_BUCKET: str = "aquasense-media"
    S3_REGION: str = "ap-south-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""

    # ── Redis / Celery ───────────────────────────────────────────────────────
    REDIS_URL: str = "redis://redis:6379/0"

    # ── ML model ─────────────────────────────────────────────────────────────
    MODEL_PATH: str = "app/ml/weights/aquasense_mobilenet.pt"
    MODEL_CONFIDENCE_THRESHOLD: float = 0.60
    EXIF_MAX_DISTANCE_METERS: float = 500.0  # max GPS drift allowed

    # ── Trust scoring ─────────────────────────────────────────────────────────
    TRUST_POINTS_SUBMIT: int = 10
    TRUST_POINTS_VALIDATED: int = 20
    TRUST_POINTS_REJECTED: int = -5
    TRUST_HIGH_PRIORITY_THRESHOLD: int = 300  # gold tier → instant priority alert

    # ── Predictive engine ─────────────────────────────────────────────────────
    FLOOD_ELEVATION_THRESHOLD_M: float = -2.0   # zone is ≥2 m below surroundings
    FLOOD_MIN_REPORTS_TRIGGER: int = 3          # N reports within radius to predict
    FLOOD_RADIUS_METERS: float = 1000.0
    PREDICTION_TTL_HOURS: int = 6


@lru_cache
def get_settings() -> Settings:
    return Settings()
