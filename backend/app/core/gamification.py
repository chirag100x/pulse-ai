"""
PulseAI Gamification Engine
Manages the token economy, streaks, multipliers, and streak freezes.
All state is in-memory (matches existing codebase pattern).
"""

from datetime import date, timedelta

# ── Multiplier Tiers ──────────────────────────────────────────
MULTIPLIER_TIERS = [
    (30, 2.0),   # 30-day streak → 2.0x
    (7,  1.5),   # 7-day streak  → 1.5x
    (0,  1.0),   # default       → 1.0x
]

# ── Token Costs ───────────────────────────────────────────────
STREAK_FREEZE_COST = 500

# ── Base Token Awards ─────────────────────────────────────────
TOKEN_AWARDS = {
    "meal_logged":    10,
    "workout_done":   50,
    "daily_checkin":   5,
}


class GamificationState:
    """Single-user gamification state manager."""

    def __init__(self):
        self.token_balance: int = 0
        self.current_streak: int = 0
        self.streak_freeze_inventory: int = 0
        self.tasks_completed_today: list[str] = []
        self.tasks_remaining_today: list[str] = [
            "Log breakfast", "Log lunch", "Log dinner", "Complete workout", "Agent check-in"
        ]
        self.daily_goal: str = "Hit your calorie & protein targets"
        self.last_checkin_date: date | None = None
        self.token_history: list[dict] = []

    # ── Computed Properties ────────────────────────────────────

    @property
    def current_multiplier(self) -> float:
        for threshold, mult in MULTIPLIER_TIERS:
            if self.current_streak >= threshold:
                return mult
        return 1.0

    # ── Token Operations ───────────────────────────────────────

    def award_tokens(self, base_amount: int, reason: str) -> dict:
        """Award tokens with multiplier applied. Returns award details."""
        effective = int(base_amount * self.current_multiplier)
        self.token_balance += effective
        entry = {
            "base": base_amount,
            "multiplier": self.current_multiplier,
            "effective": effective,
            "reason": reason,
            "balance_after": self.token_balance,
        }
        self.token_history.append(entry)
        return entry

    def spend_tokens(self, amount: int, reason: str) -> bool:
        """Spend tokens. Returns False if insufficient balance."""
        if self.token_balance < amount:
            return False
        self.token_balance -= amount
        self.token_history.append({
            "base": -amount,
            "multiplier": 1.0,
            "effective": -amount,
            "reason": reason,
            "balance_after": self.token_balance,
        })
        return True

    # ── Streak Operations ──────────────────────────────────────

    def daily_checkin(self) -> dict:
        """Process daily check-in. Awards tokens, extends streak."""
        today = date.today()

        if self.last_checkin_date == today:
            return {
                "already_checked_in": True,
                "streak": self.current_streak,
                "tokens_awarded": 0,
            }

        # Check if streak continues or breaks
        if self.last_checkin_date is not None:
            gap = (today - self.last_checkin_date).days
            if gap > 1:
                # Missed day(s) — streak broken
                self.current_streak = 0

        self.current_streak += 1
        self.last_checkin_date = today

        # Mark check-in task as completed
        self._complete_task("Agent check-in")

        award = self.award_tokens(TOKEN_AWARDS["daily_checkin"], "Daily agent check-in")

        return {
            "already_checked_in": False,
            "streak": self.current_streak,
            "multiplier": self.current_multiplier,
            "tokens_awarded": award["effective"],
        }

    def use_streak_freeze(self) -> dict:
        """Consume a streak freeze to save the streak."""
        if self.streak_freeze_inventory <= 0:
            return {"success": False, "reason": "No streak freezes available"}

        self.streak_freeze_inventory -= 1
        return {
            "success": True,
            "freezes_remaining": self.streak_freeze_inventory,
            "streak_preserved": self.current_streak,
        }

    def buy_streak_freeze(self) -> dict:
        """Purchase a streak freeze for STREAK_FREEZE_COST tokens."""
        if self.token_balance < STREAK_FREEZE_COST:
            return {
                "success": False,
                "reason": f"Need {STREAK_FREEZE_COST} tokens, you have {self.token_balance}",
            }
        self.spend_tokens(STREAK_FREEZE_COST, "Purchased streak freeze")
        self.streak_freeze_inventory += 1
        return {
            "success": True,
            "freezes_owned": self.streak_freeze_inventory,
            "balance": self.token_balance,
        }

    # ── Activity Logging ───────────────────────────────────────

    def log_activity(self, activity_type: str) -> dict:
        """Log a completed activity and award tokens."""
        if activity_type not in TOKEN_AWARDS:
            return {"success": False, "reason": f"Unknown activity: {activity_type}"}

        base = TOKEN_AWARDS[activity_type]
        award = self.award_tokens(base, activity_type.replace("_", " ").title())

        # Map activity types to task names
        task_map = {
            "meal_logged": "Log meal",
            "workout_done": "Complete workout",
        }
        task_name = task_map.get(activity_type)
        if task_name:
            self._complete_task(task_name)

        return {
            "success": True,
            "activity": activity_type,
            "tokens_awarded": award["effective"],
            "multiplier": self.current_multiplier,
            "new_balance": self.token_balance,
        }

    # ── Task Tracking ──────────────────────────────────────────

    def _complete_task(self, task_name: str):
        """Move a task from remaining to completed."""
        # Fuzzy match — find the first remaining task that contains the key phrase
        for t in self.tasks_remaining_today:
            if task_name.lower() in t.lower():
                self.tasks_remaining_today.remove(t)
                self.tasks_completed_today.append(t)
                return
        # If not found in remaining, just add to completed
        if task_name not in self.tasks_completed_today:
            self.tasks_completed_today.append(task_name)

    # ── State Export (for prompt injection) ─────────────────────

    def get_state_for_prompt(self, user_name: str = "User") -> dict:
        """Returns state dict for injecting into the agent system prompt."""
        return {
            "user_name": user_name,
            "token_balance": self.token_balance,
            "current_streak": self.current_streak,
            "current_multiplier": self.current_multiplier,
            "streak_freeze_inventory": self.streak_freeze_inventory,
            "daily_goal": self.daily_goal,
            "tasks_completed_list": ", ".join(self.tasks_completed_today) or "None yet",
            "tasks_remaining_list": ", ".join(self.tasks_remaining_today) or "All done!",
        }

    def get_state_response(self) -> dict:
        """Returns full state for API response."""
        return {
            "token_balance": self.token_balance,
            "current_streak": self.current_streak,
            "current_multiplier": self.current_multiplier,
            "streak_freeze_inventory": self.streak_freeze_inventory,
            "tasks_completed_today": self.tasks_completed_today,
            "tasks_remaining_today": self.tasks_remaining_today,
            "daily_goal": self.daily_goal,
        }


# ── Singleton instance ────────────────────────────────────────
gamification = GamificationState()
