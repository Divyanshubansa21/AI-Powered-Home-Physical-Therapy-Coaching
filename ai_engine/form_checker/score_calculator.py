class SquatScoreCalculator:

    def calculate(
        self,
        knee_angle: float,
        form_status: str,
    ) -> int:
        """
        Calculate a basic 0-100 prototype movement score.
        This is not a clinical assessment.
        """

        score = 100

        if form_status == "CHECK FORM":
            score -= 25

        if knee_angle < 70:
            score -= 20

        elif 70 <= knee_angle < 80:
            score -= 10

        elif 80 <= knee_angle < 100:
            score -= 5

        return max(0, min(100, score))