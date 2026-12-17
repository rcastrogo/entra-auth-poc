"""Validación de ID tokens de Microsoft Entra ID."""

import jwt
from jwt import PyJWKClient

from config import settings
from app.services.claims import ExternalClaims
from app.services.errors import AppError, ForbiddenError, UnauthorizedError

# Las claves de firma de Entra son comunes a todos los tenants.
_JWKS_URL = "https://login.microsoftonline.com/common/discovery/v2.0/keys"
_jwks: PyJWKClient | None = None


def _client() -> PyJWKClient:
    global _jwks
    if _jwks is None:
        _jwks = PyJWKClient(_JWKS_URL, cache_keys=True, lifespan=3600, timeout=10)
    return _jwks

def is_tenant_allowed(tenant_id: str) -> bool:
    clean_id = (tenant_id or "").strip().lower()
    if not clean_id:
        return False

    raw = settings.ENTRA_ALLOWED_TENANTS
    items = raw.split(",") if isinstance(raw, str) else raw
    allowed = {item.strip().lower() for item in items if item and item.strip()}
    return clean_id in allowed


def verify_id_token(id_token: str) -> ExternalClaims:
    if not settings.entra_enabled:
        raise AppError(503, "ENTRA_NOT_CONFIGURED", "Entra ID no está configurado en el backend")

    # 1) `tid` sin verificar firma, solo para filtrar por tenants permitidos.
    try:
        unverified = jwt.decode(id_token, options={"verify_signature": False})
    except jwt.PyJWTError:
        raise UnauthorizedError("Token de Entra inválido")
    tid = str(unverified.get("tid", "")).lower()
    if not tid or not is_tenant_allowed(tid):
        raise ForbiddenError("Tenant no permitido", "TENANT_NOT_ALLOWED")

    # 2) Verificación completa: firma (JWKS), iss, aud, exp.
    try:
        key = _client().get_signing_key_from_jwt(id_token).key
        claims = jwt.decode(
            id_token,
            key,
            algorithms=["RS256"],
            audience=settings.ENTRA_CLIENT_ID,
            issuer=f"https://login.microsoftonline.com/{tid}/v2.0",
            leeway=10,  # tolerancia por pequeños desajustes de reloj
            options={"require": ["exp", "iat", "iss", "aud"]},
        )
    except jwt.PyJWTError:
        raise UnauthorizedError("Token de Entra inválido o caducado")

    oid = claims.get("oid")
    if not oid:
        raise UnauthorizedError("El token no contiene el claim 'oid'")
    email = claims.get("email") or claims.get("preferred_username")
    return ExternalClaims(
        provider="entra",
        tenant_id=tid,
        subject_id=str(oid),
        email=str(email).lower() if email and "@" in str(email) else None,
        name=claims.get("name"),
    )
