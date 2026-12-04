from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import DriverHealthRecord


router = APIRouter()


# =====================================================
# REQUEST MODEL
# =====================================================


class HealthRecordRequest(BaseModel):
    user_id: int

    drowsy: bool = False
    eye_status: str = "unknown"
    drowsiness_duration: float = 0.0

    emotion: str = "Unknown"
    emotion_confidence: float = 0.0

    face_detected: bool = False

    latitude: float | None = None
    longitude: float | None = None


# =====================================================
# SAVE HEALTH OBSERVATION
# =====================================================


@router.post("/record")
def create_health_record(
    request: HealthRecordRequest,
    db: Session = Depends(get_db),
):
    if request.user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    if request.drowsiness_duration < 0:
        raise HTTPException(
            status_code=400,
            detail="Drowsiness duration cannot be negative.",
        )

    if request.emotion_confidence < 0 or request.emotion_confidence > 1:
        raise HTTPException(
            status_code=400,
            detail="Emotion confidence must be between 0 and 1.",
        )

    record = DriverHealthRecord(
        user_id=request.user_id,
        drowsy=request.drowsy,
        eye_status=request.eye_status,
        drowsiness_duration=request.drowsiness_duration,
        emotion=request.emotion,
        emotion_confidence=request.emotion_confidence,
        face_detected=request.face_detected,
        latitude=request.latitude,
        longitude=request.longitude,
        created_at=datetime.utcnow(),
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "success": True,
        "message": "Driver health record saved.",
        "record": {
            "id": record.id,
            "user_id": record.user_id,
            "drowsy": record.drowsy,
            "eye_status": record.eye_status,
            "drowsiness_duration": record.drowsiness_duration,
            "emotion": record.emotion,
            "emotion_confidence": record.emotion_confidence,
            "face_detected": record.face_detected,
            "latitude": record.latitude,
            "longitude": record.longitude,
            "created_at": record.created_at,
        },
    }


# =====================================================
# DRIVER HEALTH HISTORY
# =====================================================


@router.get("/records/{user_id}")
def get_health_records(
    user_id: int,
    hours: int = 24,
    db: Session = Depends(get_db),
):
    if user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    if hours < 1:
        hours = 1

    if hours > 720:
        hours = 720

    since = datetime.utcnow() - timedelta(hours=hours)

    records = (
        db.query(DriverHealthRecord)
        .filter(
            DriverHealthRecord.user_id == user_id,
            DriverHealthRecord.created_at >= since,
        )
        .order_by(
            DriverHealthRecord.created_at.desc()
        )
        .all()
    )

    return {
        "success": True,
        "user_id": user_id,
        "hours": hours,
        "count": len(records),
        "records": [
            {
                "id": record.id,
                "user_id": record.user_id,
                "drowsy": record.drowsy,
                "eye_status": record.eye_status,
                "drowsiness_duration": record.drowsiness_duration,
                "emotion": record.emotion,
                "emotion_confidence": record.emotion_confidence,
                "face_detected": record.face_detected,
                "latitude": record.latitude,
                "longitude": record.longitude,
                "created_at": record.created_at,
            }
            for record in records
        ],
    }


# =====================================================
# DRIVER HEALTH SUMMARY
# =====================================================


@router.get("/summary/{user_id}")
def get_health_summary(
    user_id: int,
    hours: int = 24,
    db: Session = Depends(get_db),
):
    if user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    if hours < 1:
        hours = 1

    if hours > 720:
        hours = 720

    since = datetime.utcnow() - timedelta(hours=hours)

    records = (
        db.query(DriverHealthRecord)
        .filter(
            DriverHealthRecord.user_id == user_id,
            DriverHealthRecord.created_at >= since,
        )
        .order_by(
            DriverHealthRecord.created_at.desc()
        )
        .all()
    )

    total_records = len(records)

    drowsy_records = [
        record
        for record in records
        if record.drowsy
    ]

    face_detected_records = [
        record
        for record in records
        if record.face_detected
    ]

    emotion_counts: dict[str, int] = {}

    for record in records:
        emotion = record.emotion or "Unknown"

        emotion_counts[emotion] = (
            emotion_counts.get(emotion, 0) + 1
        )

    total_drowsiness_duration = sum(
        record.drowsiness_duration
        for record in records
    )

    average_emotion_confidence = 0.0

    if records:
        average_emotion_confidence = (
            sum(
                record.emotion_confidence
                for record in records
            )
            / len(records)
        )

    latest = records[0] if records else None

    return {
        "success": True,
        "user_id": user_id,
        "hours": hours,

        "statistics": {
            "total_observations": total_records,
            "drowsy_observations": len(drowsy_records),
            "drowsiness_percentage": (
                round(
                    len(drowsy_records)
                    / total_records
                    * 100,
                    2,
                )
                if total_records
                else 0.0
            ),
            "total_drowsiness_duration": round(
                total_drowsiness_duration,
                2,
            ),
            "face_detection_rate": (
                round(
                    len(face_detected_records)
                    / total_records
                    * 100,
                    2,
                )
                if total_records
                else 0.0
            ),
            "average_emotion_confidence": round(
                average_emotion_confidence,
                4,
            ),
            "emotion_counts": emotion_counts,
        },

        "latest": (
            {
                "id": latest.id,
                "drowsy": latest.drowsy,
                "eye_status": latest.eye_status,
                "drowsiness_duration": latest.drowsiness_duration,
                "emotion": latest.emotion,
                "emotion_confidence": latest.emotion_confidence,
                "face_detected": latest.face_detected,
                "latitude": latest.latitude,
                "longitude": latest.longitude,
                "created_at": latest.created_at,
            }
            if latest
            else None
        ),
    }