
import cv2
import requests
import mediapipe as mp

from ai_engine.features.angle_calculator import calculate_angle
from ai_engine.features.session_metrics import SessionMetrics

from ai_engine.rep_counter.squat_counter import SquatCounter
from ai_engine.rep_counter.bicep_curl_counter import BicepCurlCounter

from ai_engine.form_checker.squat_form_checker import SquatFormChecker
from ai_engine.form_checker.squat_feedback import SquatFeedback
from ai_engine.form_checker.score_calculator import SquatScoreCalculator

from ai_engine.form_checker.bicep_form_checker import BicepFormChecker
from ai_engine.form_checker.bicep_feedback import BicepFeedback
from ai_engine.form_checker.bicep_score_calculator import BicepScoreCalculator

from ai_engine.exercises.exercise_detector import ExerciseDetector


mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils

API_URL = "http://127.0.0.1:8000"


def send_live_metrics(
    exercise,
    reps,
    knee_angle,
    elbow_angle,
    score,
    state,
    feedback,
):
    try:
        requests.post(
            f"{API_URL}/live-metrics",
            json={
                "exercise": exercise,
                "reps": reps,
                "knee_angle": knee_angle,
                "elbow_angle": elbow_angle,
                "score": score,
                "state": state,
                "feedback": feedback,
            },
            timeout=0.5,
        )
    except requests.RequestException:
        pass


def save_session(summary):
    try:
        response = requests.post(
            f"{API_URL}/sessions/",
            params={
                "exercise": summary["exercise"],
                "total_reps": summary["total_reps"],
                "average_score": summary["average_score"],
                "duration_seconds": summary["duration_seconds"],
                "feedback_count": summary["feedback_count"],
            },
            timeout=5,
        )

        if response.status_code == 200:
            data = response.json()
            print("Database Status: SESSION SAVED")
            print("Session ID:", data.get("session_id"))
        else:
            print("Database Status: SAVE FAILED")
            print("Response:", response.text)

    except requests.RequestException as error:
        print("Database connection error:", error)


