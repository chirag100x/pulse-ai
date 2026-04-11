import json
import pathlib
import difflib
import re
from typing import Optional

db_path = pathlib.Path(__file__).parent.parent / "data" / "nutrition_db.json"
try:
    with open(db_path, "r", encoding="utf-8") as f:
        NUTRITION_DB = json.load(f)
except Exception:
    NUTRITION_DB = {}

ALIAS_INDEX = {}
for canonical_name, data in NUTRITION_DB.items():
    ALIAS_INDEX[canonical_name.lower()] = canonical_name.lower()
    for alias in data.get("aliases", []):
        ALIAS_INDEX[alias.lower()] = canonical_name.lower()

def normalize_name(raw: str) -> str:
    name = raw.lower().strip()
    name = re.sub(r'\(.*?\)', '', name)
    name = re.sub(r'[^\w\s]', '', name)
    name = re.sub(r'\s+', ' ', name).strip()
    return name

def find_canonical(name: str) -> Optional[str]:
    normalized = normalize_name(name)
    if normalized in ALIAS_INDEX:
        return ALIAS_INDEX[normalized]
    
    matches = difflib.get_close_matches(normalized, list(ALIAS_INDEX.keys()), n=1, cutoff=0.72)
    if matches:
        return ALIAS_INDEX[matches[0]]
        
    for alias in ALIAS_INDEX:
        if alias in normalized or normalized in alias:
            return ALIAS_INDEX[alias]
            
    return None

def get_nutrition(canonical: str) -> Optional[dict]:
    if canonical and canonical in NUTRITION_DB:
        data = NUTRITION_DB[canonical]
        return {
            "calories": data.get("calories", 0),
            "protein": data.get("protein", 0),
            "carbs": data.get("carbs", 0),
            "fat": data.get("fat", 0),
            "fiber": data.get("fiber", 0),
            "sugar": data.get("sugar", 0)
        }
    return None

def estimate_by_category(name: str, weight_g: float) -> dict:
    name_lower = name.lower()
    scale = weight_g / 100.0
    templates = {
        "meat":      {"calories":200,"protein":25,"carbs":0,"fat":10,"fiber":0,"sugar":0},
        "grain":     {"calories":130,"protein":3,"carbs":28,"fat":1,"fiber":2,"sugar":0},
        "vegetable": {"calories":30,"protein":2,"carbs":6,"fat":0,"fiber":2,"sugar":2},
        "fruit":     {"calories":60,"protein":1,"carbs":15,"fat":0,"fiber":2,"sugar":10},
        "dairy":     {"calories":150,"protein":8,"carbs":5,"fat":8,"fiber":0,"sugar":5},
        "oil":       {"calories":800,"protein":0,"carbs":0,"fat":90,"fiber":0,"sugar":0},
        "default":   {"calories":100,"protein":5,"carbs":15,"fat":3,"fiber":1,"sugar":2}
    }
    
    if any(k in name_lower for k in ["chicken","beef","fish","meat","pork","lamb","turkey","egg"]):
        t = templates["meat"]
    elif any(k in name_lower for k in ["rice","bread","pasta","oat","roti","naan"]):
        t = templates["grain"]
    elif any(k in name_lower for k in ["oil","butter","ghee"]):
        t = templates["oil"]
    elif any(k in name_lower for k in ["milk","cheese","yogurt","paneer","curd"]):
        t = templates["dairy"]
    elif any(k in name_lower for k in ["apple","banana","mango","berry","fruit"]):
        t = templates["fruit"]
    elif any(k in name_lower for k in ["spinach","broccoli","carrot","onion","salad"]):
        t = templates["vegetable"]
    else:
        t = templates["default"]
        
    return {
        "calories": round(t["calories"]*scale, 1),
        "protein_g": round(t["protein"]*scale, 1),
        "carbs_g": round(t["carbs"]*scale, 1),
        "fat_g": round(t["fat"]*scale, 1),
        "fiber_g": round(t["fiber"]*scale, 1),
        "sugar_g": round(t["sugar"]*scale, 1)
    }

def calculate_ingredient(name: str, weight_g: float) -> dict:
    weight_g = max(5.0, min(float(weight_g), 1000.0))
    canonical = find_canonical(name)
    nutrition = get_nutrition(canonical) if canonical else None
    
    if nutrition:
        scale = weight_g / 100.0
        return {
            "name": name, 
            "canonical_name": canonical,
            "weight_g": weight_g,
            "calories": round(nutrition["calories"] * scale, 1),
            "protein_g": round(nutrition["protein"] * scale, 1),
            "carbs_g": round(nutrition["carbs"] * scale, 1),
            "fat_g": round(nutrition["fat"] * scale, 1),
            "fiber_g": round(nutrition["fiber"] * scale, 1),
            "sugar_g": round(nutrition["sugar"] * scale, 1),
            "data_source": "database"
        }
    else:
        estimated = estimate_by_category(name, weight_g)
        return {
            "name": name, 
            "canonical_name": name,
            "weight_g": weight_g, 
            **estimated,
            "data_source": "estimated"
        }

def calculate_meal(ingredients: list) -> dict:
    total_cal = 0.0
    total_pro = 0.0
    total_car = 0.0
    total_fat = 0.0
    total_fib = 0.0
    total_sug = 0.0
    items = []
    
    for ing in ingredients:
        res = calculate_ingredient(ing.get("name", ""), ing.get("weight_g", 100))
        items.append(res)
        total_cal += res["calories"]
        total_pro += res["protein_g"]
        total_car += res["carbs_g"]
        total_fat += res["fat_g"]
        total_fib += res["fiber_g"]
        total_sug += res["sugar_g"]
        
    cal = total_cal if total_cal > 0 else 1
    
    return {
        "total_calories": round(total_cal, 1),
        "total_protein_g": round(total_pro, 1),
        "total_carbs_g": round(total_car, 1),
        "total_fat_g": round(total_fat, 1),
        "total_fiber_g": round(total_fib, 1),
        "total_sugar_g": round(total_sug, 1),
        "macro_ratio": {
            "protein_pct": round((total_pro * 4 / cal) * 100, 1),
            "carbs_pct": round((total_car * 4 / cal) * 100, 1),
            "fat_pct": round((total_fat * 9 / cal) * 100, 1)
        },
        "ingredients": items
    }
