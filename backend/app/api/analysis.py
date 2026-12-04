from fastapi import APIRouter

from backend.app.schemas.analysis import AnalysisRequest
from backend.app.services.ai_service import AIService


router = APIRouter(
    prefix="/analysis",
    tags=["AI Analysis"],
)

ai_service = AIService()


@router.post("/")
def analyze_movement(request: AnalysisRequest):
    return ai_service.analyze(
        knee_angle=request.knee_angle,
        elbow_angle=request.elbow_angle,
    )