from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.core.tdee_calculator import UserProfile, calculate_targets
from app.core.workout_generator import generate_plan

router = APIRouter()

_stored_profile = {}
_stored_targets = {}
_stored_workout = {}

class OnboardRequest(BaseModel):
    name: str
    dob: str
    gender: str
    height_cm: float
    weight_kg: float
    body_type: str = "mesomorph"
    goal: str = "maintenance"
    diet: str = "non_veg"
    allergies: str = ""
    workout_loc: str = "gym"
    level: str = "intermediate"
    days_per_week: int = 5
    session_min: int = 60
    injuries: str = ""

@router.post("/onboard")
async def onboard(request: OnboardRequest):
    global _stored_profile, _stored_targets, _stored_workout
    
    profile = UserProfile(**request.model_dump())
    targets = calculate_targets(profile)
    workout = generate_plan(profile)
    
    _stored_profile = request.model_dump()
    _stored_targets = {
        "calories": targets.calories,
        "protein_g": targets.protein_g,
        "carbs_g": targets.carbs_g,
        "fat_g": targets.fat_g,
        "fiber_g": targets.fiber_g,
        "water_l": targets.water_l,
        "bmr": targets.bmr,
        "tdee": targets.tdee,
        "goal": targets.goal,
        "diet": targets.diet
    }
    _stored_workout = workout
    
    return {
        "success": True,
        "message": f"Welcome to PulseAI, {request.name}!",
        "targets": _stored_targets,
        "workout": _stored_workout,
        "profile": _stored_profile
    }

@router.get("/profile")
async def get_profile():
    if not _stored_profile:
        raise HTTPException(
            status_code=404,
            detail="No profile found. Please complete onboarding first."
        )
    return {
        "profile": _stored_profile,
        "targets": _stored_targets,
        "workout": _stored_workout
    }
