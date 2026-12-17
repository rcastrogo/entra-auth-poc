"""Endpoints REST para roles (/api/roles). Solo ADMIN."""

from fastapi import APIRouter, Response, status

from app.api.deps import Admin
from app.api.schemas import RoleCreate, RoleOut, RoleUpdate
from app.services import roles as roles_service

router = APIRouter(prefix="/api/roles", tags=["roles"])


@router.get("", response_model=list[RoleOut])
def get_all_roles(_: Admin):
    return roles_service.list_roles()


@router.post("", response_model=RoleOut, status_code=status.HTTP_201_CREATED)
def post_role(payload: RoleCreate, _: Admin):
    return roles_service.create_role(payload.code, payload.name, payload.description)


@router.get("/{role_id}", response_model=RoleOut)
def get_role_by_id(role_id: int, _: Admin):
    return roles_service.get_role(role_id)


@router.patch("/{role_id}", response_model=RoleOut)
def patch_role(role_id: int, payload: RoleUpdate, _: Admin):
    return roles_service.update_role(
        role_id, payload.name, payload.description, "description" in payload.model_fields_set
    )


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_role(role_id: int, _: Admin):
    roles_service.delete_role(role_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
