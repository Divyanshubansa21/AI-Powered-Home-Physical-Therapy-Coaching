import time


class SessionMetrics:
    def __init__(self, exercise: str):
        self.exercise = exercise
        self.total_reps = 0
        self.total_score = 0
        self.score_samples = 0
        self.feedback_count = 0
        self.start_time = time.time()

    def update(
        self,
        reps: int,
        score: int,
        feedback: str = "",
    ):
        """
        Update session metrics.
        """

        self.total_reps = reps

        self.total_score += score
        self.score_samples += 1

        if feedback:
            self.feedback_count += 1

    def get_duration_seconds(self) -> int:
        """
        Return current session duration in seconds.
        """

        return int(time.time() - self.start_time)

    def get_average_score(self) -> float:
        """
        Return average session score.
        """

        if self.score_samples == 0:
            return 0.0

        return round(
            self.total_score / self.score_samples,
            2,
        )

    def summary(self) -> dict:
        """
        Return a session summary.
        """

        return {
            "exercise": self.exercise,
            "total_reps": self.total_reps,
            "average_score": self.get_average_score(),
            "duration_seconds": self.get_duration_seconds(),
            "feedback_count": self.feedback_count,
        }