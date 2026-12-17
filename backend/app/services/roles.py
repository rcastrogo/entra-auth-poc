"""Lógica de negocio de roles."""

import psycopg.errors

from app.db import roles as roles_db
from app.services.errors import ConflictError, NotFoundError

PROTECTED_ROLES = {"ADMIN"}


def list_roles():
    return roles_db.list_roles()


def get_role(role_id: int):
    role = roles_db.get_role(role_id)
    if role is None:
        raise NotFoundError("Rol no encontrado")
    return role


def create_role(code: str, name: str, description: str | None):
    try:
        return roles_db.create_role(code, name, description)
    except psycopg.errors.UniqueViolation:
        raise ConflictError("Ya existe un rol con ese código")


def update_role(role_id: int, name: str | None, description: str | None, set_description: bool):
    role = roles_db.update_role(role_id, name, description, set_description)
    if role is None:
        raise NotFoundError("Rol no encontrado")
    return role


def delete_role(role_id: int) -> None:
    role = get_role(role_id)
    if role["code"] in PROTECTED_ROLES:
        raise ConflictError("Este rol es del sistema y no puede eliminarse")
    if roles_db.count_users_with_role(role_id) > 0:
        raise ConflictError("Hay usuarios con este rol; reasígnalos antes de eliminarlo")
    roles_db.delete_role(role_id)
