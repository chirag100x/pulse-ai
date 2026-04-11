from fastapi import APIRouter, UploadFile, File, Query, HTTPException
from pydantic import BaseModel
from datetime import datetime
from app.utils.helpers import validate_and_read_image
from app.services.gemini_service import scan_plate
from app.services.openai_service import parse_food_text
from app.services.macro_service import calculate_meal

router = APIRouter()

_daily_log = []

class LogFoodTextRequest(BaseModel):
    text: str
    meal_type: str = "meal"

def get_daily_totals() -> dict:
    totals = {
        "calories": 0.0, "protein_g": 0.0,
        "carbs_g": 0.0, "fat_g": 0.0,
        "fiber_g": 0.0
    }
    for entry in _daily_log:
        macros = entry.get("macros", {})
        totals["calories"]  += macros.get("total_calories", 0)
        totals["protein_g"] += macros.get("total_protein_g", 0)
        totals["carbs_g"]   += macros.get("total_carbs_g", 0)
        totals["fat_g"]     += macros.get("total_fat_g", 0)
        totals["fiber_g"]   += macros.get("total_fiber_g", 0)
    return {k: round(v, 1) for k, v in totals.items()}

@router.post("/log-food/text")
async def log_food_text(request: LogFoodTextRequest):
    if not request.text.strip():
        raise HTTPException(status_code=422, detail="Food description cannot be empty.")
    
    try:
        ingredients = await parse_food_text(request.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse food: {str(e)}")
    
    if not ingredients:
        raise HTTPException(status_code=422, detail="Could not parse any ingredients from description.")
    
    macros = calculate_meal(ingredients)
    
    entry = {
        "meal_type": request.meal_type,
        "description": request.text,
        "ingredients": macros["ingredients"],
        "macros": macros,
        "logged_at": datetime.now().isoformat()
    }
    _daily_log.append(entry)
    
    return {
        "success": True,
        "meal_name": request.text[:50],
        "ingredients": macros["ingredients"],
        "macros": macros,
        "daily_totals": get_daily_totals()
    }

@router.post("/log-food/photo")
async def log_food_photo(
    file: UploadFile = File(...),
    meal_type: str = Query(default="meal")
):
    image_bytes, media_type = await validate_and_read_image(file)
    
    try:
        scan = await scan_plate(image_bytes, media_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to scan food: {str(e)}")
    
    if scan.get("cannot_identify"):
        raise HTTPException(status_code=422, detail="Could not identify food in image.")
    
    raw_ingredients = scan.get("ingredients", [])
    if not raw_ingredients:
        raise HTTPException(status_code=422, detail="No ingredients found in image.")
    
    ingredients = [
        {"name": i["name"], "weight_g": i.get("weight_g", 100)}
        for i in raw_ingredients if i.get("name")
    ]
    
    macros = calculate_meal(ingredients)
    
    entry = {
        "meal_type": meal_type,
        "meal_name": scan.get("meal_name", "Unknown Meal"),
        "ingredients": macros["ingredients"],
        "macros": macros,
        "logged_at": datetime.now().isoformat()
    }
    _daily_log.append(entry)
    
    return {
        "success": True,
        "meal_name": scan.get("meal_name", "Unknown Meal"),
        "ingredients": macros["ingredients"],
        "macros": macros,
        "daily_totals": get_daily_totals()
    }

@router.get("/daily-progress")
async def get_daily_progress():
    return {
        "date": datetime.now().date().isoformat(),
        "meal_count": len(_daily_log),
        "totals": get_daily_totals(),
        "log": _daily_log
    }

@router.delete("/daily-log/reset")
async def reset_log():
    _daily_log.clear()
    return {"cleared": True, "message": "Daily log reset."}
