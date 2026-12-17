"""Endpoints REST para usuarios e identidades externas (/api/users)."""

from typing import Literal

from fastapi import APIRouter, Query, Response, status

from app.api.deps import Admin, CurrentUser, SelfOrAdmin
from app.api.schemas import (
    AdminPasswordReset,
    IdentityCreate,
    IdentityOut,
    IdTokenRequest,
    UserCreate,
    UserList,
    UserOut,
    UserUpdate,
)
from app.services import identities as identities_service
from app.services import users as users_service
from app.services.errors import ForbiddenError

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("", response_model=UserList)
def get_all_users(_: Admin, limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0)):
    """Lista los usuarios (paginado)."""
    rows, total = users_service.list_users(limit, offset)
    return UserList(items=[UserOut.from_row(r) for r in rows], total=total, limit=limit, offset=offset)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def post_user(payload: UserCreate, _: Admin):
    """Alta de un usuario local con usuario y contraseña."""
    row = users_service.create_user(
        username=payload.username,
        email=payload.email,
        display_name=payload.display_name,
        password=payload.password,
        role_id=payload.role_id,
        role_code=payload.role_code,
        must_change_password=payload.must_change_password,
    )
    return UserOut.from_row(row)


@router.get("/{user_id}", response_model=UserOut)
def get_user_by_id(user_id: int, _: SelfOrAdmin):
    """Obtiene un usuario (un admin cualquiera; el resto, solo a sí mismo)."""
    return UserOut.from_row(users_service.get_user(user_id))


@router.patch("/{user_id}", response_model=UserOut)
def patch_user(user_id: int, payload: UserUpdate, actor: SelfOrAdmin):
    """Modifica el perfil propio o, si es ADMIN, email, nombre, rol o estado activo."""
    row = users_service.update_user(user_id, payload.model_dump(exclude_unset=True), actor)
    return UserOut.from_row(row)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user(user_id: int, actor: Admin):
    """Elimina un usuario (y sus identidades)."""
    users_service.delete_user(user_id, actor)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{user_id}/password", status_code=status.HTTP_204_NO_CONTENT)
def put_user_password(user_id: int, payload: AdminPasswordReset, _: Admin):
    """Un admin restablece la contraseña (por defecto fuerza el cambio en el siguiente acceso)."""
    users_service.admin_reset_password(user_id, payload.new_password, payload.must_change_password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---- Identidades externas ----------------------------------------------------
@router.get("/{user_id}/identities", response_model=list[IdentityOut])
def get_user_identities(user_id: int, _: SelfOrAdmin):
    return identities_service.list_for_user(user_id)


@router.post("/{user_id}/identities", response_model=IdentityOut, status_code=status.HTTP_201_CREATED)
def post_user_identity(user_id: int, payload: IdentityCreate, _: Admin):
    """Pre-provisión: un admin enlaza una identidad (tid/oid) a un usuario existente."""
    return identities_service.link_manual(
        user_id, payload.provider, payload.tenant_id, payload.subject_id, payload.email_snapshot
    )


@router.post("/{user_id}/identities/{provider}", response_model=IdentityOut, status_code=status.HTTP_201_CREATED)
def post_user_identity_self(
    user_id: int, provider: Literal["entra", "google"], payload: IdTokenRequest, actor: CurrentUser
):
    """El propio usuario vincula su cuenta Entra o Google demostrando control con un ID token."""
    if actor["id"] != user_id:
        raise ForbiddenError("Solo puedes vincular tu propia cuenta")
    return identities_service.link_self(actor, provider, payload.idToken)


@router.delete("/{user_id}/identities/{identity_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user_identity(user_id: int, identity_id: int, _: SelfOrAdmin):
    identities_service.unlink(user_id, identity_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
