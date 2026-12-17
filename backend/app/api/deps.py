"""Dependencias de seguridad reutilizables por cualquier router.

Uso en un router existente (p. ej. para protegerlo entero):
    api.include_router(targets_router, dependencies=authenticated)
"""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.db import users as users_db
from app.services.errors import ForbiddenError, UnauthorizedError
from app.services.tokens import verify_session_token

_bearer = HTTPBearer(auto_error=False)


def current_user_allow_pending(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> dict:
    """Usuario autenticado, incluso si todavía debe cambiar su contraseña."""
    if creds is None:
        raise UnauthorizedError("Falta el token de autenticación")
    user_id, provider = verify_session_token(creds.credentials)
    user = users_db.get_user(user_id)
    if user is None or not user["is_active"]:
        raise UnauthorizedError("Sesión no válida")
    return {**user, "provider": provider}  # provider = cómo se autenticó ESTA sesión


def current_user(user: Annotated[dict, Depends(current_user_allow_pending)]) -> dict:
    if user["must_change_password"]:
        raise ForbiddenError("Debes cambiar tu contraseña antes de continuar", "PASSWORD_CHANGE_REQUIRED")
    return user


def require_admin(user: Annotated[dict, Depends(current_user)]) -> dict:
    if user["role_code"] != "ADMIN":
        raise ForbiddenError("Se requiere rol ADMIN")
    return user


def self_or_admin(user_id: int, user: Annotated[dict, Depends(current_user)]) -> dict:
    if user["id"] != user_id and user["role_code"] != "ADMIN":
        raise ForbiddenError("No tienes permisos sobre este usuario")
    return user


CurrentUser = Annotated[dict, Depends(current_user)]
PendingUser = Annotated[dict, Depends(current_user_allow_pending)]
Admin = Annotated[dict, Depends(require_admin)]
SelfOrAdmin = Annotated[dict, Depends(self_or_admin)]

# Para `include_router(..., dependencies=...)`
authenticated = [Depends(current_user)]
admin_only = [Depends(require_admin)]
