from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import DriverTask, User


router = APIRouter()


# =========================================================
# REQUEST SCHEMAS
# =========================================================

class TaskCreateRequest(BaseModel):
    admin_user_id: int
    user_id: int
    title: str = Field(min_length=2, max_length=200)
    description: str = ""
    pickup_location: str = Field(min_length=1, max_length=300)
    destination: str = Field(min_length=1, max_length=300)
    scheduled_at: datetime


class TaskStatusRequest(BaseModel):
    status: str


# =========================================================
# RESPONSE SCHEMA
# =========================================================

class TaskResponse(BaseModel):
    id: int
    user_id: int
    assigned_by: int
    title: str
    description: str
    pickup_location: str
    destination: str
    scheduled_at: datetime
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# =========================================================
# ADMIN: ASSIGN A TASK TO A DRIVER
# =========================================================

@router.post("/", response_model=TaskResponse)
def assign_task(
    request: TaskCreateRequest,
    db: Session = Depends(get_db),
):
    admin = db.query(User).filter(
        User.id == request.admin_user_id
    ).first()

    if admin is None:
        raise HTTPException(
            status_code=404,
            detail="Admin account not found.",
        )

    driver = db.query(User).filter(
        User.id == request.user_id
    ).first()

    if driver is None:
        raise HTTPException(
            status_code=404,
            detail="Driver account not found.",
        )

    title = request.title.strip()
    pickup = request.pickup_location.strip()
    destination = request.destination.strip()

    if not title or not pickup or not destination:
        raise HTTPException(
            status_code=400,
            detail="Title, pickup location and destination are required.",
        )

    if request.scheduled_at.replace(tzinfo=None) < datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Scheduled trip time must be in the future.",
        )

    task = DriverTask(
        user_id=request.user_id,
        assigned_by=request.admin_user_id,
        title=title,
        description=request.description.strip(),
        pickup_location=pickup,
        destination=destination,
        scheduled_at=request.scheduled_at,
        status="assigned",
    )

    try:
        db.add(task)
        db.commit()
        db.refresh(task)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to assign task.",
        )

    return task


# =========================================================
# DRIVER: VIEW ASSIGNED TASKS
# =========================================================

@router.get("/driver/{user_id}", response_model=list[TaskResponse])
def get_driver_tasks(
    user_id: int,
    db: Session = Depends(get_db),
):
    driver = db.query(User).filter(
        User.id == user_id
    ).first()

    if driver is None:
        raise HTTPException(
            status_code=404,
            detail="Driver account not found.",
        )

    return (
        db.query(DriverTask)
        .filter(DriverTask.user_id == user_id)
        .order_by(DriverTask.scheduled_at.asc())
        .all()
    )


# =========================================================
# ADMIN: VIEW TASKS ASSIGNED BY ADMIN
# =========================================================

@router.get("/admin/{admin_user_id}", response_model=list[TaskResponse])
def get_admin_tasks(
    admin_user_id: int,
    db: Session = Depends(get_db),
):
    admin = db.query(User).filter(
        User.id == admin_user_id
    ).first()

    if admin is None:
        raise HTTPException(
            status_code=404,
            detail="Admin account not found.",
        )

    return (
        db.query(DriverTask)
        .filter(DriverTask.assigned_by == admin_user_id)
        .order_by(DriverTask.created_at.desc())
        .all()
    )


# =========================================================
# DRIVER: ACKNOWLEDGE OR COMPLETE TASK
# =========================================================

@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    request: TaskStatusRequest,
    db: Session = Depends(get_db),
):
    allowed_statuses = {
        "acknowledged",
        "in_progress",
        "completed",
    }

    new_status = request.status.strip().lower()

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid task status. Allowed statuses are: "
                "acknowledged, in_progress, completed."
            ),
        )

    task = db.query(DriverTask).filter(
        DriverTask.id == task_id
    ).first()

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found.",
        )

    current_status = (task.status or "assigned").lower()

    if current_status == "completed":
        raise HTTPException(
            status_code=400,
            detail="This task has already been completed.",
        )

    valid_transitions = {
        "assigned": {"acknowledged"},
        "acknowledged": {"in_progress", "completed"},
        "in_progress": {"completed"},
    }

    if new_status not in valid_transitions.get(current_status, set()):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change task status from "
                f"'{current_status}' to '{new_status}'."
            ),
        )

    task.status = new_status

    try:
        db.commit()
        db.refresh(task)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update task status.",
        )

    return task