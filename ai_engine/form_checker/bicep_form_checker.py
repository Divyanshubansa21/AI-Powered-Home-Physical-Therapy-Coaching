class BicepFormChecker:

    def __init__(self):
        self.min_elbow_angle = 30
        self.max_elbow_angle = 180

    def check(self, elbow_angle: float) -> dict:
        """
        Check basic bicep curl form using elbow angle.
        Prototype heuristic, not a clinical assessment.
        """

        if elbow_angle < self.min_elbow_angle:
            return {
                "status": "CHECK FORM",
                "message": "Avoid curling your arm too far."
            }

        if elbow_angle > self.max_elbow_angle:
            return {
                "status": "CHECK FORM",
                "message": "Check your arm position."
            }

        if elbow_angle <= 60:
            return {
                "status": "GOOD FORM",
                "message": "Good curl. Keep your elbow controlled."
            }

        if elbow_angle >= 150:
            return {
                "status": "GOOD FORM",
                "message": "Good extension. Curl your arm slowly."
            }

        return {
            "status": "GOOD FORM",
            "message": "Keep curling your arm in a controlled movement."
        }