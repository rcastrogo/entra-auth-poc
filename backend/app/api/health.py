"""Estado de la API y de los proveedores de login configurados (/api/health)."""

from fastapi import APIRouter

from config import settings

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health():
    return {
        "status": "ok",
        "entraEnabled": settings.entra_enabled,
        "googleEnabled": settings.google_enabled,
    }
