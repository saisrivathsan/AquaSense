"""
SQLAlchemy ORM models with PostGIS geometry columns.

Tables:
  users           — reporters and admins
  water_reports   — the core crowdsourced incident table
  trust_events    — audit log for civic-trust changes
  prediction_zones— AI-computed flood risk polygons
  road_closures   — flooded/blocked road polylines
"""

from datetime import datetime
from enum import Enum as PyEnum
from typing import Optional

from geoalchemy2 import Geometry
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import ENUM, UUID
from sqlalchemy.orm import DeclarativeBase, relationship
import uuid as _uuid


class Base(DeclarativeBase):
    pass


# ── Enumerations ──────────────────────────────────────────────────────────────
class SeverityEnum(str, PyEnum):
    low      = "low"
    medium   = "medium"
    high     = "high"
    critical = "critical"


class StatusEnum(str, PyEnum):
    pending     = "pending"
    validated   = "validated"
    in_progress = "in_progress"
    resolved    = "resolved"
    rejected    = "rejected"


class CategoryEnum(str, PyEnum):
    flooding      = "flooding"
    waterlogging  = "waterlogging"
    water_quality = "water_quality"
    drainage      = "drainage"
    contamination = "contamination"


class TrustTierEnum(str, PyEnum):
    bronze   = "bronze"
    silver   = "silver"
    gold     = "gold"
    platinum = "platinum"


# ── Users ─────────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=_uuid.uuid4)
    email           = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    name            = Column(String(100), nullable=False)
    avatar_url      = Column(String(500))
    is_admin        = Column(Boolean, default=False, nullable=False)
    is_active       = Column(Boolean, default=True,  nullable=False)

    # Civic-trust
    trust_score  = Column(Integer, default=0, nullable=False, index=True)
    trust_tier   = Column(ENUM(TrustTierEnum, name="trust_tier_enum"), default="bronze", nullable=False)
    report_count = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    reports      = relationship("WaterReport", back_populates="reporter")
    trust_events = relationship("TrustEvent",  back_populates="user")


# ── Water Reports ─────────────────────────────────────────────────────────────
class WaterReport(Base):
    __tablename__ = "water_reports"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=_uuid.uuid4)
    title       = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category    = Column(ENUM(CategoryEnum, name="category_enum"),    nullable=False, index=True)
    severity    = Column(ENUM(SeverityEnum, name="severity_enum"),    nullable=False, index=True)
    status      = Column(ENUM(StatusEnum,   name="status_enum"),      nullable=False, default="pending", index=True)

    # PostGIS geometry — POINT(lng lat) SRID 4326
    location    = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False, index=True)
    address     = Column(String(500))
    ward        = Column(String(200), index=True)
    district    = Column(String(200), index=True)
    state       = Column(String(100), index=True)

    # Media
    image_url     = Column(String(500), nullable=False)
    thumbnail_url = Column(String(500))

    # Reporter
    reporter_id   = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    reporter      = relationship("User", back_populates="reports")

    # AI validation fields
    ai_confidence    = Column(Float, nullable=False, default=0.0)
    ai_severity_score= Column(Float, nullable=False, default=0.0)
    exif_match       = Column(Boolean, nullable=False, default=False)
    is_spam          = Column(Boolean, nullable=False, default=False)

    # Predictive fields
    is_flood_risk      = Column(Boolean, nullable=False, default=False)
    flood_probability  = Column(Float)

    upvotes    = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    resolved_at= Column(DateTime(timezone=True))


# ── Civic-Trust Event Log ─────────────────────────────────────────────────────
class TrustEvent(Base):
    __tablename__ = "trust_events"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=_uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    user       = relationship("User", back_populates="trust_events")
    delta      = Column(Integer, nullable=False)          # +N or -N
    reason     = Column(String(200), nullable=False)
    report_id  = Column(UUID(as_uuid=True), ForeignKey("water_reports.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Predictive Flood Zones ────────────────────────────────────────────────────
class PredictionZone(Base):
    __tablename__ = "prediction_zones"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=_uuid.uuid4)
    center          = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)
    radius_meters   = Column(Float, nullable=False)
    probability     = Column(Float, nullable=False)
    elevation_delta = Column(Float, nullable=False)       # metres below surroundings
    weather_factor  = Column(Float, nullable=False)       # rain mm/hr contribution
    triggered_by    = Column(Text)                        # JSON array of report UUIDs
    expires_at      = Column(DateTime(timezone=True), nullable=False, index=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())


# ── Road Closures ─────────────────────────────────────────────────────────────
class RoadClosure(Base):
    __tablename__ = "road_closures"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=_uuid.uuid4)
    polyline   = Column(Geometry(geometry_type="LINESTRING", srid=4326), nullable=False)
    reason     = Column(String(50), nullable=False)       # "flooded" | "emergency_block"
    severity   = Column(ENUM(SeverityEnum, name="severity_enum"), nullable=False)
    report_ids = Column(Text)                             # JSON array
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), index=True)
