class SquatFeedback:

    def generate(self, knee_angle: float, form_status: str) -> str:
        """
        Generate real-time squat coaching feedback.
        """

        if form_status == "CHECK FORM":
            if knee_angle < 70:
                return "Avoid going too low."

            return "Check your squat form."

        if knee_angle <= 100:
            return "Good depth! Keep your movement controlled."

        if knee_angle >= 160:
            return "Good! Return to the starting position."

        return "Keep your back stable and movement controlled."