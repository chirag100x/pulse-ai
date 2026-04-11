import json

def get_base_db():
    return {
        "chicken breast": {"calories": 165, "protein": 31.0, "carbs": 0.0, "fat": 3.6, "fiber": 0.0, "sugar": 0.0, "aliases": ["grilled chicken", "chicken", "boneless chicken", "chicken fillet", "cooked chicken", "boiled chicken"]},
        "white rice": {"calories": 130, "protein": 2.7, "carbs": 28.0, "fat": 0.3, "fiber": 0.4, "sugar": 0.1, "aliases": ["rice", "steamed rice", "boiled rice"]},
        "brown rice": {"calories": 111, "protein": 2.6, "carbs": 23.0, "fat": 0.9, "fiber": 1.8, "sugar": 0.4, "aliases": ["whole grain rice"]},
        "egg": {"calories": 155, "protein": 13.0, "carbs": 1.1, "fat": 11.0, "fiber": 0.0, "sugar": 1.1, "aliases": ["fried egg", "boiled egg", "eggs", "whole eggs"]},
        "broccoli": {"calories": 34, "protein": 2.8, "carbs": 6.6, "fat": 0.4, "fiber": 2.6, "sugar": 1.7, "aliases": ["steamed broccoli", "raw broccoli"]},
        "salmon": {"calories": 208, "protein": 20.0, "carbs": 0.0, "fat": 13.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["cooked salmon", "raw salmon"]},
        "sweet potato": {"calories": 86, "protein": 1.6, "carbs": 20.1, "fat": 0.1, "fiber": 3.0, "sugar": 4.2, "aliases": ["yam", "roasted sweet potato"]},
        "banana": {"calories": 89, "protein": 1.1, "carbs": 22.8, "fat": 0.3, "fiber": 2.6, "sugar": 12.2, "aliases": ["ripe banana", "raw banana"]},
        "oats": {"calories": 389, "protein": 16.9, "carbs": 66.3, "fat": 6.9, "fiber": 10.6, "sugar": 0.0, "aliases": ["oatmeal", "rolled oats"]},
        "milk": {"calories": 42, "protein": 3.4, "carbs": 5.0, "fat": 1.0, "fiber": 0.0, "sugar": 5.0, "aliases": ["cow milk", "skim milk"]},
        "paneer": {"calories": 265, "protein": 18.0, "carbs": 1.2, "fat": 20.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["indian cheese", "cottage cheese ind", "raw paneer"]},
        "dal": {"calories": 116, "protein": 9.0, "carbs": 20.0, "fat": 0.4, "fiber": 8.0, "sugar": 0.0, "aliases": ["lentil soup", "lentils indian", "yellow dal"]},
        "roti": {"calories": 297, "protein": 9.0, "carbs": 60.0, "fat": 2.0, "fiber": 6.8, "sugar": 0.0, "aliases": ["chapati", "indian flatbread", "wheat roti"]},
        "olive oil": {"calories": 884, "protein": 0.0, "carbs": 0.0, "fat": 100.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["extra virgin olive oil"]},
        "spinach": {"calories": 23, "protein": 2.9, "carbs": 3.6, "fat": 0.4, "fiber": 2.2, "sugar": 0.4, "aliases": ["baby spinach", "raw spinach"]},
        "almonds": {"calories": 579, "protein": 21.0, "carbs": 22.0, "fat": 50.0, "fiber": 12.0, "sugar": 4.4, "aliases": ["raw almonds", "roasted almonds"]},
        "greek yogurt": {"calories": 59, "protein": 10.0, "carbs": 3.6, "fat": 0.4, "fiber": 0.0, "sugar": 3.2, "aliases": ["yogurt"]},
        "pasta": {"calories": 131, "protein": 5.0, "carbs": 25.0, "fat": 1.1, "fiber": 1.2, "sugar": 0.0, "aliases": ["spaghetti", "macaroni", "cooked pasta"]},
        "tomato": {"calories": 18, "protein": 0.9, "carbs": 3.9, "fat": 0.2, "fiber": 1.2, "sugar": 2.6, "aliases": ["tomatoes", "raw tomato"]},
        "apple": {"calories": 52, "protein": 0.3, "carbs": 14.0, "fat": 0.2, "fiber": 2.4, "sugar": 10.0, "aliases": ["red apple", "green apple"]},
        "beef": {"calories": 250, "protein": 26.0, "carbs": 0.0, "fat": 15.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["steak", "ground beef"]},
        "tuna": {"calories": 132, "protein": 28.0, "carbs": 0.0, "fat": 1.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["canned tuna", "fresh tuna"]},
        "tofu": {"calories": 76, "protein": 8.0, "carbs": 1.9, "fat": 4.8, "fiber": 0.3, "sugar": 0.0, "aliases": ["firm tofu", "soy curd"]},
        "lentils": {"calories": 116, "protein": 9.0, "carbs": 20.0, "fat": 0.4, "fiber": 8.0, "sugar": 0.0, "aliases": ["boiled lentils", "green lentils"]},
        "chickpeas": {"calories": 164, "protein": 8.9, "carbs": 27.4, "fat": 2.6, "fiber": 7.6, "sugar": 4.8, "aliases": ["garbanzo beans"]},
        "quinoa": {"calories": 120, "protein": 4.4, "carbs": 21.0, "fat": 1.9, "fiber": 2.8, "sugar": 0.9, "aliases": ["cooked quinoa"]},
        "avocado": {"calories": 160, "protein": 2.0, "carbs": 8.5, "fat": 14.7, "fiber": 6.7, "sugar": 0.7, "aliases": ["hass avocado"]},
        "peanut butter": {"calories": 588, "protein": 25.0, "carbs": 20.0, "fat": 50.0, "fiber": 6.0, "sugar": 9.0, "aliases": ["pb"]},
        "whey protein": {"calories": 350, "protein": 80.0, "carbs": 5.0, "fat": 3.0, "fiber": 0.0, "sugar": 0.0, "aliases": ["protein powder", "whey"]},
        "cottage cheese": {"calories": 98, "protein": 11.0, "carbs": 3.4, "fat": 4.3, "fiber": 0.0, "sugar": 2.7, "aliases": ["low fat cottage cheese"]},
        "kidney beans": {"calories": 127, "protein": 8.7, "carbs": 22.8, "fat": 0.5, "fiber": 6.4, "sugar": 0.3, "aliases": ["red beans"]},
        "cheddar cheese": {"calories": 402, "protein": 25.0, "carbs": 1.3, "fat": 33.0, "fiber": 0.0, "sugar": 0.5, "aliases": ["cheese"]},
        "whole wheat bread": {"calories": 247, "protein": 13.0, "carbs": 41.0, "fat": 3.4, "fiber": 6.0, "sugar": 6.0, "aliases": ["brown bread", "bread"]},
        "butter": {"calories": 717, "protein": 0.9, "carbs": 0.1, "fat": 81.0, "fiber": 0.0, "sugar": 0.1, "aliases": ["margarine", "salted butter"]},
        "orange": {"calories": 47, "protein": 0.9, "carbs": 12.0, "fat": 0.1, "fiber": 2.4, "sugar": 9.0, "aliases": ["sweet orange"]},
        "mango": {"calories": 60, "protein": 0.8, "carbs": 15.0, "fat": 0.4, "fiber": 1.6, "sugar": 14.0, "aliases": ["raw mango"]},
        "potato": {"calories": 77, "protein": 2.0, "carbs": 17.0, "fat": 0.1, "fiber": 2.2, "sugar": 0.8, "aliases": ["boiled potato", "potatoes"]},
        "cauliflower": {"calories": 25, "protein": 1.9, "carbs": 5.0, "fat": 0.3, "fiber": 2.0, "sugar": 1.9, "aliases": ["raw cauliflower"]},
        "mushroom": {"calories": 22, "protein": 3.1, "carbs": 3.3, "fat": 0.3, "fiber": 1.0, "sugar": 2.0, "aliases": ["mushrooms", "button mushroom"]},
        "carrot": {"calories": 41, "protein": 0.9, "carbs": 10.0, "fat": 0.2, "fiber": 2.8, "sugar": 4.7, "aliases": ["carrots", "raw carrot"]},
        "onion": {"calories": 40, "protein": 1.1, "carbs": 9.3, "fat": 0.1, "fiber": 1.7, "sugar": 4.2, "aliases": ["raw onion", "red onion"]},
        "garlic": {"calories": 149, "protein": 6.4, "carbs": 33.0, "fat": 0.5, "fiber": 2.1, "sugar": 1.0, "aliases": ["garlic cloves"]}
    }

if __name__ == "__main__":
    with open("backend/app/data/nutrition_db.json", "w") as f:
        json.dump(get_base_db(), f, indent=2)
