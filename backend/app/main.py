"""
AquaSense FastAPI Application Entry Point
==========================================
Start with: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
"""

from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import get_settings
from app.api.routes import reports

logger   = structlog.get_logger()
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle."""
    logger.info("AquaSense API starting up", version=settings.APP_VERSION)
    # Pre-warm CV model on startup (avoids cold-start latency on first request)
    from app.api.routes.reports import get_validator
    get_validator()
    logger.info("CV model warm-up complete")
    yield
    logger.info("AquaSense API shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Crowdsourced Water-Issue Mapping API with AI validation and predictive flooding.",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# ── Middleware ────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(reports.router)

# Additional routers (stubs — wire up separately):
# app.include_router(auth.router)
# app.include_router(predictions.router)
# app.include_router(road_closures.router)
# app.include_router(emergency_routing.router)
# app.include_router(admin.router)
# app.include_router(weather.router)


@app.get("/api/health", tags=["system"])
async def health_check():
    return {"status": "ok", "version": settings.APP_VERSION}