def main():

    cap = cv2.VideoCapture(0)

    if not cap.isOpened():
        print("ERROR: Webcam open nahi ho raha.")
        return

    print("Camera started. Press ESC to exit.")

    # --------------------------------
    # REP COUNTERS
    # --------------------------------

    squat_counter = SquatCounter()
    bicep_counter = BicepCurlCounter()

    # --------------------------------
    # SQUAT FEEDBACK MODULES
    # --------------------------------

    squat_checker = SquatFormChecker()
    squat_feedback = SquatFeedback()
    squat_score = SquatScoreCalculator()

    # --------------------------------
    # BICEP CURL FEEDBACK MODULES
    # --------------------------------

    bicep_checker = BicepFormChecker()
    bicep_feedback = BicepFeedback()
    bicep_score = BicepScoreCalculator()

    exercise_detector = ExerciseDetector()

    # --------------------------------
    # SESSION METRICS
    # --------------------------------

    squat_metrics = SessionMetrics("SQUAT")
    bicep_metrics = SessionMetrics("BICEP CURL")

    previous_squat_reps = 0
    previous_bicep_reps = 0

    try:

        with mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        ) as pose:

            while True:

                # READ CAMERA
                success, frame = cap.read()

                if not success:
                    print("ERROR: Camera frame nahi mil raha.")
                    break

                frame = cv2.flip(frame, 1)

                rgb_frame = cv2.cvtColor(
                    frame,
                    cv2.COLOR_BGR2RGB,
                )

                results = pose.process(rgb_frame)

                # DEFAULT VALUES
                exercise = "UNKNOWN"
                reps = 0
                state = "UNKNOWN"
                knee_angle = 0.0
                elbow_angle = 0.0
                score = 0
                form_status = "N/A"
                feedback = "Waiting for exercise..."

                # PERSON DETECTED
                if results.pose_landmarks:

                    # DRAW FULL BODY SKELETON
                    mp_drawing.draw_landmarks(
                        frame,
                        results.pose_landmarks,
                        mp_pose.POSE_CONNECTIONS,
                    )

                    landmarks = results.pose_landmarks.landmark

                    # LEFT LEG LANDMARKS
                    hip = landmarks[
                        mp_pose.PoseLandmark.LEFT_HIP
                    ]

                    knee = landmarks[
                        mp_pose.PoseLandmark.LEFT_KNEE
                    ]

                    ankle = landmarks[
                        mp_pose.PoseLandmark.LEFT_ANKLE
                    ]

                    # LEFT ARM LANDMARKS
                    shoulder = landmarks[
                        mp_pose.PoseLandmark.LEFT_SHOULDER
                    ]

                    elbow = landmarks[
                        mp_pose.PoseLandmark.LEFT_ELBOW
                    ]

                    wrist = landmarks[
                        mp_pose.PoseLandmark.LEFT_WRIST
                    ]

                    # CALCULATE JOINT ANGLES
                    knee_angle = calculate_angle(
                        (hip.x, hip.y),
                        (knee.x, knee.y),
                        (ankle.x, ankle.y),
                    )

                    elbow_angle = calculate_angle(
                        (shoulder.x, shoulder.y),
                        (elbow.x, elbow.y),
                        (wrist.x, wrist.y),
                    )

                    # DETECT EXERCISE
                    exercise = exercise_detector.detect(
                        knee_angle,
                        elbow_angle,
                    )

                    # --------------------------------
                    # SQUAT PROCESSING
                    # --------------------------------

                    if exercise == "SQUAT":

                        reps = squat_counter.update(knee_angle)
                        state = squat_counter.state

                        form_result = squat_checker.check(
                            knee_angle
                        )

                        form_status = form_result["status"]

                        feedback = squat_feedback.generate(
                            knee_angle,
                            form_status,
                        )

                        score = squat_score.calculate(
                            knee_angle,
                            form_status,
                        )

                        # UPDATE METRICS ON COMPLETED REP
                        if reps > previous_squat_reps:

                            squat_metrics.update(
                                reps=reps,
                                score=score,
                                feedback=feedback,
                            )

                            previous_squat_reps = reps

                    # --------------------------------
                    # BICEP CURL PROCESSING
                    # --------------------------------

                    elif exercise == "BICEP CURL":

                        reps = bicep_counter.update(
                            elbow_angle
                        )

                        state = bicep_counter.state

                        form_result = bicep_checker.check(
                            elbow_angle
                        )

                        form_status = form_result["status"]

                        feedback = bicep_feedback.generate(
                            elbow_angle,
                            form_status,
                        )

                        score = bicep_score.calculate(
                            elbow_angle,
                            form_status,
                        )

                        # UPDATE METRICS ON COMPLETED REP
                        if reps > previous_bicep_reps:

                            bicep_metrics.update(
                                reps=reps,
                                score=score,
                                feedback=feedback,
                            )

                            previous_bicep_reps = reps

                    # SEND DATA TO BACKEND
                    send_live_metrics(
                        exercise=exercise,
                        reps=reps,
                        knee_angle=knee_angle,
                        elbow_angle=elbow_angle,
                        score=score,
                        state=state,
                        feedback=feedback,
                    )

                    # HIGHLIGHT IMPORTANT JOINTS
                    height, width = frame.shape[:2]

                    for point in [
                        hip,
                        knee,
                        ankle,
                        shoulder,
                        elbow,
                        wrist,
                    ]:

                        x = int(point.x * width)
                        y = int(point.y * height)

                        cv2.circle(
                            frame,
                            (x, y),
                            7,
                            (0, 255, 255),
                            -1,
                        )

                    # LIVE DISPLAY
                    display_lines = [
                        f"EXERCISE: {exercise}",
                        f"KNEE ANGLE: {knee_angle:.1f}",
                        f"ELBOW ANGLE: {elbow_angle:.1f}",
                        f"REPS: {reps}",
                        f"STATE: {state}",
                        f"FORM: {form_status}",
                        f"SCORE: {score}/100",
                        f"FEEDBACK: {feedback}",
                    ]

                    for index, line in enumerate(display_lines):

                        cv2.putText(
                            frame,
                            line,
                            (20, 35 + index * 35),
                            cv2.FONT_HERSHEY_SIMPLEX,
                            0.65,
                            (0, 255, 0),
                            2,
                        )

                else:

                    cv2.putText(
                        frame,
                        "NO PERSON DETECTED",
                        (20, 45),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.8,
                        (0, 0, 255),
                        2,
                    )

                # SHOW CAMERA
                cv2.imshow(
                    "AI Physio Coach - Live Session",
                    frame,
                )

                key = cv2.waitKey(30) & 0xFF

                if key == 27:
                    break

    finally:

        cap.release()
        cv2.destroyAllWindows()

    # --------------------------------
    # SESSION SUMMARY
    # --------------------------------

    print("\n========== SESSION SUMMARY ==========")

    summaries = [
        squat_metrics.summary(),
        bicep_metrics.summary(),
    ]

    for summary in summaries:

        print(f"\nExercise: {summary['exercise']}")
        print(f"Total Reps: {summary['total_reps']}")
        print(f"Average Score: {summary['average_score']}")
        print(f"Duration: {summary['duration_seconds']} sec")
        print(f"Feedback Events: {summary['feedback_count']}")

        # SAVE ONLY SESSIONS WITH COMPLETED REPS
        if summary["total_reps"] > 0:
            save_session(summary)
        else:
            print("Database Status: No completed reps. Session not saved.")

    print("\n=====================================")


if __name__ == "__main__":
    main()
