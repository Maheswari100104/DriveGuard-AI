import cv2
import numpy as np
import mediapipe as mp

from pathlib import Path


class DrowsinessDetector:

    def __init__(self):

        # =================================================
        # Detection configuration
        # =================================================

        # EAR below this value is considered closed.
        #
        # MediaPipe Face Landmarker can produce slightly
        # different EAR values depending on camera angle,
        # face distance and lighting.
        self.EAR_THRESHOLD = 0.27

        # EAR must remain below the threshold for this
        # many consecutive frames before drowsiness
        # is reported.
        self.CLOSED_FRAME_THRESHOLD = 5

        self.closed_frames = 0


        # =================================================
        # Face Landmarker model path
        # =================================================

        model_path = (
            Path(__file__).resolve().parents[2]
            / "models"
            / "face_landmarker.task"
        )


        if not model_path.exists():

            raise FileNotFoundError(
                f"Face Landmarker model not found: {model_path}"
            )


        # =================================================
        # MediaPipe Face Landmarker
        # =================================================

        options = (
            mp.tasks.vision.FaceLandmarkerOptions(

                base_options=mp.tasks.BaseOptions(
                    model_asset_path=str(model_path)
                ),

                running_mode=(
                    mp.tasks.vision.RunningMode.IMAGE
                ),

                num_faces=1,

                min_face_detection_confidence=0.5,

                min_face_presence_confidence=0.5,

                min_tracking_confidence=0.5,

                output_face_blendshapes=False,

                output_facial_transformation_matrixes=False,
            )
        )


        self.landmarker = (
            mp.tasks.vision.FaceLandmarker
            .create_from_options(options)
        )


        # =================================================
        # MediaPipe eye landmark indices
        # =================================================

        self.LEFT_EYE = [
            362,
            385,
            387,
            263,
            373,
            380,
        ]


        self.RIGHT_EYE = [
            33,
            160,
            158,
            133,
            153,
            144,
        ]


    # =====================================================
    # Calculate distance between two landmarks
    # =====================================================

    @staticmethod
    def distance(p1, p2):

        return np.sqrt(
            (p1.x - p2.x) ** 2
            +
            (p1.y - p2.y) ** 2
        )


    # =====================================================
    # Calculate Eye Aspect Ratio
    # =====================================================

    def calculate_ear(
        self,
        landmarks,
        eye_indices
    ):

        p1 = landmarks[eye_indices[0]]
        p2 = landmarks[eye_indices[1]]
        p3 = landmarks[eye_indices[2]]
        p4 = landmarks[eye_indices[3]]
        p5 = landmarks[eye_indices[4]]
        p6 = landmarks[eye_indices[5]]


        # Vertical eye distances

        vertical_1 = self.distance(
            p2,
            p6
        )

        vertical_2 = self.distance(
            p3,
            p5
        )


        # Horizontal eye distance

        horizontal = self.distance(
            p1,
            p4
        )


        if horizontal <= 1e-6:

            return 0.0


        # Standard EAR formula

        ear = (
            vertical_1 +
            vertical_2
        ) / (
            2.0 * horizontal
        )


        return float(ear)


    # =====================================================
    # Detect driver eye state
    # =====================================================

    def detect(self, frame):

        # -------------------------------------------------
        # Validate frame
        # -------------------------------------------------

        if frame is None:

            self.closed_frames = 0

            return {
                "drowsy": False,
                "eye_status": "Invalid Frame",
                "face_detected": False,
                "ear": 0.0,
                "closed_frames": 0,
            }


        # =================================================
        # Convert BGR -> RGB
        # =================================================

        rgb = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )


        # =================================================
        # Create MediaPipe image
        # =================================================

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb
        )


        # =================================================
        # Run Face Landmarker
        # =================================================

        result = self.landmarker.detect(
            mp_image
        )


        # =================================================
        # No face detected
        # =================================================

        if not result.face_landmarks:

            self.closed_frames = 0

            return {
                "drowsy": False,
                "eye_status": "No Face",
                "face_detected": False,
                "ear": 0.0,
                "closed_frames": 0,
            }


        # =================================================
        # Get first face
        # =================================================

        landmarks = result.face_landmarks[0]


        # =================================================
        # Calculate both eyes
        # =================================================

        left_ear = self.calculate_ear(
            landmarks,
            self.LEFT_EYE
        )

        right_ear = self.calculate_ear(
            landmarks,
            self.RIGHT_EYE
        )


        average_ear = (
            left_ear +
            right_ear
        ) / 2.0


        # =================================================
        # Eye classification
        # =================================================

        if average_ear < self.EAR_THRESHOLD:

            self.closed_frames += 1

            eye_status = "Closed"

        else:

            self.closed_frames = 0

            eye_status = "Open"


        # =================================================
        # Drowsiness decision
        # =================================================

        drowsy = (
            self.closed_frames
            >= self.CLOSED_FRAME_THRESHOLD
        )


        # =================================================
        # Debug information
        # =================================================

        print(
            f"EAR: {average_ear:.3f} | "
            f"Eyes: {eye_status} | "
            f"Closed Frames: {self.closed_frames} | "
            f"Drowsy: {drowsy}"
        )


        # =================================================
        # Return result
        # =================================================

        return {

            "drowsy": drowsy,

            "eye_status": eye_status,

            "face_detected": True,

            "ear": round(
                average_ear,
                3
            ),

            "closed_frames":
                self.closed_frames,

        }


# =========================================================
# Create global detector
# =========================================================

drowsiness_detector = DrowsinessDetector()