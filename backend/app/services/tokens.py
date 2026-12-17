"""JWT de sesión propio de la API (HS256)."""

import time

import jwt

from config import settings
from app.services.errors import AppError, UnauthorizedError

_ISS = "entra-auth-poc"


def issue_session_token(user_id: int, provider: str = "local") -> tuple[str, int]:
    if len(settings.SESSION_JWT_SECRET) < 32:
        raise AppError(500, "CONFIG_ERROR", "SESSION_JWT_SECRET debe tener al menos 32 caracteres")
    now = int(time.time())
    ttl = settings.SESSION_TTL_SECONDS
    payload = {"sub": str(user_id), "prv": provider, "iss": _ISS, "iat": now, "exp": now + ttl}
    return jwt.encode(payload, settings.SESSION_JWT_SECRET, algorithm="HS256"), ttl


def verify_session_token(token: str) -> tuple[int, str]:
    try:
        payload = jwt.decode(
            token,
            settings.SESSION_JWT_SECRET,
            algorithms=["HS256"],
            issuer=_ISS,
            options={"require": ["exp", "iat", "sub", "iss"]},
        )
        return int(payload["sub"]), str(payload.get("prv", "local"))
    except (jwt.PyJWTError, ValueError):
        raise UnauthorizedError("Token de sesión inválido o caducado")
