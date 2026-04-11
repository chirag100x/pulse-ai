def fridge_scan_prompt() -> str:
    return """You are a kitchen inventory scanner. List every food item you can see in this fridge/pantry. For each item estimate the quantity available. Return ONLY this JSON: { "ingredients": [ { "name": "ingredient name lowercase", "quantity": "approx amount", "unit": "pieces/grams/ml/cups", "confidence": "high/medium/low" } ], "cannot_identify": false, "scan_quality": "good/poor" }"""

def plate_scan_prompt() -> str:
    return """Analyze this food/meal image. List every ingredient you see. Estimate realistic serving weights in grams. Return ONLY this JSON: { "meal_name": "descriptive name", "ingredients": [ { "name": "ingredient lowercase", "weight_g": 150, "preparation": "grilled/raw/boiled/etc", "confidence": "high/medium/low" } ], "cannot_identify": false }"""

def recipe_generation_prompt(ingredients: list[str], macro_gaps: dict, diet: str, goal: str) -> str:
    return f"""You are a nutritionist chef. Available ingredients: {ingredients}
User needs to fill these macro gaps: {macro_gaps}
Diet preference: {diet} (respect this strictly — veg: no meat/fish, vegan: no animal products, keto: very low carbs, non_veg: anything is fine)
User goal: {goal}
Create ONE recipe using ONLY the available ingredients. Return ONLY this JSON:
{{
  "recipe_name": "name",
  "description": "one line why this fills the gap",
  "prep_time_min": 10,
  "cook_time_min": 15,
  "macros": {{ "calories": 340, "protein_g": 31, "carbs_g": 18, "fat_g": 14 }},
  "ingredients_used": [ {{ "item": "name", "amount": "2 pieces / 150g / 2 tbsp" }} ],
  "steps": ["Step 1...", "Step 2...", "Step 3...", "Step 4..."],
  "why_this_works": "one sentence about macro coverage"
}}"""

def cut_suggestions_prompt(exceeded: dict, goal: str) -> str:
    return f"""The user has exceeded their daily targets: {exceeded}
Their goal is: {goal}
Suggest 3 specific, practical foods to reduce or cut. Return ONLY this JSON array:
[{{ "food": "specific food name", "action": "skip/reduce/swap", "saving": "~150 kcal / ~20g carbs", "swap_with": "healthier alternative or null", "macro_targeted": "calories/carbs/fat/protein" }}]"""

def text_food_parse_prompt(description: str) -> str:
    return f"""Parse this meal description into a structured ingredient list.
Description: '{description}'
Return ONLY this JSON: {{ "ingredients": [{{ "name": "ingredient name lowercase", "weight_g": 150 }}] }}
Estimate weights realistically if not specified. Common defaults: 1 egg=60g, 1 cup rice=185g, 1 tbsp oil=14g"""
