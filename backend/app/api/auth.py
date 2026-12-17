"""Endpoints de autenticación (/api/auth). Todos los caminos terminan igual:
el backend emite SU PROPIO JWT y el resto de la API solo conoce ese token.

  POST /api/auth/login      {username, password} -> {token, user}
  POST /api/auth/microsoft  {idToken}            -> {token, user}
  POST /api/auth/google     {idToken}            -> {token, user}
  GET  /api/auth/me         (Bearer)             -> user
  POST /api/auth/change-password (Bearer)        -> 204
"""

from fastapi import APIRouter, Response, status
from pydantic import BaseModel, Field

from app.api.deps import PendingUser
from app.api.schemas import IdTokenRequest, LoginResponse, SessionUser
from app.services import auth as auth_service
from app.services import users as users_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=320)
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=1, max_length=128)


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    """Login con usuario (o email) y contraseña."""
    return LoginResponse.from_session(auth_service.login_local(payload.username, payload.password))


@router.post("/microsoft", response_model=LoginResponse)
def login_microsoft(payload: IdTokenRequest):
    """Login con el ID token de Microsoft Entra (MSAL). Aplica provisión JIT si no hay vínculo."""
    return LoginResponse.from_session(auth_service.login_external("entra", payload.idToken))


@router.post("/google", response_model=LoginResponse)
def login_google(payload: IdTokenRequest):
    """Login con el ID token de Google (campo `credential` de Google Identity Services)."""
    return LoginResponse.from_session(auth_service.login_external("google", payload.idToken))


@router.get("/me", response_model=SessionUser)
def me(user: PendingUser):
    """Usuario de la sesión actual (accesible aunque deba cambiar la contraseña)."""
    return SessionUser.from_row(user)


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(payload: ChangePasswordRequest, user: PendingUser):
    """El usuario cambia su propia contraseña."""
    users_service.change_own_password(user, payload.current_password, payload.new_password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
