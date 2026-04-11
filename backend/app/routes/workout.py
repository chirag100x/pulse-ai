from fastapi import APIRouter, HTTPException
from app.models.schemas import GenerateWorkoutRequest, AIWorkoutPlanResponse
from app.services.gemini_service import generate_ai_workout
from app.core.validators import validate_workout_plan

router = APIRouter()

# In-memory store for the last generated workout plan
_cached_workout_plan = {}


@router.post("/workout/generate", response_model=AIWorkoutPlanResponse)
async def generate_workout(request: GenerateWorkoutRequest):
    """
    Generate a personalized weekly workout plan using Gemini AI.
    Takes user constraints (days, location, level, injuries)
    and returns a structured plan with injury-safe exercises.
    """
    # Validate inputs
    if request.days_per_week < 2 or request.days_per_week > 6:
        raise HTTPException(
            status_code=400,
            detail="days_per_week must be between 2 and 6"
        )

    valid_locations = ["gym", "home"]
    if request.location.lower() not in valid_locations:
        raise HTTPException(
            status_code=400,
            detail=f"location must be one of: {valid_locations}"
        )

    valid_levels = ["beginner", "novice", "intermediate", "advanced"]
    if request.fitness_level.lower() not in valid_levels:
        raise HTTPException(
            status_code=400,
            detail=f"fitness_level must be one of: {valid_levels}"
        )

    try:
        raw_plan = await generate_ai_workout(
            days_per_week=request.days_per_week,
            location=request.location.lower(),
            fitness_level=request.fitness_level.lower(),
            injuries=request.injuries or ""
        )
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=f"AI generation failed: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")

    # Validate and sanitize the response
    valid, clean_plan, errors = validate_workout_plan(raw_plan)

    if not valid:
        raise HTTPException(
            status_code=502,
            detail=f"AI returned invalid workout plan: {'; '.join(errors)}"
        )

    # Cache for retrieval
    global _cached_workout_plan
    _cached_workout_plan = clean_plan

    return clean_plan


@router.get("/workout/plan")
async def get_workout_plan():
    """
    Retrieve the last generated AI workout plan.
    """
    if not _cached_workout_plan:
        raise HTTPException(
            status_code=404,
            detail="No workout plan generated yet. Use POST /workout/generate first."
        )
    return _cached_workout_plan
