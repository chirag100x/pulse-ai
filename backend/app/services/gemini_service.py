import base64
import json
import asyncio
import httpx
from app.config import settings

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-2.0-flash:generateContent"
)

MAX_RETRIES = 3
RETRY_BASE_DELAY = 2  # seconds

def encode_image(image_bytes: bytes) -> str:
    return base64.b64encode(image_bytes).decode("utf-8")

async def call_gemini(
    prompt: str,
    image_bytes: bytes = None,
    media_type: str = "image/jpeg",
    force_json: bool = True,
    system_instruction: str = None,
    timeout: float = 60.0
) -> dict:
    """
    Single function for all Gemini calls.
    Handles text-only, image+text, and system instruction requests.
    Includes retry logic with exponential backoff for rate limits.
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
    
    # Add system instruction if provided
    if system_instruction:
        payload["system_instruction"] = {
            "parts": [{"text": system_instruction}]
        }
    
    if force_json:
        payload["generationConfig"] = {
            "response_mime_type": "application/json"
        }
    
    url = f"{GEMINI_URL}?key={settings.gemini_api_key}"
    
    last_error = None
    for attempt in range(MAX_RETRIES):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(url, json=payload)
                
                # Handle rate limiting with retry
                if response.status_code == 429:
                    delay = RETRY_BASE_DELAY * (2 ** attempt)
                    last_error = RuntimeError(f"Rate limited (HTTP 429) on attempt {attempt + 1}")
                    print(f"[Gemini] Rate limited (429). Retrying in {delay}s... (attempt {attempt + 1}/{MAX_RETRIES})")
                    await asyncio.sleep(delay)
                    continue
                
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
        
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429 and attempt < MAX_RETRIES - 1:
                delay = RETRY_BASE_DELAY * (2 ** attempt)
                print(f"[Gemini] Rate limited. Retrying in {delay}s...")
                await asyncio.sleep(delay)
                continue
            last_error = e
            raise
        except Exception as e:
            last_error = e
            if attempt < MAX_RETRIES - 1:
                delay = RETRY_BASE_DELAY * (2 ** attempt)
                print(f"[Gemini] Error: {e}. Retrying in {delay}s...")
                await asyncio.sleep(delay)
                continue
            raise
    
    raise RuntimeError(f"Gemini call failed after {MAX_RETRIES} retries: {last_error}")


async def generate_ai_workout(
    days_per_week: int,
    location: str,
    fitness_level: str,
    injuries: str = ""
) -> dict:
    """
    Generate a personalized weekly workout plan using Gemini AI.
    Uses the PulseAI system prompt with full injury guardrails.
    """
    from app.core.prompts import WORKOUT_SYSTEM_PROMPT, workout_plan_prompt
    
    user_prompt = workout_plan_prompt(
        days_per_week=days_per_week,
        location=location,
        fitness_level=fitness_level,
        injuries=injuries
    )
    
    return await call_gemini(
        prompt=user_prompt,
        system_instruction=WORKOUT_SYSTEM_PROMPT,
        force_json=True,
        timeout=90.0  # Workout generation can take longer
    )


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


async def recalibrate_profile(old_profile: dict, new_profile: dict) -> dict:
    """
    Compare old vs new profile states using Gemini AI.
    Returns structured recalibration directives indicating which
    plans need rebuilding and a user-facing notification message.
    """
    from app.core.prompts import RECALIBRATION_SYSTEM_PROMPT, recalibration_prompt

    user_prompt = recalibration_prompt(
        old_profile=old_profile,
        new_profile=new_profile
    )

    return await call_gemini(
        prompt=user_prompt,
        system_instruction=RECALIBRATION_SYSTEM_PROMPT,
        force_json=True,
        timeout=60.0
    )

