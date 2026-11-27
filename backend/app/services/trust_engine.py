"""
Civic-Trust Scoring Engine
============================
Trust tiers:
  bronze   (0–99)   — standard delay before appearing on map
  silver  (100–299) — fast-track validation (skip spam check queue)
  gold    (300–749) — instant high-priority alert on submission
  platinum (750+)   — admin-level credibility, triggers emergency workflow

Point events:
  +10  on report submitted (pending)
  +20  on report validated by AI/admin
  -5   on report rejected as spam
  +5   on report upvoted by community (max +50 per report)
  +50  on report resolved (credited to reporter)
"""

from __future__ import annotations

import logging
from enum import Enum
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.report import TrustEvent, User, TrustTierEnum

logger = logging.getLogger(__name__)


class TrustEventReason(str, Enum):
    report_submitted = "report_submitted"
    report_validated = "report_validated"
    report_rejected  = "report_rejected"
    report_resolved  = "report_resolved"
    report_upvoted   = "report_upvoted"


TRUST_DELTAS: dict[TrustEventReason, int] = {
    TrustEventReason.report_submitted: 10,
    TrustEventReason.report_validated: 20,
    TrustEventReason.report_rejected:  -5,
    TrustEventReason.report_resolved:  50,
    TrustEventReason.report_upvoted:   5,
}


def score_to_tier(score: int) -> TrustTierEnum:
    if score >= 750: return TrustTierEnum.platinum
    if score >= 300: return TrustTierEnum.gold
    if score >= 100: return TrustTierEnum.silver
    return TrustTierEnum.bronze


class TrustEngine:
    """Manages all civic-trust mutations."""

    async def award(
        self,
        db:        AsyncSession,
        user_id:   UUID,
        reason:    TrustEventReason,
        report_id: UUID | None = None,
        override_delta: int | None = None,
    ) -> int:
        """
        Award or deduct trust points. Returns the new trust score.
        """
        delta = override_delta if override_delta is not None else TRUST_DELTAS[reason]

        # Fetch user
        result = await db.execute(select(User).where(User.id == user_id))
        user   = result.scalar_one_or_none()
        if not user:
            logger.warning(f"Trust award: user {user_id} not found")
            return 0

        new_score = max(0, user.trust_score + delta)   # floor at 0
        new_tier  = score_to_tier(new_score)

        # Persist event
        event = TrustEvent(
            user_id=user_id,
            delta=delta,
            reason=reason.value,
            report_id=report_id,
        )
        db.add(event)

        # Update user
        await db.execute(
            update(User)
            .where(User.id == user_id)
            .values(trust_score=new_score, trust_tier=new_tier)
        )

        # Log tier-up event
        if new_tier != user.trust_tier:
            logger.info(
                f"User {user_id} levelled up: {user.trust_tier} → {new_tier} "
                f"(score {user.trust_score} → {new_score})"
            )

        await db.commit()
        return new_score

    @staticmethod
    def should_instant_alert(user: User) -> bool:
        """Gold+ users trigger instant high-priority SMS/push alerts."""
        return user.trust_score >= 300  # gold tier

    @staticmethod
    def bypass_spam_queue(user: User) -> bool:
        """Silver+ users skip the async CV spam-check queue."""
        return user.trust_score >= 100  # silver tier
