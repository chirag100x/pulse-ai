"""
Gamification API routes — streak, tokens, daily check-in.
"""

from fastapi import APIRouter
from app.core.gamification import gamification

router = APIRouter()


@router.get("/gamification/state")
async def get_gamification_state():
    """Return current gamification state (streak, tokens, multiplier, etc.)."""
    return gamification.get_state_response()


@router.post("/gamification/checkin")
async def daily_checkin():
    """Process a daily check-in — extends streak, awards tokens."""
    return gamification.daily_checkin()


@router.post("/gamification/log-activity")
async def log_activity(body: dict):
    """Log an activity (meal_logged, workout_done) and award tokens."""
    activity_type = body.get("activity_type", "")
    return gamification.log_activity(activity_type)


@router.post("/gamification/buy-freeze")
async def buy_streak_freeze():
    """Purchase a streak freeze for 500 tokens."""
    return gamification.buy_streak_freeze()


@router.post("/gamification/use-freeze")
async def use_streak_freeze():
    """Consume a streak freeze to preserve the streak."""
    return gamification.use_streak_freeze()
