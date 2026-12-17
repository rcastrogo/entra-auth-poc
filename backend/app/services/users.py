"""Lógica de negocio de usuarios (alta local, edición, contraseñas)."""

import psycopg.errors

from config import settings
from app.db import roles as roles_db
from app.db import users as users_db
from app.services import passwords
from app.services.errors import BadRequestError, ConflictError, NotFoundError, UnauthorizedError, ForbiddenError, PasswordTooWeakError


def list_users(limit: int, offset: int):
    return users_db.list_users(limit, offset), users_db.count_users()


def get_user(user_id: int):
    user = users_db.get_user(user_id)
    if user is None:
        raise NotFoundError("Usuario no encontrado")
    return user


def _resolve_role(role_id: int | None, role_code: str | None):
    if role_id is not None:
        role = roles_db.get_role(role_id)
    else:
        role = roles_db.get_role_by_code(role_code or settings.JIT_DEFAULT_ROLE)
    if role is None:
        raise BadRequestError("El rol indicado no existe", "ROLE_NOT_FOUND")
    return role


def _ensure_not_last_admin() -> None:
    if users_db.count_active_admins() <= 1:
        raise ConflictError("Debe quedar al menos un administrador activo", "LAST_ADMIN")

def _ensure_password_strength(password: str) -> None:
    if not passwords.is_strong(password):
        raise PasswordTooWeakError("La contraseña es demasiado débil")

def create_user(
    username: str,
    email: str,
    display_name: str | None,
    password: str,
    role_id: int | None,
    role_code: str | None,
    must_change_password: bool,
):
    """Alta de usuario local (usuario + contraseña)."""
    username, email = username.strip().lower(), email.strip().lower()
    if users_db.value_in_use([username, email]):
        raise ConflictError("El usuario o el email ya existen")
    _ensure_password_strength(password)
    role = _resolve_role(role_id, role_code)
    try:
        return users_db.create_user(
            username, email, display_name, passwords.hash_password(password), must_change_password, role["id"]
        )
    except psycopg.errors.UniqueViolation:  # alta simultánea
        raise ConflictError("El usuario o el email ya existen")


def update_user(user_id: int, fields: dict, actor: dict):
    """`fields` contiene solo lo que el cliente envió (email, display_name, role_id, is_active)."""
    user = get_user(user_id)
    is_admin = actor.get("role_code") == "ADMIN"
    is_self = user["id"] == actor["id"]

    if not is_admin and not is_self:
        raise ForbiddenError("No tienes permisos para modificar este usuario")

    if not is_admin and ("role_id" in fields or "is_active" in fields):
        raise ForbiddenError("No puedes modificar tu rol ni el estado de tu cuenta")

    changes: dict = {}

    if fields.get("email") is not None:
        email = fields["email"].strip().lower()
        if users_db.value_in_use([email], exclude_id=user_id):
            raise ConflictError("El email ya está en uso")
        changes["email"] = email

    if "display_name" in fields:
        changes["display_name"] = fields["display_name"]

    new_role = _resolve_role(fields["role_id"], None) if fields.get("role_id") is not None else None
    is_admin_active = user["role_code"] == "ADMIN" and user["is_active"]
    deactivating = fields.get("is_active") is False and user["is_active"]
    demoting = new_role is not None and user["role_code"] == "ADMIN" and new_role["code"] != "ADMIN"

    if deactivating and is_self:
        raise ConflictError("No puedes desactivar tu propia cuenta")
    if (deactivating or demoting) and is_admin_active:
        _ensure_not_last_admin()

    if new_role is not None:
        changes["role_id"] = new_role["id"]
    if fields.get("is_active") is not None:
        changes["is_active"] = fields["is_active"]

    try:
        return users_db.update_user(user_id, changes)
    except psycopg.errors.UniqueViolation:
        raise ConflictError("El email ya está en uso")


def delete_user(user_id: int, actor: dict) -> None:
    user = get_user(user_id)
    if user["id"] == actor["id"]:
        raise ConflictError("No puedes eliminar tu propia cuenta")
    if user["role_code"] == "ADMIN" and user["is_active"]:
        _ensure_not_last_admin()
    users_db.delete_user(user_id)


def change_own_password(user: dict, current_password: str, new_password: str) -> None:
    stored = users_db.get_password_hash(user["id"])
    if not passwords.verify_password(current_password, stored):
        raise UnauthorizedError("La contraseña actual no es correcta", "INVALID_CURRENT_PASSWORD")
    if current_password == new_password:
        raise BadRequestError("La nueva contraseña debe ser distinta de la actual")
    _ensure_password_strength(new_password)
    users_db.set_password(user["id"], passwords.hash_password(new_password), False)


def admin_reset_password(user_id: int, new_password: str, must_change_password: bool) -> None:
    get_user(user_id)
    _ensure_password_strength(new_password)
    users_db.set_password(user_id, passwords.hash_password(new_password), must_change_password)
