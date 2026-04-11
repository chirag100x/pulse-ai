import base64
import json
import httpx
from app.config import settings

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-1.5-flash:generateContent"
)

def encode_image(image_bytes: bytes) -> str:
    return base64.b64encode(image_bytes).decode("utf-8")

async def call_gemini(
    prompt: str,
    image_bytes: bytes = None,
    media_type: str = "image/jpeg",
    force_json: bool = True
) -> dict:
    """
    Single function for all Gemini calls.
    Handles both text-only and image+text requests.
    """
    parts = []
    
    if image_bytes:
        parts.append({
            "inline_data": {
                "mime_type": media_type,
                "data": encode_image(image_bytes)
            }
        })
    
    parts.append({"text": prompt})
    
    payload = {
        "contents": [{"parts": parts}]
    }
    
    if force_json:
        payload["generationConfig"] = {
            "response_mime_type": "application/json"
        }
    
    url = f"{GEMINI_URL}?key={settings.gemini_api_key}"
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
    
    data = response.json()
    
    try:
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        # Strip markdown code blocks if present
        raw_text = raw_text.strip()
        if raw_text.startswith("```"):
            raw_text = raw_text.split("\n", 1)[1]
            raw_text = raw_text.rsplit("```", 1)[0]
        return json.loads(raw_text)
    except (KeyError, json.JSONDecodeError) as e:
        raise RuntimeError(f"Failed to parse Gemini response: {e}")

async def scan_fridge(image_bytes: bytes, media_type: str) -> dict:
    """
    Scan a fridge photo and return list of identified ingredients.
    Uses Gemini Vision.
    """
    prompt = """
You are a kitchen inventory scanner.
Look carefully at this fridge or pantry image.
List every food item you can identify.

Return ONLY this exact JSON structure, nothing else:
{
  "ingredients": [
    {
      "name": "ingredient name in lowercase",
      "quantity": "estimated amount visible",
      "unit": "pieces or grams or ml or cups",
      "confidence": "high or medium or low"
    }
  ],
  "cannot_identify": false,
  "scan_quality": "good or poor"
}

Rules:
- Name must be a simple food item in lowercase English
- Include everything visible: vegetables, fruits, dairy, meat, 
  condiments, leftovers, drinks, eggs, cheese etc
- If image is too blurry or not a fridge: set cannot_identify true
- Return ONLY the JSON, no other text
"""
    return await call_gemini(prompt, image_bytes, media_type)

async def scan_plate(image_bytes: bytes, media_type: str) -> dict:
    """
    Scan a food plate photo and return ingredients with weights.
    Uses Gemini Vision.
    """
    prompt = """
You are an expert nutritionist analyzing a meal photograph.
Identify every ingredient in this food image.

Return ONLY this exact JSON structure:
{
  "meal_name": "descriptive name of the overall dish",
  "ingredients": [
    {
      "name": "ingredient name in lowercase",
      "weight_g": 150,
      "preparation": "grilled or raw or boiled or fried or steamed",
      "confidence": "high or medium or low"
    }
  ],
  "cannot_identify": false
}

Rules:
- weight_g must be a realistic number between 10 and 500
- Typical portions: rice 150-250g, protein 100-200g, 
  vegetables 50-150g, sauce 20-50g, oil 5-15g
- Be specific: not "vegetables" but "broccoli florets"
- Return ONLY the JSON, no other text
"""
    return await call_gemini(prompt, image_bytes, media_type)
