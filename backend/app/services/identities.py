"""Lógica de negocio de identidades externas (vinculación / desvinculación)."""

import psycopg.errors

from app.db import identities as identities_db
from app.db import users as users_db
from app.services import entra, providers
from app.services.errors import BadRequestError, ConflictError, NotFoundError

_ALREADY_LINKED = "Esa identidad ya está vinculada a un usuario"


def list_for_user(user_id: int):
    if users_db.get_user(user_id) is None:
        raise NotFoundError("Usuario no encontrado")
    return identities_db.list_for_user(user_id)


def link_manual(user_id: int, provider: str, tenant_id: str, subject_id: str, email_snapshot: str | None):
    """Pre-provisión: un administrador enlaza una identidad externa conocida."""
    if users_db.get_user(user_id) is None:
        raise NotFoundError("Usuario no encontrado")
    if provider == "entra" and not entra.is_tenant_allowed(tenant_id):
        raise BadRequestError("El tenant no está en ENTRA_ALLOWED_TENANTS", "TENANT_NOT_ALLOWED")
    return _create(user_id, provider, tenant_id, subject_id, email_snapshot)


def link_self(user: dict, provider: str, id_token: str):
    """El propio usuario (ya autenticado) demuestra que controla la cuenta externa."""
    claims = providers.verify(provider, id_token)
    return _create(user["id"], claims.provider, claims.tenant_id, claims.subject_id, claims.email)


def unlink(user_id: int, identity_id: int) -> None:
    user = users_db.get_user(user_id)
    if user is None:
        raise NotFoundError("Usuario no encontrado")
    identity = identities_db.get_identity(identity_id)
    if identity is None or identity["user_id"] != user_id:
        raise NotFoundError("Identidad no encontrada")
    remaining = len(identities_db.list_for_user(user_id)) - 1
    if not user["has_password"] and remaining < 1:
        raise ConflictError("Es el único método de acceso del usuario; asigna antes una contraseña", "LAST_LOGIN_METHOD")
    identities_db.delete_identity(identity_id)


def _create(user_id: int, provider: str, tenant_id: str, subject_id: str, email: str | None):
    if identities_db.find_external(provider, tenant_id, subject_id):
        raise ConflictError(_ALREADY_LINKED, "IDENTITY_ALREADY_LINKED")
    try:
        return identities_db.create_identity(user_id, provider, tenant_id, subject_id, email)
    except psycopg.errors.UniqueViolation:
        raise ConflictError(_ALREADY_LINKED, "IDENTITY_ALREADY_LINKED")
