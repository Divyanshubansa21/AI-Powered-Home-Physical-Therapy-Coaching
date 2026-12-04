from pydantic import BaseModel


class Exercise(BaseModel):
    id: str
    name: str
    description: str
    target_area: str
    difficulty: str