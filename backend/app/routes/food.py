from fastapi import APIRouter, UploadFile, File, Query, HTTPException
import time
from app.utils.helpers import validate_and_read_image
from app.services.gemini_service import scan_plate
from app.services.openai_service import generate_recipe
from app.services.macro_service import calculate_meal

router = APIRouter()

@router.post("/analyze-food")
async def analyze_food(
    file: UploadFile = File(...),
    goal: str = Query(default="maintenance")
):
    start = time.time()
    
    image_bytes, media_type = await validate_and_read_image(file)
    
    try:
        scan = await scan_plate(image_bytes, media_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {str(e)}")
    
    if scan.get("cannot_identify"):
        raise HTTPException(
            status_code=422,
            detail="Could not identify food in image. Please try a clearer photo."
        )
    
    raw_ingredients = scan.get("ingredients", [])
    if not raw_ingredients:
        raise HTTPException(status_code=422, detail="No food detected in image.")
    
    ingredients = [
        {"name": i["name"], "weight_g": i.get("weight_g", 100)}
        for i in raw_ingredients if i.get("name")
    ]
    
    macros = calculate_meal(ingredients)
    
    try:
        recipe = await generate_recipe(
            fridge_ingredients=[i["name"] for i in ingredients],
            macro_gaps={"protein_g": 30, "carbs_g": 50, "calories": 300, "fat_g": 10},
            diet="non_veg",
            goal=goal
        )
    except Exception:
        recipe = {"recipe_name": "Analysis complete", "steps": [], "estimated_macros": {}}
    
    return {
        "success": True,
        "meal_name": scan.get("meal_name", "Unknown Meal"),
        "ingredients": macros["ingredients"],
        "macros": macros,
        "recipe": recipe,
        "processing_time_ms": round((time.time() - start) * 1000, 2)
    }
