from fastapi import APIRouter

from backend.app.schemas.exercise import Exercise


router = APIRouter(
    prefix="/exercises",
    tags=["Exercises"],
)


EXERCISES = [
    Exercise(
        id="squat",
        name="Squat",
        description="Lower-body movement for exercise analysis.",
        target_area="Lower Body",
        difficulty="Beginner",
    ),
    Exercise(
        id="bicep-curl",
        name="Bicep Curl",
        description="Upper-limb movement for exercise analysis.",
        target_area="Upper Body",
        difficulty="Beginner",
    ),
]


@router.get("/", response_model=list[Exercise])
def get_exercises():
    return EXERCISES