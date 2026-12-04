import cv2
import torch

from PIL import Image
from transformers import (
    AutoImageProcessor,
    AutoModelForImageClassification,
)


class EmotionDetector:

    def __init__(self):

        # =================================================
        # Pretrained facial-expression model
        # =================================================

        self.model_name = "trpakov/vit-face-expression"

        print("Loading emotion recognition model...")

        self.processor = AutoImageProcessor.from_pretrained(
            self.model_name
        )

        self.model = AutoModelForImageClassification.from_pretrained(
            self.model_name
        )

        # =================================================
        # CPU inference
        # =================================================

        self.device = torch.device("cpu")

        self.model.to(self.device)
        self.model.eval()

        print(
            "Emotion recognition model loaded successfully."
        )

        # =================================================
        # Face detector
        # =================================================

        self.face_detector = cv2.CascadeClassifier(
            cv2.data.haarcascades
            + "haarcascade_frontalface_default.xml"
        )

        if self.face_detector.empty():
            raise RuntimeError(
                "Failed to load OpenCV Haar Cascade face detector."
            )

        # =================================================
        # Emotion label mapping
        # =================================================

        self.label_map = {
            "angry": "Angry",
            "anger": "Angry",

            "disgust": "Disgust",

            "fear": "Fear",

            "happy": "Happy",
            "happiness": "Happy",

            "neutral": "Neutral",

            "sad": "Sad",
            "sadness": "Sad",

            "surprise": "Surprised",
            "surprised": "Surprised",
        }

        # =================================================
        # Emotion smoothing
        # =================================================

        self.previous_emotion = None
        self.previous_confidence = 0.0
        self.stable_count = 0

        self.STABILITY_FRAMES = 3

    # =====================================================
    # Find largest face
    # =====================================================

    def find_face(self, frame):

        if frame is None:
            return None

        if frame.size == 0:
            return None

        gray = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2GRAY
        )

        faces = self.face_detector.detectMultiScale(
            gray,
            scaleFactor=1.15,
            minNeighbors=5,
            minSize=(80, 80),
        )

        if len(faces) == 0:
            return None

        # Return largest face
        return max(
            faces,
            key=lambda face: face[2] * face[3]
        )

    # =====================================================
    # Detect emotion
    # =====================================================

    def detect(self, frame):

        # =================================================
        # Validate frame
        # =================================================

        if frame is None or frame.size == 0:

            self.previous_emotion = "Unknown"
            self.previous_confidence = 0.0
            self.stable_count = 0

            return {
                "emotion": "Unknown",
                "confidence": 0.0,
                "face_detected": False,
            }

        # =================================================
        # Find face
        # =================================================

        face = self.find_face(frame)

        if face is None:

            self.previous_emotion = "Unknown"
            self.previous_confidence = 0.0
            self.stable_count = 0

            return {
                "emotion": "Unknown",
                "confidence": 0.0,
                "face_detected": False,
            }

        x, y, w, h = face

        # =================================================
        # Add padding around face
        # =================================================

        padding_x = int(w * 0.15)
        padding_y = int(h * 0.15)

        x1 = max(
            0,
            x - padding_x
        )

        y1 = max(
            0,
            y - padding_y
        )

        x2 = min(
            frame.shape[1],
            x + w + padding_x
        )

        y2 = min(
            frame.shape[0],
            y + h + padding_y
        )

        face_image = frame[
            y1:y2,
            x1:x2
        ]

        if face_image.size == 0:

            return {
                "emotion": "Unknown",
                "confidence": 0.0,
                "face_detected": False,
            }

        # =================================================
        # Convert BGR -> RGB
        # =================================================

        face_rgb = cv2.cvtColor(
            face_image,
            cv2.COLOR_BGR2RGB
        )

        pil_image = Image.fromarray(
            face_rgb
        )

        # =================================================
        # Prepare model input
        # =================================================

        inputs = self.processor(
            images=pil_image,
            return_tensors="pt"
        )

        inputs = {
            key: value.to(self.device)
            for key, value in inputs.items()
        }

        # =================================================
        # Run model
        # =================================================

        with torch.no_grad():

            outputs = self.model(
                **inputs
            )

        # =================================================
        # Convert logits to probabilities
        # =================================================

        probabilities = torch.softmax(
            outputs.logits,
            dim=-1
        )[0]

        # =================================================
        # Calculate all emotion probabilities
        # =================================================

        emotion_probabilities = {}

        for index, probability in enumerate(probabilities):

            raw_label = self.model.config.id2label[index]

            raw_label = raw_label.strip().lower()

            emotion_name = self.label_map.get(
                raw_label,
                raw_label.title()
            )

            emotion_probabilities[
                emotion_name
            ] = round(
                float(probability.item()),
                3
            )

        # =================================================
        # Get highest probability emotion
        # =================================================

        confidence, class_id = torch.max(
            probabilities,
            dim=0
        )

        confidence = float(
            confidence.item()
        )

        class_id = int(
            class_id.item()
        )

        # =================================================
        # Get predicted label
        # =================================================

        raw_label = self.model.config.id2label[
            class_id
        ]

        raw_label = raw_label.strip().lower()

        emotion = self.label_map.get(
            raw_label,
            raw_label.title()
        )

        # =================================================
        # Print debugging information
        # =================================================

        print(
            "\nEmotion probabilities:"
        )

        for name, probability in emotion_probabilities.items():

            print(
                f"  {name}: {probability:.3f}"
            )

        print(
            f"Selected emotion: {emotion}"
            f" | Confidence: {confidence:.3f}"
        )

        # =================================================
        # Temporal smoothing
        # =================================================

        # First prediction
        if self.previous_emotion is None:

            self.previous_emotion = emotion
            self.previous_confidence = confidence
            self.stable_count = 1

        # Same emotion
        elif emotion == self.previous_emotion:

            self.stable_count += 1

            if self.stable_count >= self.STABILITY_FRAMES:

                self.previous_confidence = confidence

        # Emotion changed
        else:

            self.stable_count = 1

            self.previous_emotion = emotion
            self.previous_confidence = confidence

        # =================================================
        # Return result
        # =================================================

        return {

            "emotion": self.previous_emotion,

            "confidence": round(
                self.previous_confidence,
                3
            ),

            "face_detected": True,

            "probabilities": emotion_probabilities,

        }


# =========================================================
# Global detector instance
# =========================================================

emotion_detector = EmotionDetector()