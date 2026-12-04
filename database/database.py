import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


database_path = Path(__file__).resolve().parents[1] / "physio_coach.db"
DATABASE_URL = os.environ.get("PHYSIO_DATABASE_URL", f"sqlite:///{database_path.as_posix()}")


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


Base = declarative_base()