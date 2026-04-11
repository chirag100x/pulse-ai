from fastapi import APIRouter
from datetime import datetime, timezone

router = APIRouter()

@router.get("/ping")
async def ping():
    return {
        "status": "alive",
        "service": "PulseAI",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

@router.get("/health")
async def health():
    from app.config import settings
    checks = {}

    # Check 1: Config loaded
    checks["config"] = "ok" if settings.app_name else "missing"

    # Check 2: OpenAI key present
    checks["openai_key"] = (
        "set" if settings.openai_api_key and 
        settings.openai_api_key != "your_openai_key_here"
        else "NOT SET — add to .env"
    )

    # Check 3: Gemini key present  
    checks["gemini_key"] = (
        "set" if settings.gemini_api_key and
        settings.gemini_api_key != "your_gemini_key_here"
        else "NOT SET — add to .env"
    )

    # Check 4: Nutrition DB loads
    try:
        from app.services.macro_service import NUTRITION_DB
        count = len(NUTRITION_DB)
        checks["nutrition_db"] = f"ok — {count} foods loaded"
    except Exception as e:
        checks["nutrition_db"] = f"ERROR: {e}"

    # Check 5: OpenAI connection (only if key is set)
    if "NOT SET" not in checks["openai_key"]:
        try:
            from openai import AsyncOpenAI
            client = AsyncOpenAI(api_key=settings.openai_api_key)
            resp = await client.chat.completions.create(
                model="gpt-4o",
                max_tokens=10,
                messages=[{"role": "user", "content": "Reply: ok"}]
            )
            checks["openai_connection"] = "connected"
        except Exception as e:
            checks["openai_connection"] = f"ERROR: {str(e)[:60]}"
    else:
        checks["openai_connection"] = "skipped — key not set"

    # Check 6: Gemini connection (only if key is set)
    if "NOT SET" not in checks["gemini_key"]:
        try:
            import httpx
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-1.5-flash:generateContent"
                f"?key={settings.gemini_api_key}"
            )
            payload = {
                "contents": [{"parts": [{"text": "Reply: ok"}]}]
            }
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.post(url, json=payload)
            checks["gemini_connection"] = (
                "connected" if r.status_code == 200 
                else f"HTTP {r.status_code}"
            )
        except Exception as e:
            checks["gemini_connection"] = f"ERROR: {str(e)[:60]}"
    else:
        checks["gemini_connection"] = "skipped — key not set"

    all_ok = all(
        "ERROR" not in v and "NOT SET" not in v 
        for v in checks.values()
    )

    return {
        "status": "healthy" if all_ok else "degraded",
        "checks": checks,
        "all_ok": all_ok,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
