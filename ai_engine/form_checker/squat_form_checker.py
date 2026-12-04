class SquatFormChecker:

    def __init__(self):
        self.min_knee_angle = 70
        self.max_knee_angle = 180

    def check(self, knee_angle: float) -> dict:
        """
        Basic squat form assessment using knee angle.
        Prototype heuristic, not a clinical assessment.
        """

        if knee_angle < self.min_knee_angle:
            return {
                "status": "CHECK FORM",
                "message": "Avoid going too low."
            }

        if knee_angle >= 160:
            return {
                "status": "GOOD FORM",
                "message": "Good. Return to starting position."
            }

        if knee_angle <= 100:
            return {
                "status": "GOOD FORM",
                "message": "Good squat depth."
            }

        return {
            "status": "GOOD FORM",
            "message": "Keep your movement controlled."
        }