import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_ping():
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.get("/ping")
    assert response.status_code == 200
    assert response.json()["status"] == "alive"

@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert "checks" in response.json()

@pytest.mark.asyncio
async def test_onboard():
    sample = {
      "name": "Alex Johnson",
      "dob": "1998-05-14",
      "gender": "male",
      "height_cm": 178,
      "weight_kg": 75,
      "body_type": "mesomorph",
      "goal": "muscle_gain",
      "diet": "non_veg",
      "allergies": "",
      "workout_loc": "gym",
      "level": "intermediate",
      "days_per_week": 5,
      "session_min": 60,
      "injuries": ""
    }
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.post("/api/v1/onboard", json=sample)
    assert response.status_code == 200
    data = response.json()
    assert data["targets"]["calories"] > 0
    assert data["workout"]["duration_min"] == 60

@pytest.mark.asyncio
async def test_profile():
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.get("/api/v1/profile")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_log_text():
    sample = {"text": "2 eggs and 150g chicken", "meal_type": "breakfast", "time": "08:00"}
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.post("/api/v1/log-food/text", json=sample)
    assert response.status_code == 200
    data = response.json()
    assert data["macros"]["total_protein_g"] > 0

@pytest.mark.asyncio
async def test_daily_progress():
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.get("/api/v1/daily-progress")
    assert response.status_code == 200
    data = response.json()
    assert "progress" in data

@pytest.mark.asyncio
async def test_reset():
    async with AsyncClient(base_url="http://localhost:8000") as ac:
        response = await ac.delete("/api/v1/daily-log/reset")
    assert response.status_code == 200
    assert response.json()["cleared"] == True
