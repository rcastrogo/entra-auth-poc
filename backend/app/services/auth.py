"""Autenticación: login local, login con Entra/Google y provisión JIT."""

import psycopg.errors

from config import settings
from app.db import identities as identities_db
from app.db import roles as roles_db
from app.db import users as users_db
from app.db.connection import connect
from app.services import passwords, providers, tokens
from app.services.claims import ExternalClaims
from app.services.errors import AppError, ConflictError, ForbiddenError, UnauthorizedError


def login_local(username: str, password: str) -> dict:
    record = users_db.get_login_record(username)
    if record is None:
        passwords.dummy_verify(password)  # mismo coste que un login real
        raise UnauthorizedError("Credenciales incorrectas", "INVALID_CREDENTIALS")
    if not passwords.verify_password(password, record["password_hash"]) or not record["is_active"]:
        raise UnauthorizedError("Credenciales incorrectas", "INVALID_CREDENTIALS")
    users_db.touch_login(record["id"])
    return _session(users_db.get_user(record["id"]), "local")


def login_external(provider: str, id_token: str) -> dict:
    """Login con un ID token de Entra ('entra') o Google ('google'). Aplica JIT si no hay vínculo."""
    claims = providers.verify(provider, id_token)

    with connect() as conn:  # una sola transacción: búsqueda + (opcional) alta JIT + último login
        identity = identities_db.find_external(claims.provider, claims.tenant_id, claims.subject_id, conn=conn)
        if identity is None:
            if not settings.JIT_ENABLED:
                raise ForbiddenError(
                    "Cuenta no vinculada y la provisión automática está desactivada", "ACCOUNT_NOT_LINKED"
                )
            identity = _provision_jit(conn, claims)

        user = users_db.get_user(identity["user_id"], conn=conn)
        if user is None or not user["is_active"]:
            raise ForbiddenError("Usuario desactivado", "USER_DISABLED")

        identities_db.touch_login(identity["id"], conn=conn)
        users_db.touch_login(user["id"], conn=conn)
    return _session(user, claims.provider)


def _provision_jit(conn, claims: ExternalClaims) -> dict:
    if not claims.email:
        raise ForbiddenError("El token de Entra no incluye un email utilizable", "EMAIL_MISSING")

    # Nunca se vincula automáticamente a un usuario existente por email (evita
    # toma de cuentas): lo enlaza un admin o el propio usuario desde su sesión.
    if users_db.value_in_use([claims.email], conn=conn):
        raise ConflictError(
            "Ya existe un usuario con ese email; solicita a un administrador que vincule la cuenta",
            "ACCOUNT_LINK_REQUIRED",
        )

    role = roles_db.get_role_by_code(settings.JIT_DEFAULT_ROLE, conn=conn)
    if role is None:
        raise AppError(500, "JIT_ROLE_MISSING", "El rol por defecto de JIT no existe")

    try:
        with conn.transaction():  # SAVEPOINT: tolera dos primeros logins simultáneos
            user = users_db.create_user(
                claims.email, claims.email, claims.name, None, False, role["id"], conn=conn
            )
            return identities_db.create_identity(
                user["id"], claims.provider, claims.tenant_id, claims.subject_id, claims.email, conn=conn
            )
    except psycopg.errors.UniqueViolation:
        existing = identities_db.find_external(claims.provider, claims.tenant_id, claims.subject_id, conn=conn)
        if existing:
            return existing
        raise ConflictError("No se pudo provisionar el usuario; reintenta", "JIT_CONFLICT")


def _session(user: dict, provider: str) -> dict:
    token, _ = tokens.issue_session_token(user["id"], provider)
    return {"token": token, "user": {**user, "provider": provider}}
