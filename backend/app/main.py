from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="PulseAI Backend",
    description="AI-powered Fitness & Nutrition Agent",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import routes AFTER app is created to avoid circular imports
from app.routes import health, fridge, food_log, food, user, workout, recalibration, gamification

app.include_router(health.router, tags=["System"])
app.include_router(user.router, prefix="/api/v1", tags=["User"])
app.include_router(food.router, prefix="/api/v1", tags=["Food"])
app.include_router(food_log.router, prefix="/api/v1", tags=["Log"])
app.include_router(fridge.router, prefix="/api/v1", tags=["Fridge"])
app.include_router(workout.router, prefix="/api/v1", tags=["Workout"])
app.include_router(recalibration.router, prefix="/api/v1", tags=["Re-calibration"])
app.include_router(gamification.router, prefix="/api/v1", tags=["Gamification"])

@app.on_event("startup")
async def startup():
    import sys
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    print("\n==================================")
    print("     PulseAI Backend v1.0         ")
    print("  http://localhost:8000/docs      ")
    print("  http://localhost:8000/health    ")
    print("==================================\n")
