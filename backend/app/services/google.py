"""Validación de ID tokens de Google (Google Identity Services)."""

import jwt
from jwt import PyJWKClient

from config import settings
from app.services.claims import ExternalClaims
from app.services.errors import AppError, ForbiddenError, UnauthorizedError

_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
_jwks: PyJWKClient | None = None


def _client() -> PyJWKClient:
    global _jwks
    if _jwks is None:
        _jwks = PyJWKClient(_JWKS_URL, cache_keys=True, lifespan=3600, timeout=10)
    return _jwks


def verify_id_token(id_token: str) -> ExternalClaims:
    if not settings.google_enabled:
        raise AppError(503, "GOOGLE_NOT_CONFIGURED", "Google no está configurado en el backend")

    # 1) Firma, caducidad, audiencia (NUESTRO client id) y emisor.
    try:
        key = _client().get_signing_key_from_jwt(id_token).key
        claims = jwt.decode(
            id_token,
            key,
            algorithms=["RS256"],
            audience=settings.GOOGLE_CLIENT_ID,
            issuer=_ISSUERS,
            leeway=10,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.PyJWTError:
        raise UnauthorizedError("Token de Google inválido o caducado")

    # 2) Comprobaciones propias de Google.
    if not claims.get("email_verified"):
        raise UnauthorizedError("El email de la cuenta de Google no está verificado", "EMAIL_NOT_VERIFIED")
    domain = settings.GOOGLE_ALLOWED_DOMAIN
    if domain and claims.get("hd") != domain:
        raise ForbiddenError("Dominio de Google no permitido", "DOMAIN_NOT_ALLOWED")

    # 3) Se identifica por 'sub' (inmutable), nunca por email.
    email = claims.get("email")
    return ExternalClaims(
        provider="google",
        tenant_id="",
        subject_id=str(claims["sub"]),
        email=str(email).lower() if email and "@" in str(email) else None,
        name=claims.get("name"),
    )
