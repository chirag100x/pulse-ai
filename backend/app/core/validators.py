def validate_fridge_scan(raw: dict) -> tuple[bool, dict, list]:
    errors = []
    if not isinstance(raw, dict): return False, {}, ["Root is not a dictionary"]
    ing = raw.get("ingredients", [])
    if not isinstance(ing, list): return False, {}, ["Ingredients is not a list"]
    
    clean_ing = []
    for i in ing:
        if isinstance(i, dict) and i.get("name"):
            clean_ing.append(i)
    raw["ingredients"] = clean_ing
    return True, raw, errors

def validate_plate_scan(raw: dict) -> tuple[bool, dict, list]:
    errors = []
    if not isinstance(raw, dict): return False, {}, ["Root not dist"]
    
    if not raw.get("meal_name"): raw["meal_name"] = "Analyzed Meal"
    ing = raw.get("ingredients", [])
    if not isinstance(ing, list): ing = []
    
    clean = []
    for i in ing:
        if isinstance(i, dict) and i.get("name"):
            w = float(i.get("weight_g", 150))
            i["weight_g"] = max(5.0, min(1000.0, w))
            clean.append(i)
            
    if not clean:
        errors.append("No valid ingredients found")
        
    raw["ingredients"] = clean
    return len(clean) > 0, raw, errors

def validate_recipe(raw: dict) -> tuple[bool, dict, list]:
    errors = []
    if not isinstance(raw, dict):
        return False, {}, ["Not a dictionary"]
    
    raw.setdefault("recipe_name", "Healthy Recipe")
    raw.setdefault("description", "A perfectly balanced meal.")
    steps = raw.get("steps", [])
    if not steps: raw["steps"] = ["Prepare ingredients nicely", "Cook and serve."]
    
    mac = raw.get("macros", {})
    for k in ["calories", "protein_g", "carbs_g", "fat_g"]:
        v = mac.get(k, 0)
        try: v = max(0, float(v))
        except: v = 0
        mac[k] = v
    raw["macros"] = mac
        
    return True, raw, errors

def validate_ingredient_list(raw: list) -> list[dict]:
    clean = []
    for r in raw:
        if isinstance(r, dict) and r.get("name"):
            try: w = float(r.get("weight_g", 100))
            except: w = 100
            clean.append({"name": r["name"], "weight_g": max(5.0, min(1000.0, w))})
    return clean
