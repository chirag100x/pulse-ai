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


def validate_workout_plan(raw: dict) -> tuple[bool, dict, list]:
    """Validate and sanitize an AI-generated workout plan."""
    errors = []
    if not isinstance(raw, dict):
        return False, {}, ["Root is not a dictionary"]

    # Ensure required top-level fields
    raw.setdefault("split_type", "Custom Split")
    raw.setdefault("safety_overview", "No specific injury accommodations needed.")

    workouts = raw.get("workouts", [])
    if not isinstance(workouts, list) or len(workouts) == 0:
        return False, {}, ["No workouts found in response"]

    clean_workouts = []
    for w in workouts:
        if not isinstance(w, dict):
            continue
        w.setdefault("day_name", "Training Day")
        w.setdefault("focus_area", "General")

        exercises = w.get("exercises", [])
        if not isinstance(exercises, list):
            exercises = []

        clean_exercises = []
        for ex in exercises:
            if not isinstance(ex, dict) or not ex.get("name"):
                continue
            # Sanitize sets
            try:
                ex["sets"] = int(ex.get("sets", 3))
            except (ValueError, TypeError):
                ex["sets"] = 3
            ex["sets"] = max(1, min(10, ex["sets"]))
            # Sanitize reps/rest
            ex.setdefault("reps", "8-12")
            ex.setdefault("rest_time", "60s")
            # injury_sub_notes can be null/None
            if "injury_sub_notes" not in ex:
                ex["injury_sub_notes"] = None
            clean_exercises.append(ex)

        w["exercises"] = clean_exercises
        if clean_exercises:
            clean_workouts.append(w)

    if not clean_workouts:
        errors.append("No valid workout days with exercises found")
        return False, {}, errors

    raw["workouts"] = clean_workouts
    return True, raw, errors


def validate_recalibration(raw: dict) -> tuple[bool, dict, list]:
    """Validate and sanitize an AI-generated recalibration response."""
    errors = []
    if not isinstance(raw, dict):
        return False, {}, ["Root is not a dictionary"]

    # Ensure required fields
    changes = raw.get("detected_changes", [])
    if not isinstance(changes, list):
        changes = []
    raw["detected_changes"] = [str(c) for c in changes]

    if not isinstance(raw.get("trigger_workout_rebuild"), bool):
        raw["trigger_workout_rebuild"] = False

    if not isinstance(raw.get("trigger_diet_rebuild"), bool):
        raw["trigger_diet_rebuild"] = False

    raw.setdefault("system_recalculation_notes", "No significant changes detected.")
    raw.setdefault("user_notification_message", "Your profile has been updated!")

    if not raw["detected_changes"]:
        errors.append("No changes detected by the AI")

    return True, raw, errors
