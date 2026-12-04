from ai_engine.rep_counter.squat_counter import SquatCounter
from ai_engine.rep_counter.bicep_curl_counter import BicepCurlCounter


class ExerciseAnalyzer:
    def __init__(self):
        self.squat_counter = SquatCounter()
        self.bicep_counter = BicepCurlCounter()

    def analyze(
        self,
        exercise: str,
        knee_angle: float,
        elbow_angle: float,
    ) -> dict:
        """
        Analyze the detected exercise.

        Returns exercise name, repetition count,
        and current movement state.
        """

        if exercise == "SQUAT":
            reps = self.squat_counter.update(
                knee_angle
            )

            return {
                "exercise": "SQUAT",
                "reps": reps,
                "state": self.squat_counter.state,
            }

        if exercise == "BICEP CURL":
            reps = self.bicep_counter.update(
                elbow_angle
            )

            return {
                "exercise": "BICEP CURL",
                "reps": reps,
                "state": self.bicep_counter.state,
            }

        return {
            "exercise": "UNKNOWN",
            "reps": 0,
            "state": "UNKNOWN",
        }