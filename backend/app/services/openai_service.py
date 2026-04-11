"""
OpenAI-compatible service — migrated to Gemini backend.
All functions that previously used GPT-4o now use Gemini 2.0 Flash
via the shared call_gemini() function.
"""
import json
from app.services.gemini_service import call_gemini


async def parse_food_text(description: str) -> list:
    """
    Parse free text food description into ingredient list.
    Returns: [{"name": "chicken breast", "weight_g": 150}]
    """
    prompt = f"""Parse this meal description into a structured list.
Description: "{description}"

Return ONLY this JSON:
{{
  "ingredients": [
    {{"name": "ingredient name lowercase", "weight_g": 150}}
  ]
}}

Rules:
- Estimate weights in grams if not specified
- Common defaults: 1 egg=60g, 1 cup rice=185g, 1 tbsp oil=14g,
  1 slice bread=30g, 1 medium potato=150g, 1 cup milk=240ml
- If user says "some" or "a bit" → estimate 30g
- Return ONLY the JSON object"""

    result = await call_gemini(prompt, force_json=True)
    return result.get("ingredients", [])


async def generate_recipe(
    fridge_ingredients: list,
    macro_gaps: dict,
    diet: str,
    goal: str
) -> dict:
    """
    Generate a recipe using available fridge ingredients.
    Returns recipe dict with name, macros, steps.
    """
    ingredient_list = ", ".join(fridge_ingredients) if fridge_ingredients else "common pantry items"

    diet_rules = {
        "veg": "NO meat, NO fish, NO eggs. Vegetarian only.",
        "vegan": "NO animal products at all. No meat, fish, eggs, dairy, honey.",
        "keto": "Very LOW carbs (under 20g total). High fat, moderate protein.",
        "pescatarian": "NO meat. Fish and seafood are OK.",
        "lactose_free": "NO dairy products. No milk, cheese, yogurt.",
        "non_veg": "Any ingredients are allowed."
    }
    diet_instruction = diet_rules.get(diet, "Any ingredients are allowed.")

    protein_needed = macro_gaps.get("protein_g", 0)
    carbs_needed = macro_gaps.get("carbs_g", 0)
    cal_needed = macro_gaps.get("calories", 0)

    prompt = f"""Create ONE recipe using these available ingredients: {ingredient_list}

User still needs today:
- Protein: {protein_needed}g
- Carbs: {carbs_needed}g  
- Calories: {cal_needed} kcal

Diet restriction: {diet_instruction}
User goal: {goal}

Return ONLY this JSON:
{{
  "recipe_name": "name of the dish",
  "description": "one sentence why this is good for their remaining needs",
  "prep_time_min": 10,
  "cook_time_min": 15,
  "estimated_macros": {{
    "calories": 350,
    "protein_g": 28,
    "carbs_g": 20,
    "fat_g": 12
  }},
  "ingredients_used": [
    {{"item": "ingredient name", "amount": "2 pieces or 150g or 2 tbsp"}}
  ],
  "steps": [
    "Step 1: description",
    "Step 2: description",
    "Step 3: description",
    "Step 4: description"
  ],
  "why_this_works": "one sentence about how this fills their macro gap"
}}"""

    return await call_gemini(prompt, force_json=True)


async def generate_cut_suggestions(exceeded_macros: dict, goal: str) -> list:
    """
    Generate suggestions for what to reduce when over targets.
    """
    exceeded_list = []
    for macro, data in exceeded_macros.items():
        if data.get("over_by", 0) > 0:
            exceeded_list.append(
                f"{macro}: {data['eaten']} consumed vs {data['target']} target "
                f"({data['over_by']} over)"
            )

    if not exceeded_list:
        return []

    prompt = f"""The user has exceeded their daily targets:
{chr(10).join(exceeded_list)}
Goal: {goal}

Suggest 3 specific foods to reduce or avoid for the rest of the day.

Return ONLY this JSON:
{{
  "suggestions": [
    {{
      "food": "specific food name",
      "action": "skip or reduce or swap",
      "estimated_saving": "approximately X kcal or Xg protein",
      "swap_with": "healthier alternative, or null if just skip",
      "macro_targeted": "calories or carbs or fat or protein"
    }}
  ]
}}"""

    result = await call_gemini(prompt, force_json=True)
    return result.get("suggestions", [])
