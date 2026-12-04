class BicepFeedback:

    def generate(self, elbow_angle: float, form_status: str) -> str:
        """
        Generate basic real-time bicep curl coaching feedback.
        """

        if form_status == "CHECK FORM":
            if elbow_angle < 30:
                return "Avoid curling your arm too far."

            return "Check your arm position."

        if elbow_angle <= 60:
            return "Good curl! Keep your elbow controlled."

        if elbow_angle >= 150:
            return "Good extension. Curl your arm slowly."

        return "Keep your movement controlled. Avoid swinging your body."