"""
Reports API Router
===================
POST   /api/reports          — submit new report (multipart)
GET    /api/reports           — list/filter reports (GeoJSON-ready)
GET    /api/reports/{id}      — single report
PATCH  /api/reports/{id}/status  — admin: update status
POST   /api/reports/{id}/upvote  — community upvote
"""

from __future__ import annotations

import io
import json
import logging
import uuid as _uuid
from datetime import datetime, timezone
from typing import Annotated, Optional

import boto3
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse
from geoalchemy2.shape import from_shape, to_shape
from shapely.geometry import Point, mapping
from sqlalchemy import select, and_, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.ml.validator import WaterIssueValidator, Severity as CVSeverity
from app.models.report import WaterReport, User, SeverityEnum, StatusEnum, CategoryEnum, TrustTierEnum
from app.services.trust_engine import TrustEngine, TrustEventReason

logger   = logging.getLogger(__name__)
router   = APIRouter(prefix="/api/reports", tags=["reports"])
settings = get_settings()

# ── Singletons (initialised at startup via lifespan in main.py) ───────────────
validator    : WaterIssueValidator | None = None
trust_engine = TrustEngine()


def get_validator() -> WaterIssueValidator:
    global validator
    if validator is None:
        validator = WaterIssueValidator(
            model_path=settings.MODEL_PATH,
            confidence_threshold=settings.MODEL_CONFIDENCE_THRESHOLD,
            exif_max_distance_m=settings.EXIF_MAX_DISTANCE_METERS,
        )
    return validator


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/reports — Submit new report
# ─────────────────────────────────────────────────────────────────────────────
@router.post("", status_code=status.HTTP_201_CREATED)
async def create_report(
    # ── Form fields ──────────────────────────────────────────────────────────
    lat:         float         = Form(..., ge=-90,  le=90),
    lng:         float         = Form(..., ge=-180, le=180),
    address:     str           = Form(..., min_length=5),
    ward:        str           = Form(..., min_length=2),
    district:    str           = Form(..., min_length=2),
    title:       str           = Form(..., min_length=5,  max_length=200),
    description: str           = Form(..., min_length=10, max_length=1000),
    category:    CategoryEnum  = Form(...),
    severity:    SeverityEnum  = Form(...),
    image:       UploadFile    = File(..., description="JPEG/PNG image ≤10 MB"),
    # ── Dependencies ─────────────────────────────────────────────────────────
    db:  AsyncSession           = Depends(get_db),
    cv:  WaterIssueValidator    = Depends(get_validator),
    # In production: current_user = Depends(get_current_user)
) -> JSONResponse:
    """
    Full submission pipeline:
      1. Validate file type + size
      2. Run CV anti-spam validation + GPS cross-reference
      3. Reject spam immediately (no DB write, trust penalty)
      4. Upload image to S3
      5. Insert report into PostGIS
      6. Award trust points to reporter
      7. Check if instant high-priority alert should be sent
      8. Return report JSON
    """
    # ── 1. File validation ────────────────────────────────────────────────────
    ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic"}
    MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unsupported image type: {image.content_type}. Allowed: JPEG, PNG, WebP, HEIC",
        )

    image_bytes = await image.read()
    if len(image_bytes) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image must be ≤10 MB",
        )

    # ── 2. CV Validation ──────────────────────────────────────────────────────
    logger.info(f"Running CV validation for report @ ({lat}, {lng})")
    validation = cv.validate(image_bytes, lat, lng)

    is_spam      = not validation.is_water_issue
    final_severity = (
        validation.severity.value
        if (not is_spam and validation.severity != CVSeverity.no_issue)
        else severity.value
    )

    # ── 3. Reject obvious spam (high confidence no-water-issue) ───────────────
    if is_spam and validation.confidence > 0.85:
        # Soft reject: log + 403 — no DB record written, trust penalised async
        # (In production: background task to call trust_engine.award(REJECTED))
        logger.warning(
            f"Spam report rejected: reason='{validation.rejection_reason}', "
            f"conf={validation.confidence:.2f}, exif_match={validation.exif_match}"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message":          "Report rejected by AI validation",
                "reason":           validation.rejection_reason,
                "ai_confidence":    validation.confidence,
                "exif_match":       validation.exif_match,
                "suggestion":       "Please upload a clear, unedited photo of the water issue at the correct location.",
            },
        )

    # ── 4. Upload image to S3 ─────────────────────────────────────────────────
    report_id    = _uuid.uuid4()
    s3_key       = f"reports/{report_id}/{image.filename}"
    thumb_key    = f"reports/{report_id}/thumb_{image.filename}"
    image_url    = await _upload_to_s3(image_bytes, s3_key, image.content_type)
    thumbnail_url= await _upload_thumbnail(image_bytes, thumb_key, image.content_type)

    # ── 5. Insert into PostGIS ────────────────────────────────────────────────
    point_geom = from_shape(Point(lng, lat), srid=4326)

    # For demo: use a mock reporter UUID (replace with JWT auth in production)
    reporter_id = _uuid.UUID("00000000-0000-0000-0000-000000000001")

    report = WaterReport(
        id=report_id,
        title=title,
        description=description,
        category=CategoryEnum(category),
        severity=SeverityEnum(final_severity),
        status=StatusEnum.pending,
        location=point_geom,
        address=address,
        ward=ward,
        district=district,
        state="",
        image_url=image_url,
        thumbnail_url=thumbnail_url,
        reporter_id=reporter_id,
        ai_confidence=validation.confidence,
        ai_severity_score=validation.severity_score,
        exif_match=validation.exif_match,
        is_spam=is_spam,
        is_flood_risk=False,
    )
    db.add(report)
    await db.flush()   # get report.id without committing

    # ── 6. Trust award ────────────────────────────────────────────────────────
    await trust_engine.award(
        db=db,
        user_id=reporter_id,
        reason=TrustEventReason.report_submitted,
        report_id=report_id,
    )

    await db.commit()
    await db.refresh(report)

    logger.info(f"Report {report_id} created — severity={final_severity}, spam={is_spam}")

    # ── 7. Build response ─────────────────────────────────────────────────────
    return JSONResponse(
        status_code=status.HTTP_201_CREATED,
        content=_serialize_report(report),
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/reports — List with spatial + attribute filters
# ─────────────────────────────────────────────────────────────────────────────
@router.get("")
async def list_reports(
    severities: str   = Query(default="low,medium,high,critical"),
    statuses:   str   = Query(default="pending,validated,in_progress"),
    categories: str   = Query(default="flooding,waterlogging,water_quality,drainage,contamination"),
    date_range: str   = Query(default="7d"),
    ward:       Optional[str] = Query(default=None),
    bbox:       Optional[str] = Query(default=None, description="SW_lat,SW_lng,NE_lat,NE_lng"),
    limit:      int   = Query(default=500, le=2000),
    db:         AsyncSession = Depends(get_db),
) -> JSONResponse:
    """
    Returns reports as a flat JSON array (GeoJSON conversion optional).
    Supports spatial bounding-box filter via PostGIS ST_Within.
    """
    severity_list = [s.strip() for s in severities.split(",") if s.strip()]
    status_list   = [s.strip() for s in statuses.split(",")   if s.strip()]
    category_list = [c.strip() for c in categories.split(",") if c.strip()]

    # Date filter
    hours_map = {"24h": 24, "7d": 168, "30d": 720, "all": None}
    hours     = hours_map.get(date_range)

    conditions = [
        WaterReport.severity.in_([SeverityEnum(s) for s in severity_list if s in SeverityEnum.__members__]),
        WaterReport.status.in_(  [StatusEnum(s)   for s in status_list   if s in StatusEnum.__members__]),
        WaterReport.category.in_([CategoryEnum(c) for c in category_list if c in CategoryEnum.__members__]),
        WaterReport.is_spam.is_(False),
    ]
    if hours:
        from datetime import timedelta
        cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
        conditions.append(WaterReport.created_at >= cutoff)
    if ward:
        conditions.append(WaterReport.ward.ilike(f"%{ward}%"))
    if bbox:
        sw_lat, sw_lng, ne_lat, ne_lng = map(float, bbox.split(","))
        envelope = f"ST_MakeEnvelope({sw_lng},{sw_lat},{ne_lng},{ne_lat},4326)"
        conditions.append(text(f"ST_Within(location, {envelope})"))

    result  = await db.execute(
        select(WaterReport).where(and_(*conditions)).limit(limit)
    )
    reports = result.scalars().all()

    return JSONResponse([_serialize_report(r) for r in reports])


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /api/reports/{id}/status — Admin status update
# ─────────────────────────────────────────────────────────────────────────────
@router.patch("/{report_id}/status")
async def update_status(
    report_id:  _uuid.UUID,
    status_req: dict,
    db:         AsyncSession = Depends(get_db),
) -> JSONResponse:
    result = await db.execute(select(WaterReport).where(WaterReport.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    new_status = status_req.get("status")
    if new_status not in StatusEnum.__members__:
        raise HTTPException(status_code=422, detail=f"Invalid status: {new_status}")

    report.status = StatusEnum(new_status)
    if new_status == "resolved":
        report.resolved_at = datetime.now(timezone.utc)
        # Award resolution trust to reporter
        await trust_engine.award(
            db=db, user_id=report.reporter_id,
            reason=TrustEventReason.report_resolved, report_id=report_id,
        )

    await db.commit()
    return JSONResponse({"id": str(report_id), "status": new_status})


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/reports/{id}/upvote
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/{report_id}/upvote")
async def upvote_report(
    report_id: _uuid.UUID,
    db:        AsyncSession = Depends(get_db),
) -> JSONResponse:
    result = await db.execute(select(WaterReport).where(WaterReport.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    report.upvotes += 1
    await trust_engine.award(
        db=db, user_id=report.reporter_id,
        reason=TrustEventReason.report_upvoted, report_id=report_id,
    )
    await db.commit()
    return JSONResponse({"upvotes": report.upvotes})


# ─── Helpers ──────────────────────────────────────────────────────────────────
def _serialize_report(r: WaterReport) -> dict:
    pt = to_shape(r.location)
    return {
        "id":              str(r.id),
        "title":           r.title,
        "description":     r.description,
        "category":        r.category.value if r.category else None,
        "severity":        r.severity.value  if r.severity  else None,
        "status":          r.status.value    if r.status    else None,
        "location":        {"lat": pt.y, "lng": pt.x},
        "address":         r.address,
        "ward":            r.ward,
        "district":        r.district,
        "state":           r.state or "",
        "imageUrl":        r.image_url,
        "thumbnailUrl":    r.thumbnail_url,
        "reporterId":      str(r.reporter_id),
        "reporterTrust":   0,          # join User in production
        "reporterTier":    "bronze",   # join User in production
        "aiConfidence":    r.ai_confidence,
        "aiSeverityScore": r.ai_severity_score,
        "exifMatch":       r.exif_match,
        "isFloodRisk":     r.is_flood_risk,
        "floodProbability": r.flood_probability,
        "upvotes":         r.upvotes,
        "createdAt":       r.created_at.isoformat() if r.created_at else None,
        "updatedAt":       r.updated_at.isoformat() if r.updated_at else None,
        "resolvedAt":      r.resolved_at.isoformat() if r.resolved_at else None,
    }


async def _upload_to_s3(data: bytes, key: str, content_type: str) -> str:
    """Upload raw image bytes to S3 and return public URL."""
    try:
        s3 = boto3.client(
            "s3",
            region_name=settings.S3_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        )
        s3.put_object(
            Bucket=settings.S3_BUCKET,
            Key=key,
            Body=data,
            ContentType=content_type,
            ACL="public-read",
        )
        return f"https://{settings.S3_BUCKET}.s3.{settings.S3_REGION}.amazonaws.com/{key}"
    except Exception as exc:
        logger.error(f"S3 upload failed: {exc}")
        return ""


async def _upload_thumbnail(data: bytes, key: str, content_type: str) -> str:
    """Generate 320×240 thumbnail, upload, and return URL."""
    try:
        from PIL import Image
        img = Image.open(io.BytesIO(data)).convert("RGB")
        img.thumbnail((320, 240))
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=75)
        return await _upload_to_s3(buf.getvalue(), key, "image/jpeg")
    except Exception:
        return ""
