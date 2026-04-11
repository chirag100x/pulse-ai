from dataclasses import dataclass
from datetime import date

@dataclass
class UserProfile:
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

@dataclass
class DailyTargets:
    calories: int
    protein_g: int
    carbs_g: int
    fat_g: int
    fiber_g: int
    water_l: float
    bmr: int
    tdee: int
    goal: str
    diet: str

def calculate_age(dob: str) -> int:
    birth = date.fromisoformat(dob)
    today = date.today()
    return today.year - birth.year - (
        (today.month, today.day) < (birth.month, birth.day)
    )

def calculate_targets(profile: UserProfile) -> DailyTargets:
    age = calculate_age(profile.dob)
    w = profile.weight_kg
    h = profile.height_cm

    if profile.gender == "male":
        bmr = (10 * w) + (6.25 * h) - (5 * age) + 5
    elif profile.gender == "female":
        bmr = (10 * w) + (6.25 * h) - (5 * age) - 161
    else:
        bmr = (10 * w) + (6.25 * h) - (5 * age) - 78

    activity = {3: 1.375, 4: 1.375, 5: 1.55, 6: 1.725}.get(
        profile.days_per_week, 1.55
    )
    tdee = bmr * activity

    goal_adj = {
        "muscle_gain": 1.10, "weight_loss": 0.80,
        "athlete": 1.15, "maintenance": 1.00, "fitness": 0.95
    }
    calories = round(tdee * goal_adj.get(profile.goal, 1.0))

    prot_mult = {
        "muscle_gain": 2.2, "weight_loss": 1.8,
        "athlete": 2.0, "maintenance": 1.4, "fitness": 1.6
    }

    if profile.diet == "keto":
        protein_g = round(calories * 0.25 / 4)
        fat_g = round(calories * 0.70 / 9)
        carbs_g = round(calories * 0.05 / 4)
    else:
        protein_g = round(w * prot_mult.get(profile.goal, 1.6))
        fat_g = round(calories * 0.25 / 9)
        carbs_g = round((calories - protein_g * 4 - fat_g * 9) / 4)

    carbs_g = max(carbs_g, 0)

    return DailyTargets(
        calories=calories,
        protein_g=protein_g,
        carbs_g=carbs_g,
        fat_g=fat_g,
        fiber_g=round(calories / 1000 * 14),
        water_l=round(w * 0.033, 1),
        bmr=round(bmr),
        tdee=round(tdee),
        goal=profile.goal,
        diet=profile.diet
    )
