from pydantic import BaseModel


class AnalysisRequest(BaseModel):
    knee_angle: float
    elbow_angle: float