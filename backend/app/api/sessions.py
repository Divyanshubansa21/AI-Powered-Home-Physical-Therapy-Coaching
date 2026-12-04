from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.database import SessionLocal
from database.models.session import Session as SessionModel


router = APIRouter(
    prefix="/sessions",
    tags=["Sessions"],
)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/")
def create_session(
    exercise: str,
    total_reps: int = 0,
    average_score: float = 0.0,
    duration_seconds: int = 0,
    feedback_count: int = 0,
    db: Session = Depends(get_db),
):
    session = SessionModel(
        exercise=exercise,
        total_reps=total_reps,
        average_score=average_score,
        duration_seconds=duration_seconds,
        feedback_count=feedback_count,
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "message": "Session saved successfully",
        "session_id": session.id,
        "exercise": session.exercise,
        "total_reps": session.total_reps,
        "average_score": session.average_score,
    }


@router.get("/")
def get_sessions(db: Session = Depends(get_db)):
    sessions = (
        db.query(SessionModel)
        .order_by(SessionModel.created_at.desc())
        .all()
    )

    return sessions