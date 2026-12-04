from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# =========================================================
# DATABASE MODEL REGISTRATION
# =========================================================

from app.database import models
from app.database.init_db import initialize_database


# =========================================================
# ROUTERS
# =========================================================

from app.routes.camera import router as camera_router
from app.routes.emergency import router as emergency_router
from app.routes.auth import router as auth_router
from app.routes.admin import router as admin_router
from app.routes.profile import router as profile_router
from app.routes.trusted_person import router as trusted_person_router
from app.routes.health import router as health_router
from app.routes.license import router as license_router
from app.routes import license
# Transport / Organization / Vehicle
from app.routes.transport import router as transport_router
from app.routes.tasks import router as tasks_router

# =========================================================
# APPLICATION
# =========================================================

app = FastAPI(
    title="DriveGuard AI",
    description="AI-powered driver monitoring system",
    version="1.0.0",
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# =========================================================
# CAMERA
# =========================================================

app.include_router(
    camera_router,
    prefix="/camera",
    tags=["Camera"],
)


# =========================================================
# EMERGENCY
# =========================================================

app.include_router(
    emergency_router,
    prefix="/emergency",
    tags=["Emergency"],
)

app.include_router(license.router)
# =========================================================
# DRIVER AUTHENTICATION
# =========================================================

app.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"],
)


# =========================================================
# ADMIN / FLEET AUTHENTICATION
# =========================================================

app.include_router(
    admin_router,
    prefix="/admin",
    tags=["Admin"],
)


# =========================================================
# DRIVER PROFILE
# =========================================================

app.include_router(
    profile_router,
    prefix="/profile",
    tags=["Driver Profile"],
)


# =========================================================
# TRUSTED PERSON
# =========================================================

app.include_router(
    trusted_person_router,
    prefix="/trusted-person",
    tags=["Trusted Person"],
)

# =========================================================
# DRIVER TASKS / SAVARI
# =========================================================

app.include_router(
    tasks_router,
    prefix="/tasks",
    tags=["Driver Tasks"],
)
# =========================================================
# DRIVER HEALTH MONITORING
# =========================================================

app.include_router(
    health_router,
    prefix="/health",
    tags=["Driver Health"],
)

# =========================================================
# DRIVING LICENSE
# =========================================================

app.include_router(
    license_router,
)


# =========================================================
# TRANSPORT ORGANIZATION
# =========================================================
#
# Handles:
#
# GET  /transport/organizations
# POST /transport/organizations/seed
# POST /transport/assign
# GET  /transport/my-organization/{user_id}
#
# Vehicle endpoints will also be added here.
#
# =========================================================

app.include_router(
    transport_router,
)


# =========================================================
# ROOT
# =========================================================

@app.get("/")
def root():
    return {
        "message": "DriveGuard AI Backend is running 🚗🤖"
    }


# =========================================================
# BACKEND HEALTH CHECK
# =========================================================

@app.get("/health-status")
def health_check():
    return {
        "status": "healthy",
        "service": "DriveGuard AI",
    }

    
@app.on_event("startup")
def startup_database():
    initialize_database()
