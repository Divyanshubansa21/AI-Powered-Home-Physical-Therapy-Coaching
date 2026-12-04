from contextlib import asynccontextmanager

from database.database import Base, engine
from backend.app.api.workout import router as workout_router
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.sessions import router as sessions_router
from backend.app.api.exercises import router as exercises_router
from backend.app.api.analysis import router as analysis_router


# ---------------------------------------
# FASTAPI APPLICATION
# ---------------------------------------

@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(
    lifespan=lifespan,
    title="AI Physio Coach API",
    description="Backend API for AI-powered home physical therapy coaching",
    version="0.1.0",
)


# ---------------------------------------
# CORS CONFIGURATION
# ---------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://ai-powered-home-therapy.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------
# LIVE METRICS MODEL
# ---------------------------------------

class LiveMetrics(BaseModel):
    exercise: str = "UNKNOWN"
    reps: int = 0
    knee_angle: float = 0.0
    elbow_angle: float = 0.0
    score: int = 0
    state: str = "UNKNOWN"
    feedback: str = "Waiting for movement"


# Initial live metrics
latest_metrics = LiveMetrics()


# ---------------------------------------
# LIVE METRICS API
# ---------------------------------------

@app.post("/live-metrics")
def update_live_metrics(metrics: LiveMetrics):

    global latest_metrics

    latest_metrics = metrics

    return {
        "status": "ok",
        "message": "Live metrics updated successfully",
    }


@app.get("/live-metrics")
def get_live_metrics():

    return latest_metrics


# ---------------------------------------
# INCLUDE API ROUTERS
# ---------------------------------------

app.include_router(workout_router)
app.include_router(exercises_router)
app.include_router(analysis_router)
app.include_router(sessions_router)


# ---------------------------------------
# HEALTH CHECK API
# ---------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "service": "ai-physio-coach",
        "version": "0.1.0",
    }


# ---------------------------------------
# ROOT API
# ---------------------------------------

@app.get("/")
def root():

    return {
        "message": "Welcome to AI Physio Coach API",
        "status": "running",
        "docs": "/docs",
    }
