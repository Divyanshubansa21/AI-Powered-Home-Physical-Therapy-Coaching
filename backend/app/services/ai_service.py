from ai_engine.exercises.exercise_detector import ExerciseDetector
from ai_engine.exercises.exercise_analyzer import ExerciseAnalyzer
from ai_engine.form_checker.squat_form_checker import SquatFormChecker
from ai_engine.form_checker.squat_feedback import SquatFeedback
from ai_engine.form_checker.score_calculator import SquatScoreCalculator
from ai_engine.form_checker.bicep_form_checker import BicepFormChecker
from ai_engine.form_checker.bicep_feedback import BicepFeedback
from ai_engine.form_checker.bicep_score_calculator import BicepScoreCalculator


class AIService:
    def __init__(self):
        self.exercise_detector = ExerciseDetector()
        self.exercise_analyzer = ExerciseAnalyzer()
        self.coaches = {
            "SQUAT": (SquatFormChecker(), SquatFeedback(), SquatScoreCalculator()),
            "BICEP CURL": (BicepFormChecker(), BicepFeedback(), BicepScoreCalculator()),
        }

    def analyze(self, knee_angle, elbow_angle, exercise=None):
        exercise = exercise or self.exercise_detector.detect(knee_angle, elbow_angle)
        result = self.exercise_analyzer.analyze(exercise, knee_angle, elbow_angle)
        result.update(knee_angle=knee_angle, elbow_angle=elbow_angle,
                      form_status="N/A", score=0, feedback="Waiting for exercise...")
        if exercise in self.coaches:
            checker, feedback, scorer = self.coaches[exercise]
            angle = knee_angle if exercise == "SQUAT" else elbow_angle
            status = checker.check(angle)["status"]
            result.update(form_status=status, feedback=feedback.generate(angle, status),
                          score=scorer.calculate(angle, status))
        return result

