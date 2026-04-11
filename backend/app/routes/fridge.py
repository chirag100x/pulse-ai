from fastapi import APIRouter, UploadFile, File, HTTPException
from app.utils.helpers import validate_and_read_image
from app.services.gemini_service import scan_fridge
from app.services.openai_service import generate_recipe

router = APIRouter()

# In-memory: store last known user profile and daily consumption
# In production this would be a database
_user_state = {
    "profile": None,
    "targets": None,
    "consumed": {
        "calories": 0.0,
        "protein_g": 0.0,
        "carbs_g": 0.0,
        "fat_g": 0.0
    }
}

def get_macro_gaps() -> dict:
    """Calculate what macros the user still needs today."""
    if not _user_state["targets"]:
        # Default targets if no profile set yet
        return {
            "protein_g": 50.0,
            "carbs_g": 100.0,
            "calories": 500.0,
            "fat_g": 20.0
        }
    
    targets = _user_state["targets"]
    consumed = _user_state["consumed"]
    
    return {
        "protein_g": max(0, targets.get("protein_g", 160) - consumed["protein_g"]),
        "carbs_g": max(0, targets.get("carbs_g", 300) - consumed["carbs_g"]),
        "calories": max(0, targets.get("calories", 2500) - consumed["calories"]),
        "fat_g": max(0, targets.get("fat_g", 80) - consumed["fat_g"])
    }

def get_user_diet() -> str:
    """Get user diet preference or default."""
    if _user_state["profile"]:
        return _user_state["profile"].get("diet", "non_veg")
    return "non_veg"

def get_user_goal() -> str:
    """Get user goal or default."""
    if _user_state["profile"]:
        return _user_state["profile"].get("goal", "maintenance")
    return "maintenance"

@router.post("/scan-fridge")
async def scan_fridge_endpoint(
    file: UploadFile = File(..., description="Photo of your fridge or pantry")
):
    """
    Upload a fridge photo → identify ingredients → 
    calculate macro gaps → suggest a recipe.
    """
    
    # Step 1: Validate image
    image_bytes, media_type = await validate_and_read_image(file)
    
    # Step 2: Scan fridge with Gemini Vision
    try:
        scan_result = await scan_fridge(image_bytes, media_type)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Fridge scanning failed: {str(e)}"
        )
    
    # Step 3: Handle unidentifiable image
    if scan_result.get("cannot_identify", False):
        raise HTTPException(
            status_code=422,
            detail={
                "error": "could_not_identify",
                "message": "Could not identify food items in this image.",
                "tips": [
                    "Open fridge door fully before taking photo",
                    "Ensure good lighting",
                    "Take photo straight on, not at an angle",
                    "Make sure items are visible and not hidden"
                ]
            }
        )
    
    # Step 4: Extract ingredient names
    raw_ingredients = scan_result.get("ingredients", [])
    
    if not raw_ingredients:
        raise HTTPException(
            status_code=422,
            detail="No food items were identified in the image."
        )
    
    ingredient_names = [
        item["name"] for item in raw_ingredients
        if item.get("name") and len(item["name"].strip()) > 0
    ]
    
    # Step 5: Get macro gaps
    macro_gaps = get_macro_gaps()
    diet = get_user_diet()
    goal = get_user_goal()
    
    # Step 6: Generate recipe with GPT-4o
    try:
        recipe = await generate_recipe(
            fridge_ingredients=ingredient_names,
            macro_gaps=macro_gaps,
            diet=diet,
            goal=goal
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Recipe generation failed: {str(e)}"
        )
    
    # Step 7: Return complete response
    return {
        "success": True,
        "found_ingredients": ingredient_names,
        "ingredient_count": len(ingredient_names),
        "scan_quality": scan_result.get("scan_quality", "unknown"),
        "macro_gaps": macro_gaps,
        "diet": diet,
        "goal": goal,
        "recipe": recipe
    }

@router.post("/scan-fridge/update-state")
async def update_fridge_state(body: dict):
    """
    Update user profile and consumed macros for gap calculation.
    Called after onboarding or food logging.
    """
    if "profile" in body:
        _user_state["profile"] = body["profile"]
    if "targets" in body:
        _user_state["targets"] = body["targets"]
    if "consumed" in body:
        _user_state["consumed"].update(body["consumed"])
    return {"updated": True, "state": _user_state}
