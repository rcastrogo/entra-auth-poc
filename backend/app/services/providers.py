"""Despacha la verificación del ID token según el proveedor."""

from app.services import entra, google
from app.services.claims import ExternalClaims
from app.services.errors import BadRequestError


def verify(provider: str, id_token: str) -> ExternalClaims:
    if provider == "entra":
        return entra.verify_id_token(id_token)
    if provider == "google":
        return google.verify_id_token(id_token)
    raise BadRequestError(f"Proveedor no soportado: {provider}", "PROVIDER_NOT_SUPPORTED")
