class BicepScoreCalculator:

    def calculate(
        self,
        elbow_angle: float,
        form_status: str,
    ) -> int:
        """
        Calculate a basic 0-100 prototype movement score.
        This is not a clinical assessment.
        """

        score = 100

        if form_status == "CHECK FORM":
            score -= 25

        if elbow_angle < 30:
            score -= 20

        elif 30 <= elbow_angle < 45:
            score -= 10

        return max(0, min(100, score))