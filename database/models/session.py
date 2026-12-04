from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String

from database.database import Base


class Session(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)

    exercise = Column(String, nullable=False)

    total_reps = Column(Integer, default=0)

    average_score = Column(Float, default=0.0)

    duration_seconds = Column(Integer, default=0)

    feedback_count = Column(Integer, default=0)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )