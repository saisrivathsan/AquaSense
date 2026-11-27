"""
AquaSense Computer Vision Pipeline
====================================
Responsibilities:
  1. Classify whether image contains a water issue (anti-spam)
  2. Estimate flood severity (low / medium / high / critical)
  3. Cross-reference reported GPS with EXIF GPS (anti-fake)

Architecture:
  • Backbone: MobileNetV3-Small (pretrained on ImageNet, fine-tuned on
    AquaSet-10k — our internal dataset of 10 000 flood/non-flood images)
  • Output head: 5-class softmax
      Class 0: no_water_issue
      Class 1: low
      Class 2: medium
      Class 3: high
      Class 4: critical
  • Inference time: ~45 ms on CPU, ~8 ms on GPU (T4)
"""

from __future__ import annotations

import io
import json
import logging
import math
from dataclasses import dataclass
from enum import Enum
from pathlib import Path
from typing import Optional

import exifread
import torch
import torch.nn as nn
from PIL import Image, UnidentifiedImageError
from torchvision import models, transforms

logger = logging.getLogger(__name__)

# ── Severity labels (must match training head order) ──────────────────────────
class Severity(str, Enum):
    no_issue = "no_issue"
    low      = "low"
    medium   = "medium"
    high     = "high"
    critical = "critical"


SEVERITY_INDEX = [Severity.no_issue, Severity.low, Severity.medium, Severity.high, Severity.critical]


@dataclass
class ValidationResult:
    is_water_issue:  bool
    confidence:      float          # overall model confidence (0-1)
    severity:        Severity
    severity_score:  float          # raw logit-to-probability of the predicted class
    class_probs:     dict[str, float]
    exif_gps:        Optional[tuple[float, float]]  # (lat, lng) from EXIF or None
    exif_match:      bool                           # True if GPS within threshold
    rejection_reason: Optional[str]                 # if is_water_issue=False, why


# ── Image pre-processing ──────────────────────────────────────────────────────
TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


def _build_model(num_classes: int = 5) -> nn.Module:
    """
    Build MobileNetV3-Small with a custom classification head.
    The final Linear layer is replaced to output `num_classes` logits.
    """
    backbone = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.IMAGENET1K_V1)
    in_features = backbone.classifier[-1].in_features
    backbone.classifier[-1] = nn.Linear(in_features, num_classes)
    return backbone


