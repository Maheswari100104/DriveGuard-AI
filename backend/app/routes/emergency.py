
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import (
    EmergencyEvent,
    User,
    DriverProfile,
    TransportOrganization,
)


router = APIRouter()


# =============================================================
# ALERT METHOD
# =============================================================

AlertMethod = Literal["admin_dashboard"]


# =============================================================
# EMERGENCY REQUEST
# =============================================================

class EmergencyRequest(BaseModel):
    user_id: int
    contact_id: int | None = None
    contact_name: str | None = None
    contact_phone: str | None = None
    driver_name: str = "DriveGuard User"
    reason: str = "Prolonged drowsiness detected"
    alert_method: AlertMethod = "admin_dashboard"
    latitude: float | None = None
    longitude: float | None = None


# =============================================================
# RESOLVE REQUEST
# =============================================================

class EmergencyResolveRequest(BaseModel):
    user_id: int


# =============================================================
# GOOGLE MAPS LOCATION LINK
# =============================================================

def create_location_link(
    latitude: float | None,
    longitude: float | None,
) -> str | None:
    if latitude is None or longitude is None:
        return None

    return f"https://www.google.com/maps?q={latitude},{longitude}"


# =============================================================
# EVENT SERIALIZER
# =============================================================

def serialize_emergency_event(
    event: EmergencyEvent,
    db: Session,
):
    """Convert an emergency database record into a response."""

    user = (
        db.query(User)
        .filter(User.id == event.user_id)
        .first()
    )

    driver_name = "DriveGuard Driver"
    driver_email = ""
    driver_phone = ""
    driver_type = ""
    vehicle_name = ""
    vehicle_registration = ""

    if user:
        driver_email = user.email or ""

        profile = getattr(user, "profile", None)

        if profile:
            driver_name = (
                getattr(profile, "full_name", None)
                or driver_name
            )
            driver_phone = getattr(profile, "phone", None) or ""
            driver_type = getattr(profile, "driver_type", None) or ""
            vehicle_name = getattr(profile, "vehicle", None) or ""
            vehicle_registration = (
                getattr(profile, "vehicle_registration", None) or ""
            )

    return {
        "id": event.id,
        "user_id": event.user_id,
        "driver": {
            "name": driver_name,
            "email": driver_email,
            "phone": driver_phone,
            "driver_type": driver_type,
        },
        "vehicle": {
            "name": vehicle_name,
            "registration": vehicle_registration,
        },
        "contact_id": event.contact_id,
        "reason": event.reason,
        "message": event.reason,
        "alert_method": event.alert_method,
        "status": event.status,
        "location": {
            "latitude": event.latitude,
            "longitude": event.longitude,
            "maps_url": create_location_link(
                event.latitude,
                event.longitude,
            ),
        },
        "created_at": (
            event.created_at.isoformat()
            if event.created_at
            else None
        ),
    }


# =============================================================
# EMERGENCY ESCALATION
# POST /emergency/escalate
# =============================================================

