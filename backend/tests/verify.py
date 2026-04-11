import asyncio, httpx, json, sys, io
from PIL import Image, ImageDraw

BASE = "http://localhost:8000"
GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
RESET = "\033[0m"
BOLD = "\033[1m"

passed = failed = warned = 0

async def test(name, coro):
    global passed, failed, warned
    try:
        status, detail = await coro
        if status == "PASS":
            print(f"  {GREEN}✅ {name}{RESET}  {detail}")
            passed += 1
        elif status == "WARN":
            print(f"  {YELLOW}⚠️  {name}{RESET}  {detail}")
            warned += 1
        else:
            print(f"  {RED}❌ {name}{RESET}  {detail}")
            failed += 1
    except Exception as e:
        print(f"  {RED}❌ {name}{RESET}  EXCEPTION: {e}")
        failed += 1

def make_image() -> bytes:
    img = Image.new("RGB", (300, 200), color=(240, 200, 150))
    d = ImageDraw.Draw(img)
    d.rectangle([30, 30, 150, 150], fill=(180, 100, 50))
    d.ellipse([160, 40, 270, 160], fill=(80, 160, 80))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()

async def run():
    print(f"\n{BOLD}PulseAI System Verification{RESET}")
    print("=" * 50)

    async with httpx.AsyncClient(base_url=BASE, timeout=60) as c:

        # 1. Ping
        async def t1():
            r = await c.get("/ping")
            d = r.json()
            return ("PASS", f"status={d['status']}") if d.get("status") == "alive" else ("FAIL", str(d))
        await test("GET /ping", t1())

        # 2. Health
        async def t2():
            r = await c.get("/health")
            d = r.json()
            return ("PASS", f"status={d['status']}, checks={len(d.get('checks',{}))}") if r.status_code == 200 else ("FAIL", r.text[:100])
        await test("GET /health", t2())

        # 3. Docs
        async def t3():
            r = await c.get("/docs")
            return ("PASS", "Swagger UI accessible") if r.status_code == 200 else ("FAIL", f"HTTP {r.status_code}")
        await test("GET /docs", t3())

        # 4. Onboard
        async def t4():
            payload = {
                "name": "Alex", "dob": "1998-05-14", "gender": "male",
                "height_cm": 178, "weight_kg": 75, "goal": "muscle_gain",
                "diet": "non_veg", "workout_loc": "gym",
                "level": "intermediate", "days_per_week": 5, "session_min": 60
            }
            r = await c.post("/api/v1/onboard", json=payload)
            if r.status_code == 200:
                d = r.json()
                cal = d["targets"]["calories"]
                return ("PASS", f"calories={cal}, workout={d['workout']['today']['name']}")
            return ("FAIL", f"HTTP {r.status_code}: {r.text[:100]}")
        await test("POST /api/v1/onboard", t4())

        # 5. Profile
        async def t5():
            r = await c.get("/api/v1/profile")
            return ("PASS", "profile retrieved") if r.status_code == 200 else ("FAIL", f"HTTP {r.status_code}")
        await test("GET /api/v1/profile", t5())

        # 6. Log food text
        async def t6():
            r = await c.post("/api/v1/log-food/text", json={"text": "2 boiled eggs and 150g chicken breast", "meal_type": "lunch"})
            if r.status_code == 200:
                d = r.json()
                return ("PASS", f"calories={d['macros']['total_calories']}, protein={d['macros']['total_protein_g']}g")
            return ("FAIL", f"HTTP {r.status_code}: {r.text[:100]}")
        await test("POST /api/v1/log-food/text", t6())

        # 7. Daily progress
        async def t7():
            r = await c.get("/api/v1/daily-progress")
            if r.status_code == 200:
                d = r.json()
                return ("PASS", f"meal_count={d['meal_count']}, calories={d['totals']['calories']}")
            return ("FAIL", f"HTTP {r.status_code}")
        await test("GET /api/v1/daily-progress", t7())

        # 8. Scan fridge (main feature!)
        async def t8():
            img = make_image()
            r = await c.post("/api/v1/scan-fridge", files={"file": ("fridge.jpg", img, "image/jpeg")})
            if r.status_code == 200:
                d = r.json()
                count = d.get("ingredient_count", 0)
                name = d.get("recipe", {}).get("recipe_name", "no recipe")
                return ("PASS", f"found {count} items, recipe='{name}'")
            elif r.status_code == 422:
                return ("WARN", "Synthetic image not recognized as fridge — try with real photo")
            return ("FAIL", f"HTTP {r.status_code}: {r.text[:150]}")
        await test("POST /api/v1/scan-fridge ⭐ MAIN FEATURE", t8())

        # 9. Analyze food
        async def t9():
            img = make_image()
            r = await c.post("/api/v1/analyze-food", files={"file": ("food.jpg", img, "image/jpeg")}, params={"goal": "muscle_gain"})
            if r.status_code in (200, 422):
                return ("PASS" if r.status_code == 200 else "WARN", f"HTTP {r.status_code}")
            return ("FAIL", f"HTTP {r.status_code}: {r.text[:100]}")
        await test("POST /api/v1/analyze-food", t9())

        # 10. Reset log
        async def t10():
            r = await c.delete("/api/v1/daily-log/reset")
            return ("PASS", "log cleared") if r.status_code == 200 else ("FAIL", f"HTTP {r.status_code}")
        await test("DELETE /api/v1/daily-log/reset", t10())

        # 11. Bad file type
        async def t11():
            r = await c.post("/api/v1/scan-fridge", files={"file": ("test.txt", b"not image", "text/plain")})
            return ("PASS", "415 correctly returned") if r.status_code == 415 else ("FAIL", f"got {r.status_code}")
        await test("POST /api/v1/scan-fridge (bad file type)", t11())

    print(f"\n{'='*50}")
    print(f"  {GREEN}Passed: {passed}{RESET}  {RED}Failed: {failed}{RESET}  {YELLOW}Warned: {warned}{RESET}")
    if failed == 0:
        print(f"\n  {GREEN}{BOLD}🎉 All systems operational!{RESET}")
        print(f"  Open: http://localhost:8000/docs")
    else:
        print(f"\n  {RED}Fix the failed tests above then re-run.{RESET}")
    print()

if __name__ == "__main__":
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        print("\nCancelled.")
