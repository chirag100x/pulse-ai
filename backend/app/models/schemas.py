from datetime import date
from pydantic import BaseModel
from typing import Optional

class UserProfile(BaseModel):
    name: str
    dob: str
    gender: str
    height_cm: float
    weight_kg: float
    body_type: str
    goal: str
    diet: str
    allergies: str
    workout_loc: str
    level: str
    days_per_week: int
    session_min: int
    injuries: Optional[str] = ""

class DailyTargets(BaseModel):
    calories: int
    protein_g: int
    carbs_g: int
    fat_g: int
    fiber_g: int
    water_l: float
    bmr: int
    tdee: int
    surplus_deficit: int
    goal: str
    diet: str

class IngredientItem(BaseModel):
    name: str
    canonical_name: str
    weight_g: float
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    data_source: str

class MealMacros(BaseModel):
    total_calories: float
    total_protein_g: float
    total_carbs_g: float
    total_fat_g: float
    total_fiber_g: float
    total_sugar_g: float
    macro_ratio: dict
    ingredients: list[IngredientItem]

class MacroStatusItem(BaseModel):
    macro: str
    eaten: float
    target: float
    remaining: float
    percent: float
    status: str

class DailyProgressResponse(BaseModel):
    progress: dict[str, MacroStatusItem]
    over_macros: list[str]
    under_macros: list[str]
    needs_fridge_scan: bool
    overall_status: str
    calories_remaining: float
    protein_remaining: float
    summary_message: str

class WorkoutExercise(BaseModel):
    name: str
    sets: int
    reps: str
    rest: str
    tip: str
    muscle_group: str

class WorkoutDay(BaseModel):
    day_type: str
    name: str
    exercises: list[WorkoutExercise]
    duration_min: int
    warmup: str
    cooldown: str

class WeeklySplitDay(BaseModel):
    day: str
    type: str
    name: str
    is_rest: bool

class OnboardRequest(UserProfile):
    pass

class OnboardResponse(BaseModel):
    targets: DailyTargets
    workout: WorkoutDay
    weekly_split: list[WeeklySplitDay]
    message: str

class LogFoodTextRequest(BaseModel):
    text: str
    meal_type: str
    time: str

class FoodLogResponse(BaseModel):
    meal_name: str
    ingredients: list[IngredientItem]
    macros: MealMacros
    daily_progress: DailyProgressResponse
    suggestion: str

class RecipeResponse(BaseModel):
    recipe_name: str
    description: str
    macros: dict
    ingredients_used: list[dict]
    steps: list[str]
    why_this_works: str

class FridgeScanResponse(BaseModel):
    found_ingredients: list[str]
    ingredient_count: int
    macro_gaps: dict
    recipe: RecipeResponse
    scan_quality: str

class HealthResponse(BaseModel):
    status: str
    checks: dict
    all_ok: bool


# ── AI Workout Generation Schemas ──────────────────────────────

class GenerateWorkoutRequest(BaseModel):
    days_per_week: int = 5
    location: str = "gym"           # "gym" or "home"
    fitness_level: str = "intermediate"  # "beginner", "intermediate", "advanced"
    injuries: Optional[str] = ""

class AIWorkoutExercise(BaseModel):
    name: str
    sets: int
    reps: str
    rest_time: str
    injury_sub_notes: Optional[str] = None

class AIWorkoutDay(BaseModel):
    day_name: str
    focus_area: str
    exercises: list[AIWorkoutExercise]

class AIWorkoutPlanResponse(BaseModel):
    split_type: str
    safety_overview: str
    workouts: list[AIWorkoutDay]


# ── Re-calibration Engine Schemas ──────────────────────────────

class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    dob: Optional[str] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    body_type: Optional[str] = None
    goal: Optional[str] = None
    diet: Optional[str] = None
    allergies: Optional[str] = None
    workout_loc: Optional[str] = None
    level: Optional[str] = None
    days_per_week: Optional[int] = None
    session_min: Optional[int] = None
    injuries: Optional[str] = None

class RecalibrationResponse(BaseModel):
    detected_changes: list[str]
    trigger_workout_rebuild: bool
    trigger_diet_rebuild: bool
    system_recalculation_notes: str
    user_notification_message: str