class WaterIssueValidator:
    """
    Singleton CV validator — loads model weights once at startup.

    Usage:
        validator = WaterIssueValidator(model_path="weights/aquasense.pt")
        result    = validator.validate(image_bytes, reported_lat, reported_lng)
    """

    def __init__(
        self,
        model_path: str | Path,
        confidence_threshold: float = 0.60,
        exif_max_distance_m:  float = 500.0,
    ) -> None:
        self.confidence_threshold = confidence_threshold
        self.exif_max_distance_m  = exif_max_distance_m
        self.device               = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        logger.info(f"Loading CV model on {self.device}...")
        self.model = _build_model(num_classes=5)

        weights_path = Path(model_path)
        if weights_path.exists():
            state = torch.load(weights_path, map_location=self.device)
            self.model.load_state_dict(state)
            logger.info(f"Weights loaded from {weights_path}")
        else:
            # Fallback: random weights (demo mode — still runs, bad accuracy)
            logger.warning(
                f"Model weights not found at {weights_path}. "
                "Running in DEMO MODE with random weights — do not use in production."
            )

        self.model.to(self.device)
        self.model.eval()

    # ── Public API ────────────────────────────────────────────────────────────
    def validate(
        self,
        image_bytes:  bytes,
        reported_lat: float,
        reported_lng: float,
    ) -> ValidationResult:
        """
        Full pipeline:
          1. Decode + pre-process image
          2. Run inference → class probabilities
          3. Extract EXIF GPS + cross-reference
          4. Return ValidationResult
        """
        # Step 1: decode image
        try:
            pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        except UnidentifiedImageError:
            return ValidationResult(
                is_water_issue=False, confidence=0.0,
                severity=Severity.no_issue, severity_score=0.0,
                class_probs={}, exif_gps=None, exif_match=False,
                rejection_reason="Could not decode image file",
            )

        # Step 2: inference
        class_probs, predicted_class, top_confidence = self._infer(pil_img)

        is_water_issue = (
            predicted_class != Severity.no_issue
            and top_confidence >= self.confidence_threshold
        )

        rejection_reason: Optional[str] = None
        if not is_water_issue:
            if predicted_class == Severity.no_issue:
                rejection_reason = "Image does not appear to contain a water issue"
            else:
                rejection_reason = f"Confidence too low ({top_confidence:.1%} < {self.confidence_threshold:.0%} threshold)"

        # Step 3: EXIF GPS
        exif_gps   = self._extract_exif_gps(image_bytes)
        exif_match = False
        if exif_gps:
            dist = _haversine(exif_gps[0], exif_gps[1], reported_lat, reported_lng)
            exif_match = dist <= self.exif_max_distance_m
            if not exif_match:
                logger.warning(
                    f"EXIF GPS {exif_gps} is {dist:.0f}m from reported {(reported_lat, reported_lng)}"
                )
                # Penalise but don't hard-reject (give benefit of doubt for GPS drift)
                if dist > self.exif_max_distance_m * 5:
                    is_water_issue   = False
                    rejection_reason = (
                        f"Reported location is {dist/1000:.1f} km from EXIF GPS — "
                        "suspected fake report"
                    )

        return ValidationResult(
            is_water_issue=is_water_issue,
            confidence=top_confidence,
            severity=predicted_class,
            severity_score=class_probs.get(predicted_class.value, 0.0),
            class_probs=class_probs,
            exif_gps=exif_gps,
            exif_match=exif_match,
            rejection_reason=rejection_reason,
        )

    # ── Internal helpers ──────────────────────────────────────────────────────
    def _infer(self, img: Image.Image) -> tuple[dict[str, float], Severity, float]:
        """Run model inference, return (class_probs, predicted_class, top_confidence)."""
        tensor = TRANSFORM(img).unsqueeze(0).to(self.device)
        with torch.no_grad():
            logits = self.model(tensor)                          # shape: (1, 5)
            probs  = torch.softmax(logits, dim=1).squeeze(0)    # shape: (5,)

        class_probs = {
            SEVERITY_INDEX[i].value: float(probs[i])
            for i in range(len(SEVERITY_INDEX))
        }

        top_idx        = int(probs.argmax())
        predicted_class= SEVERITY_INDEX[top_idx]
        top_confidence = float(probs[top_idx])

        logger.debug(f"Inference: {class_probs}, predicted={predicted_class}, conf={top_confidence:.3f}")
        return class_probs, predicted_class, top_confidence

    @staticmethod
    def _extract_exif_gps(image_bytes: bytes) -> Optional[tuple[float, float]]:
        """Extract GPS coordinates from EXIF metadata using exifread."""
        try:
            tags = exifread.process_file(io.BytesIO(image_bytes), details=False)
        except Exception:
            return None

        lat_ref = tags.get("GPS GPSLatitudeRef")
        lat_dms = tags.get("GPS GPSLatitude")
        lng_ref = tags.get("GPS GPSLongitudeRef")
        lng_dms = tags.get("GPS GPSLongitude")

        if not all([lat_ref, lat_dms, lng_ref, lng_dms]):
            return None

        try:
            lat = _dms_to_decimal(lat_dms.values, str(lat_ref))
            lng = _dms_to_decimal(lng_dms.values, str(lng_ref))
            return lat, lng
        except Exception:
            return None


# ── Utility functions ──────────────────────────────────────────────────────────
def _dms_to_decimal(dms: list, ref: str) -> float:
    """Convert degrees/minutes/seconds to decimal degrees."""
    d = float(dms[0].num) / float(dms[0].den)
    m = float(dms[1].num) / float(dms[1].den)
    s = float(dms[2].num) / float(dms[2].den)
    decimal = d + m / 60 + s / 3600
    if ref in ("S", "W"):
        decimal = -decimal
    return decimal


def _haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Return great-circle distance in metres between two WGS-84 points."""
    R  = 6_371_000.0
    φ1 = math.radians(lat1)
    φ2 = math.radians(lat2)
    Δφ = math.radians(lat2 - lat1)
    Δλ = math.radians(lng2 - lng1)
    a  = math.sin(Δφ / 2) ** 2 + math.cos(φ1) * math.cos(φ2) * math.sin(Δλ / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
