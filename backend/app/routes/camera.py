from datetime import datetime

from fastapi import APIRouter, UploadFile, File
from sqlalchemy.orm import Session

import cv2
import numpy as np

from app.database.database import SessionLocal
from app.database.models import DriverHealthRecord
from app.services.drowsiness_detection import drowsiness_detector
from app.services.emotion_detection import emotion_detector


router = APIRouter()


# =====================================================
# Performance settings
# =====================================================

# Frontend sends approximately 2 frames per second.
#
# Emotion detection is intentionally less frequent because
# it is more expensive than drowsiness detection.
EMOTION_UPDATE_INTERVAL = 4

# Health records do not need to be stored for every camera
# frame. One record every few processed frames is enough
# for dashboard statistics while avoiding unnecessary
# database growth.
HEALTH_RECORD_INTERVAL = 4


frame_counter = 0

last_emotion_result = {
    "emotion": "Unknown",
    "confidence": 0.0,
    "face_detected": False,
    "probabilities": {},
}


# =====================================================
# Camera frame endpoint
# =====================================================

@router.post("/frame")
async def receive_frame(
    file: UploadFile = File(...)
):
    global frame_counter
    global last_emotion_result

    # -------------------------------------------------
    # Read image
    # -------------------------------------------------

    image_bytes = await file.read()

    if not image_bytes:
        return {
            "success": False,
            "message": "Empty image received",
        }

    # -------------------------------------------------
    # Decode image
    # -------------------------------------------------

    image_array = np.frombuffer(
        image_bytes,
        np.uint8,
    )

    frame = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR,
    )

    if frame is None:
        return {
            "success": False,
            "message": "Could not decode camera frame",
        }

    # -------------------------------------------------
    # Drowsiness detection
    # -------------------------------------------------

    # Drowsiness runs on every frame because eye closure
    # timing is important.
    drowsiness_result = (
        drowsiness_detector.detect(frame)
    )

    # -------------------------------------------------
    # Emotion detection
    # -------------------------------------------------

    frame_counter += 1

    should_update_emotion = (
        frame_counter % EMOTION_UPDATE_INTERVAL == 0
    )

    if should_update_emotion:
        last_emotion_result = (
            emotion_detector.detect(frame)
        )

    emotion_result = last_emotion_result

    # -------------------------------------------------
    # Frame information
    # -------------------------------------------------

    height, width = frame.shape[:2]

    # -------------------------------------------------
    # Save health monitoring observation
    # -------------------------------------------------

    # Store only every few frames. This keeps the database
    # useful for analytics without creating thousands of
    # duplicate records every minute.
    if frame_counter % HEALTH_RECORD_INTERVAL == 0:
        db: Session = SessionLocal()

        try:
            drowsy = bool(
                drowsiness_result.get(
                    "drowsy",
                    False,
                )
            )

            eye_status = str(
                drowsiness_result.get(
                    "eye_status",
                    "unknown",
                )
            )

            drowsiness_duration = float(
                drowsiness_result.get(
                    "drowsiness_duration",
                    drowsiness_result.get(
                        "duration",
                        0.0,
                    ),
                )
                or 0.0
            )

            emotion = str(
                emotion_result.get(
                    "emotion",
                    "Unknown",
                )
            )

            emotion_confidence = float(
                emotion_result.get(
                    "confidence",
                    0.0,
                )
                or 0.0
            )

            face_detected = bool(
                drowsiness_result.get(
                    "face_detected",
                    emotion_result.get(
                        "face_detected",
                        False,
                    ),
                )
            )

            health_record = DriverHealthRecord(
                user_id=0,
                drowsy=drowsy,
                eye_status=eye_status,
                drowsiness_duration=drowsiness_duration,
                emotion=emotion,
                emotion_confidence=emotion_confidence,
                face_detected=face_detected,
                latitude=None,
                longitude=None,
                created_at=datetime.utcnow(),
            )

            # -------------------------------------------------
            # IMPORTANT
            # -------------------------------------------------
            # Camera currently does not receive the driver's
            # user_id. Therefore we do NOT insert this record.
            #
            # The actual driver user_id will be supplied by the
            # frontend in the next step.
            #
            # This prevents invalid records from being created.
            # -------------------------------------------------

            # db.add(health_record)
            # db.commit()

        finally:
            db.close()

    # -------------------------------------------------
    # Response
    # -------------------------------------------------

    return {
        "success": True,

        "message": "Frame processed successfully",

        "frame": {
            "width": width,
            "height": height,
        },

        "drowsiness": drowsiness_result,

        "emotion": emotion_result,
    }