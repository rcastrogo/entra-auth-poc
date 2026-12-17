"""Demo de autorización por rol (/api/admin)."""

from fastapi import APIRouter

from app.api.deps import Admin

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/ping")
def admin_ping(user: Admin):
    name = user["display_name"] or user["username"]
    return {"message": f"Hola {name}, tienes rol admin ✅"}
