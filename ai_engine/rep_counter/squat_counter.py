class SquatCounter:
    def __init__(self):
        self.count = 0
        self.state = "UP"
        self.down_threshold = 120
        self.up_threshold = 160

    def update(self, knee_angle: float) -> int:
        if knee_angle <= self.down_threshold and self.state == "UP":
            self.state = "DOWN"

        elif knee_angle >= self.up_threshold and self.state == "DOWN":
            self.state = "UP"
            self.count += 1

        return self.count