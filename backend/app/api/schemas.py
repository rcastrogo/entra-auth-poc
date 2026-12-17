"""Modelos Pydantic compartidos por los routers de usuarios, roles y auth."""

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, model_validator

# Sin EmailStr: requeriría `email-validator`, que no está en requirements.
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
MIN_PASSWORD_LENGTH = 5

Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=320)]
Email = Annotated[str, StringConstraints(strip_whitespace=True, pattern=EMAIL_PATTERN, max_length=320)]
Password = Annotated[str, Field(min_length=MIN_PASSWORD_LENGTH, max_length=128)]
RoleCode = Annotated[str, StringConstraints(pattern=r"^[A-Z][A-Z0-9_]*$", max_length=50)]


# ---- Roles -----------------------------------------------------------------
class RoleOut(BaseModel):
    id: int
    code: str
    name: str
    description: str | None = None


class RoleRef(BaseModel):
    id: int
    code: str
    name: str


class RoleCreate(BaseModel):
    code: RoleCode
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None


class RoleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None


# ---- Users -----------------------------------------------------------------
class UserOut(BaseModel):
    id: int
    username: str
    email: str
    display_name: str | None
    role: RoleRef
    is_active: bool
    must_change_password: bool
    has_password: bool
    last_login_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_row(cls, row: dict) -> "UserOut":
        return cls(
            **{k: row[k] for k in (
                "id", "username", "email", "display_name", "is_active", "must_change_password",
                "has_password", "last_login_at", "created_at", "updated_at",
            )},
            role=RoleRef(id=row["role_id"], code=row["role_code"], name=row["role_name"]),
        )


class UserList(BaseModel):
    items: list[UserOut]
    total: int
    limit: int
    offset: int


class UserCreate(BaseModel):
    username: Username
    email: Email
    display_name: str | None = Field(default=None, max_length=200)
    password: Password
    role_id: int | None = None
    role_code: RoleCode | None = None
    must_change_password: bool = True

    @model_validator(mode="after")
    def _one_role_selector(self):
        if self.role_id is not None and self.role_code is not None:
            raise ValueError("Indica role_id o role_code, no ambos")
        return self


class UserUpdate(BaseModel):
    email: Email | None = None
    display_name: str | None = Field(default=None, max_length=200)
    role_id: int | None = None
    is_active: bool | None = None


class AdminPasswordReset(BaseModel):
    new_password: Password
    must_change_password: bool = True


# ---- Identities --------------------------------------------------------------
class IdentityOut(BaseModel):
    id: int
    user_id: int
    provider: str
    tenant_id: str
    subject_id: str
    email_snapshot: str | None
    created_at: datetime
    last_login_at: datetime | None


class IdentityCreate(BaseModel):
    """Pre-provisión manual por un administrador."""

    provider: Annotated[str, StringConstraints(pattern=r"^[a-z0-9_-]+$", max_length=50)]
    tenant_id: str = Field(default="", max_length=100)
    subject_id: str = Field(min_length=1, max_length=200)
    email_snapshot: str | None = Field(default=None, max_length=320)


class IdTokenRequest(BaseModel):
    """Cuerpo `{"idToken": "..."}` (el que devuelven MSAL y Google Identity Services)."""

    idToken: str = Field(min_length=20)  # camelCase a propósito: es el contrato del POC


# ---- Sesión (contrato del POC: {token, user}) ----------------------------------
class SessionUser(BaseModel):
    id: int
    username: str
    name: str
    role: str  # código del rol en minúsculas: "admin", "user"...
    provider: str  # cómo se autenticó esta sesión: "local" | "entra" | "google"
    mustChangePassword: bool

    @classmethod
    def from_row(cls, row: dict) -> "SessionUser":
        return cls(
            id=row["id"],
            username=row["username"],
            name=row["display_name"] or row["username"],
            role=row["role_code"].lower(),
            provider=row.get("provider", "local"),
            mustChangePassword=row["must_change_password"],
        )


class LoginResponse(BaseModel):
    token: str
    user: SessionUser

    @classmethod
    def from_session(cls, session: dict) -> "LoginResponse":
        return cls(token=session["token"], user=SessionUser.from_row(session["user"]))
