from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from pydantic import BaseModel

from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import TrustedContact
from app.database.models import SafetySettings


router = APIRouter()


# =========================================================
# REQUEST
# =========================================================


class TrustedPersonRequest(BaseModel):
    user_id: int
    name: str
    phone: str
    relationship: str
    enabled: bool
    escalation_seconds: int
    alert_method: str


# =========================================================
# RESPONSE
# =========================================================


class TrustedPersonResponse(BaseModel):
    contact_id: int
    user_id: int
    name: str
    phone: str
    relationship: str
    enabled: bool
    escalation_seconds: int
    alert_method: str
    message: str


class TrustedPersonConfigResponse(BaseModel):
    contact_id: int
    user_id: int
    name: str
    phone: str
    relationship: str
    enabled: bool
    escalation_seconds: int
    alert_method: str


# =========================================================
# SAVE TRUSTED PERSON + SAFETY SETTINGS
# =========================================================


@router.post(
    "",
    response_model=TrustedPersonResponse,
)
def save_trusted_person(
    request: TrustedPersonRequest,
    db: Session = Depends(get_db),
):
    # -----------------------------------------------------
    # BASIC VALIDATION
    # -----------------------------------------------------

    if request.user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid driver user ID.",
        )

    if not request.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Trusted person's name is required.",
        )

    if not request.phone.strip():
        raise HTTPException(
            status_code=400,
            detail=(
                "Trusted person's phone number "
                "is required."
            ),
        )

    if not request.relationship.strip():
        raise HTTPException(
            status_code=400,
            detail="Relationship is required.",
        )

    if request.escalation_seconds <= 0:
        raise HTTPException(
            status_code=400,
            detail=(
                "Escalation delay must be "
                "greater than zero."
            ),
        )

    # -----------------------------------------------------
    # DRIVEGUARD EMERGENCY ROUTING
    # -----------------------------------------------------
    #
    # DriveGuard currently routes emergency
    # notifications to the Fleet Admin Dashboard.
    #
    # No SMS, phone call, or Exotel service is used.
    #

    if request.alert_method != "admin_dashboard":
        raise HTTPException(
            status_code=400,
            detail=(
                "DriveGuard emergency alerts must "
                "use the Admin Dashboard."
            ),
        )

    # =====================================================
    # VERIFY DRIVER ACCOUNT
    # =====================================================

    from app.database.models import User

    user = (
        db.query(User)
        .filter(
            User.id == request.user_id
        )
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="Driver account not found.",
        )

    # =====================================================
    # TRUSTED CONTACT
    # =====================================================

    contact = (
        db.query(TrustedContact)
        .filter(
            TrustedContact.user_id
            == request.user_id
        )
        .first()
    )

    if contact is None:
        contact = TrustedContact(
            user_id=request.user_id,
            name=request.name.strip(),
            phone=request.phone.strip(),
            contact_relationship=(
                request.relationship.strip()
            ),
            enabled=request.enabled,
        )

        db.add(contact)

    else:
        contact.name = request.name.strip()

        contact.phone = request.phone.strip()

        contact.contact_relationship = (
            request.relationship.strip()
        )

        contact.enabled = request.enabled

    # =====================================================
    # SAFETY SETTINGS
    # =====================================================

    settings = (
        db.query(SafetySettings)
        .filter(
            SafetySettings.user_id
            == request.user_id
        )
        .first()
    )

    if settings is None:
        settings = SafetySettings(
            user_id=request.user_id,
            escalation_seconds=(
                request.escalation_seconds
            ),
            alert_method="admin_dashboard",
        )

        db.add(settings)

    else:
        settings.escalation_seconds = (
            request.escalation_seconds
        )

        settings.alert_method = (
            "admin_dashboard"
        )

    # =====================================================
    # SAVE
    # =====================================================

    db.commit()

    db.refresh(contact)
    db.refresh(settings)

    return {
        "contact_id": contact.id,
        "user_id": request.user_id,
        "name": contact.name,
        "phone": contact.phone,
        "relationship": (
            contact.contact_relationship
        ),
        "enabled": contact.enabled,
        "escalation_seconds": (
            settings.escalation_seconds
        ),
        "alert_method": settings.alert_method,
        "message": (
            "Fleet Admin emergency routing "
            "saved successfully."
        ),
    }


# =========================================================
# GET SAVED TRUSTED PERSON + SAFETY SETTINGS
# =========================================================


@router.get(
    "/{user_id}",
    response_model=TrustedPersonConfigResponse,
)
def get_trusted_person_config(
    user_id: int,
    db: Session = Depends(get_db),
):
    if user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid driver user ID.",
        )

    contact = (
        db.query(TrustedContact)
        .filter(
            TrustedContact.user_id == user_id
        )
        .first()
    )

    if contact is None:
        raise HTTPException(
            status_code=404,
            detail=(
                "Fleet Admin emergency contact "
                "has not been configured."
            ),
        )

    settings = (
        db.query(SafetySettings)
        .filter(
            SafetySettings.user_id == user_id
        )
        .first()
    )

    if settings is None:
        raise HTTPException(
            status_code=404,
            detail=(
                "Emergency safety settings "
                "have not been configured."
            ),
        )

    return {
        "contact_id": contact.id,
        "user_id": user_id,
        "name": contact.name,
        "phone": contact.phone,
        "relationship": (
            contact.contact_relationship
        ),
        "enabled": contact.enabled,
        "escalation_seconds": (
            settings.escalation_seconds
        ),
        "alert_method": (
            settings.alert_method
        ),
    }