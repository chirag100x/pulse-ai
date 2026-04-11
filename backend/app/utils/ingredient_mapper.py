import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "../data/nutrition_db.json")

def load_db():
    try:
        with open(DB_PATH, "r") as f:
            return json.load(f)
    except Exception:
        return {}

NUTRITION_DB = load_db()

def normalize_name(raw: str) -> str:
    import re
    cleaned = re.sub(r'\(.*?\)', '', raw).strip().lower()
    cleaned = re.sub(r'[^a-z ]', '', cleaned)
    return cleaned

def find_canonical(name: str):
    import difflib
    norm = normalize_name(name)
    alias_index = {}
    for canonical, data in NUTRITION_DB.items():
        alias_index[canonical] = canonical
        for alias in data.get("aliases", []):
            alias_index[alias.lower()] = canonical
            
    if norm in alias_index:
        return alias_index[norm]
        
    matches = difflib.get_close_matches(norm, alias_index.keys(), n=1, cutoff=0.75)
    if matches:
        return alias_index[matches[0]]
        
    for alias in alias_index.keys():
        if alias in norm or norm in alias:
            return alias_index[alias]
    return None
