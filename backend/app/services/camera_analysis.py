import cv2
import mediapipe as mp
import numpy as np

from ai_engine.features.angle_calculator import calculate_angle
from backend.app.services.ai_service import AIService


class CameraAnalysis:
    def __init__(self, exercise):
        self.exercise = exercise
        self.service = AIService()
        self.reps = 0
        self.pose = mp.solutions.pose.Pose(model_complexity=1)

    def close(self):
        self.pose.close()

    def process(self, jpeg):
        frame = cv2.imdecode(np.frombuffer(jpeg, dtype=np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Invalid camera frame")
        height, width = frame.shape[:2]
        pose = self.pose.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

        def joint_angle(left, right):
            if not pose.pose_landmarks:
                return None
            landmarks = pose.pose_landmarks.landmark
            sides = [[landmarks[i] for i in side] for side in (left, right)]
            points = max(sides, key=lambda side: min(p.visibility for p in side))
            if min(p.visibility for p in points) < 0.5:
                return None
            return calculate_angle(*[(p.x * width, p.y * height) for p in points])

        knee = joint_angle((23, 25, 27), (24, 26, 28))
        elbow = joint_angle((11, 13, 15), (12, 14, 16))
        required = knee if self.exercise == "SQUAT" else elbow
        if required is None:
            joints = "hip, knee and ankle" if self.exercise == "SQUAT" else "shoulder, elbow and wrist"
            return dict(exercise="UNKNOWN", reps=self.reps, state="WAITING", score=0,
                        knee_angle=knee, elbow_angle=elbow, feedback=f"Move into view so your {joints} are visible.")
        result = self.service.analyze(knee, elbow, self.exercise)
        self.reps = result["reps"]
        return result

