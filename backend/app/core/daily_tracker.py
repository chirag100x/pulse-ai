from app.models.schemas import MealMacros, DailyTargets

def analyze_progress(consumed: MealMacros, targets: DailyTargets) -> dict:
    progress = {}
    
    t_macros = {
        "calories": targets.calories,
        "protein_g": targets.protein_g,
        "carbs_g": targets.carbs_g,
        "fat_g": targets.fat_g
    }
    
    c_macros = {
        "calories": consumed.total_calories,
        "protein_g": consumed.total_protein_g,
        "carbs_g": consumed.total_carbs_g,
        "fat_g": consumed.total_fat_g
    }
    
    over_macros = []
    under_macros = []
    
    for key, c_val in c_macros.items():
        t_val = t_macros[key]
        t_val = t_val if t_val > 0 else 1
        pct = (c_val / t_val) * 100
        
        status = "under"
        if c_val > t_val * 1.05:
            status = "over"
            over_macros.append(key)
        elif c_val >= t_val * 0.85:
            status = "on_track"
        else:
            under_macros.append(key)
            
        rem = t_val - c_val
        if rem < 0: rem = 0
            
        progress[key] = {
            "macro": key,
            "eaten": round(c_val, 1),
            "target": float(t_val),
            "remaining": round(rem, 1),
            "percent": round(pct, 1),
            "status": status
        }
    
    needs_fridge_scan = len(under_macros) >= 2
    
    if len(over_macros) > 0:
        overall_status = "over"
        sm = "You've exceeded some targets. Check suggestions."
    elif len(under_macros) == 0:
        overall_status = "on_track"
        sm = "You're perfectly on track today!"
    else:
        overall_status = "under"
        sm = "You have macros remaining to hit your goals."
        
    return {
        "progress": progress,
        "over_macros": over_macros,
        "under_macros": under_macros,
        "needs_fridge_scan": needs_fridge_scan,
        "overall_status": overall_status,
        "calories_remaining": progress["calories"]["remaining"],
        "protein_remaining": progress["protein_g"]["remaining"],
        "summary_message": sm
    }
