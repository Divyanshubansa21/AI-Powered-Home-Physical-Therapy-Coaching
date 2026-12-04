class ExerciseDetector:
    def __init__(self):
        self.exercise = "UNKNOWN"

    def detect(self, knee_angle: float, elbow_angle: float) -> str:
        # Keep tracking the same exercise through its return to extension.
        if knee_angle < 140:
            self.exercise = "SQUAT"
        elif elbow_angle < 100:
            self.exercise = "BICEP CURL"
        return self.exercise

