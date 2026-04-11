from fastapi import APIRouter, HTTPException
from app.models.schemas import UpdateProfileRequest, RecalibrationResponse
from app.services.gemini_service import recalibrate_profile
from app.core.validators import validate_recalibration
from app.core.tdee_calculator import UserProfile, calculate_targets

router = APIRouter()


@router.put("/profile/update", response_model=RecalibrationResponse)
async def update_profile(request: UpdateProfileRequest):
    """
    Update the user's profile and trigger the AI Re-calibration Engine.
    Compares old vs new profile, detects changes, and returns directives
    on which plans (workout/diet) need rebuilding plus a user notification.
    """
    # Import the stored profile from the user module
    from app.routes.user import _stored_profile, _stored_targets

    if not _stored_profile:
        raise HTTPException(
            status_code=404,
            detail="No profile found. Please complete onboarding first."
        )

    # Snapshot the old profile
    old_profile = dict(_stored_profile)

    # Build the new profile by merging updates onto the existing one
    update_data = request.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided to update."
        )

    new_profile = {**old_profile, **update_data}

    # Call Gemini AI for recalibration analysis
    try:
        raw_result = await recalibrate_profile(
            old_profile=old_profile,
            new_profile=new_profile
        )
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=f"AI recalibration failed: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")

    # Validate the AI response
    valid, clean_result, errors = validate_recalibration(raw_result)
    if not valid:
        raise HTTPException(
            status_code=502,
            detail=f"AI returned invalid recalibration: {'; '.join(errors)}"
        )

    # Persist the updated profile (update the in-memory stores)
    import app.routes.user as user_module
    user_module._stored_profile = new_profile

    # Recalculate TDEE/targets if diet rebuild is triggered
    if clean_result.get("trigger_diet_rebuild"):
        try:
            profile_obj = UserProfile(**new_profile)
            new_targets = calculate_targets(profile_obj)
            user_module._stored_targets = {
                "calories": new_targets.calories,
                "protein_g": new_targets.protein_g,
                "carbs_g": new_targets.carbs_g,
                "fat_g": new_targets.fat_g,
                "fiber_g": new_targets.fiber_g,
                "water_l": new_targets.water_l,
                "bmr": new_targets.bmr,
                "tdee": new_targets.tdee,
                "goal": new_targets.goal,
                "diet": new_targets.diet,
            }
        except Exception:
            pass  # Targets recalc is best-effort; profile is already saved

    return clean_result