@router.post("/escalate")
async def escalate_emergency(
    request: EmergencyRequest,
    db: Session = Depends(get_db),
):
    """Save an emergency alert for the Admin Dashboard."""

    print("\n" + "=" * 60)
    print("DRIVEGUARD ADMIN DASHBOARD EMERGENCY ALERT")
    print("=" * 60)
    print(f"User ID      : {request.user_id}")
    print(f"Driver       : {request.driver_name}")
    print(f"Reason       : {request.reason}")
    print(f"Latitude     : {request.latitude}")
    print(f"Longitude    : {request.longitude}")
    print("Alert target : ADMIN DASHBOARD ONLY")
    print("Communication: NO SMS / NO CALL")

    # 1. Verify that the driver account exists.
    user = (
        db.query(User)
        .filter(User.id == request.user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Driver user not found.",
        )

    # 2. Create a location link if coordinates are available.
    location_link = create_location_link(
        latitude=request.latitude,
        longitude=request.longitude,
    )

    print(f"Location link: {location_link or 'Unavailable'}")

    # 3. Create the emergency event.
    emergency_event = EmergencyEvent(
        user_id=request.user_id,
        contact_id=None,
        reason=request.reason,
        alert_method="admin_dashboard",
        status="active",
        latitude=request.latitude,
        longitude=request.longitude,
    )

    # 4. Save the event to the database.
    try:
        db.add(emergency_event)
        db.commit()
        db.refresh(emergency_event)

    except Exception as error:
        db.rollback()

        print("Failed to save emergency event:", error)

        raise HTTPException(
            status_code=500,
            detail="Emergency event could not be saved.",
        )

    # 5. Confirm successful storage in the terminal.
    print(f"Emergency event saved: {emergency_event.id}")
    print(f"Emergency event status: {emergency_event.status}")
    print("Admin Dashboard can retrieve this event.")
    print("No SMS was sent.")
    print("No phone call was made.")
    print("=" * 60 + "\n")

    # 6. Return a real JSON response to the frontend.
    return {
        "success": True,
        "mode": "admin_dashboard",
        "message": "Emergency alert recorded for the Admin Dashboard.",
        "location": {
            "latitude": emergency_event.latitude,
            "longitude": emergency_event.longitude,
            "maps_url": location_link,
        },
        "communication": {
            "sent": False,
            "method": "admin_dashboard",
            "sms": False,
            "call": False,
        },
        "event": {
            "id": emergency_event.id,
            "status": emergency_event.status,
            "saved": True,
        },
    }


# =============================================================
# ADMIN — DELETE EMERGENCY EVENT
# DELETE /emergency/admin/events/{event_id}
# =============================================================

@router.delete("/admin/events/{event_id}")
def delete_admin_emergency_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    """Delete an emergency alert."""

    event = (
        db.query(EmergencyEvent)
        .filter(EmergencyEvent.id == event_id)
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Emergency alert not found.",
        )

    db.delete(event)
    db.commit()

    print(f"DriveGuard Admin: Emergency alert {event_id} deleted.")

    return {
        "success": True,
        "message": "Emergency alert deleted successfully.",
        "event_id": event_id,
    }


# =============================================================
# RESOLVE EMERGENCY
# POST /emergency/resolve/{user_id}
# =============================================================

@router.post("/resolve/{user_id}")
def resolve_emergency(
    user_id: int,
    db: Session = Depends(get_db),
):
    """
    Resolve the latest active emergency for a driver.
    This endpoint does not automatically resolve alerts
    based on AI recovery detection.
    """

    print("\n" + "=" * 60)
    print("DRIVEGUARD EMERGENCY RECOVERY")
    print(f"Recovering driver user ID: {user_id}")

    active_statuses = [
        "success",
        "partial",
        "pending",
        "active",
    ]

    event = (
        db.query(EmergencyEvent)
        .filter(
            EmergencyEvent.user_id == user_id,
            EmergencyEvent.status.in_(active_statuses),
        )
        .order_by(EmergencyEvent.created_at.desc())
        .first()
    )

    if not event:
        print("No active emergency event found.")
        print("=" * 60 + "\n")

        return {
            "success": True,
            "resolved": False,
            "message": "No active emergency event found.",
            "event": None,
        }

    event.status = "resolved"
    db.commit()
    db.refresh(event)

    print(f"Emergency event {event.id} marked as RESOLVED.")
    print("=" * 60 + "\n")

    return {
        "success": True,
        "resolved": True,
        "message": "Emergency alert resolved successfully.",
        "event": {
            "id": event.id,
            "user_id": event.user_id,
            "status": event.status,
            "created_at": (
                event.created_at.isoformat()
                if event.created_at
                else None
            ),
        },
    }


# =============================================================
# ADMIN — RESOLVE A SPECIFIC EMERGENCY EVENT
# POST /emergency/admin/events/{event_id}/resolve
# =============================================================

@router.post("/admin/events/{event_id}/resolve")
def resolve_admin_emergency_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    """Mark a specific emergency event as resolved."""

    event = (
        db.query(EmergencyEvent)
        .filter(EmergencyEvent.id == event_id)
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Emergency alert not found.",
        )

    if event.status and event.status.lower() == "resolved":
        return {
            "success": True,
            "message": "This alert is already resolved.",
            "event_id": event.id,
            "status": event.status,
        }

    event.status = "resolved"

    try:
        db.commit()
        db.refresh(event)
    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not resolve emergency alert.",
        ) from error

    return {
        "success": True,
        "message": "Emergency alert resolved successfully.",
        "event_id": event.id,
        "status": event.status,
    }

# =============================================================
# GET DRIVER EMERGENCY EVENTS
# GET /emergency/events/{user_id}
# =============================================================

@router.get("/events/{user_id}")
def get_emergency_events(
    user_id: int,
    db: Session = Depends(get_db),
):
    """Return emergency events belonging to one driver."""

    events = (
        db.query(EmergencyEvent)
        .filter(EmergencyEvent.user_id == user_id)
        .order_by(EmergencyEvent.created_at.desc())
        .all()
    )

    return {
        "user_id": user_id,
        "count": len(events),
        "events": [
            serialize_emergency_event(event, db)
            for event in events
        ],
    }


## =============================================================
# ADMIN — GET EMERGENCY EVENTS
# GET /emergency/admin/events?admin_user_id=6
# =============================================================

@router.get("/admin/events")
def get_admin_emergency_events(
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """Return emergency alerts for drivers in this admin's organization."""

    # 1. Find the organization owned by this admin.
    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.admin_user_id == admin_user_id
        )
        .first()
    )

    if not organization:
        return {
            "admin_user_id": admin_user_id,
            "organization_id": None,
            "count": 0,
            "events": [],
            "message": "No transport organization is linked to this admin.",
        }

    # 2. Find drivers assigned to the organization.
    driver_rows = (
        db.query(DriverProfile.user_id)
        .filter(
            DriverProfile.organization_id == organization.id
        )
        .all()
    )

    driver_user_ids = [user_id for (user_id,) in driver_rows]

    # 3. Return an empty list if no drivers are assigned.
    if not driver_user_ids:
        return {
            "admin_user_id": admin_user_id,
            "organization_id": organization.id,
            "count": 0,
            "events": [],
            "message": "No drivers are assigned to this organization.",
        }

    # 4. Fetch alerts for those drivers.
    events = (
        db.query(EmergencyEvent)
        .filter(
            EmergencyEvent.user_id.in_(driver_user_ids)
        )
        .order_by(EmergencyEvent.created_at.desc())
        .all()
    )

    return {
        "admin_user_id": admin_user_id,
        "organization_id": organization.id,
        "count": len(events),
        "events": [
            serialize_emergency_event(event, db)
            for event in events
        ],
    }