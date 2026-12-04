class BicepCurlCounter:
    def __init__(self):
        self.count = 0
        self.state = "DOWN"

        # Prototype thresholds
        self.up_threshold = 60
        self.down_threshold = 150

    def update(self, elbow_angle: float) -> int:
        """
        Update bicep curl state using elbow angle.

        Returns the current repetition count.
        """

        if elbow_angle <= self.up_threshold:
            self.state = "UP"

        elif (
            elbow_angle >= self.down_threshold
            and self.state == "UP"
        ):
            self.state = "DOWN"
            self.count += 1

        return self.count