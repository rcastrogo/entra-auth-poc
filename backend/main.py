"""
POC: login local (usuario/contraseña) + Microsoft Entra ID + Google.

Idea clave: AMBOS caminos terminan igual -> el backend emite SU PROPIO JWT.
El resto de la API solo conoce ese JWT; no sabe si el usuario vino de Entra o no.

  POST /api/auth/login      {username, password}  -> {token, user}
  POST /api/auth/microsoft  {idToken}             -> {token, user}
  POST /api/auth/google     {idToken}              -> {token, user}
  GET  /api/auth/me         (Bearer)              -> user
  GET  /api/admin/ping      (Bearer, rol admin)    -> demo de autorización por rol
"""
import hashlib
import hmac
import os
import secrets
import time

import jwt
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from pydantic import BaseModel

TENANT_ID = os.environ.get("ENTRA_TENANT_ID", "")
CLIENT_ID = os.environ.get("ENTRA_CLIENT_ID", "")
ENTRA_ENABLED = bool(TENANT_ID and CLIENT_ID)
APP_SECRET = os.environ.get("APP_JWT_SECRET", "dev-only-change-me")
TOKEN_TTL = 3600  # 1 hora

# Google: mismo patrón OIDC que Entra, otras claves públicas y otro emisor
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
GOOGLE_ALLOWED_DOMAIN = os.environ.get("GOOGLE_ALLOWED_DOMAIN", "")  # opcional: solo @tuempresa.com
GOOGLE_ENABLED = bool(GOOGLE_CLIENT_ID)
GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"

if APP_SECRET == "dev-only-change-me":
    print("⚠️  APP_JWT_SECRET por defecto: úsalo solo en local.")

# Datos públicos de Entra para validar tokens
ISSUER = f"https://login.microsoftonline.com/{TENANT_ID}/v2.0"
JWKS_URL = f"https://login.microsoftonline.com/{TENANT_ID}/discovery/v2.0/keys"
jwks_client = PyJWKClient(JWKS_URL) if ENTRA_ENABLED else None  # cachea las claves públicas
google_jwks_client = PyJWKClient(GOOGLE_JWKS_URL) if GOOGLE_ENABLED else None

app = FastAPI(title="Entra ID + local auth POC")
cors_origins = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "").split(",") if origin.strip()]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
bearer = HTTPBearer(auto_error=False)


# ───────── "Base de datos" en memoria (sustitúyela por la tuya) ─────────
def hash_pw(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}:{dk.hex()}"


def verify_pw(password: str, stored: str) -> bool:
    salt_hex, dk_hex = stored.split(":")
    candidate = hash_pw(password, bytes.fromhex(salt_hex)).split(":")[1]
    return hmac.compare_digest(candidate, dk_hex)


USERS: dict[str, dict] = {
    "admin": {"id": "admin", "username": "admin", "name": "Admin", "role": "admin",
              "provider": "local", "password_hash": hash_pw("admin123")},
    "demo": {"id": "demo", "username": "demo", "name": "Demo", "role": "user",
             "provider": "local", "password_hash": hash_pw("demo123")},
}


def get_or_create_user(uid: str, username: str, name: str, provider: str) -> dict:
    """Alta automática en el primer login (aquí podrías dejarlo 'pendiente de activación').
    Cada proveedor tiene su propio espacio de ids: la misma persona en Entra y en Google
    son, a propósito, dos usuarios distintos (ver README, 'vincular cuentas')."""
    user = USERS.get(uid)
    if not user:
        user = {"id": uid, "username": username, "name": name, "role": "user", "provider": provider}
        USERS[uid] = user
    return user


def public_user(u: dict) -> dict:
    return {k: u[k] for k in ("id", "username", "name", "role", "provider")}


# ───────── Nuestro JWT de sesión ─────────
def issue_token(user: dict) -> str:
    now = int(time.time())
    return jwt.encode({"sub": user["id"], "iat": now, "exp": now + TOKEN_TTL},
                      APP_SECRET, algorithm="HS256")


def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if not cred:
        raise HTTPException(401, "No autenticado")
    try:
        payload = jwt.decode(cred.credentials, APP_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Token inválido o caducado")
    user = USERS.get(payload["sub"])
    if not user:
        raise HTTPException(401, "Usuario no existe")
    return user


def require_role(*roles: str):
    def dep(user: dict = Depends(current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(403, "Permiso insuficiente")
        return user
    return dep


# ───────── Endpoints ─────────
class LoginIn(BaseModel):
    username: str
    password: str


class MicrosoftIn(BaseModel):
    idToken: str  # el ID token que devuelve MSAL


class GoogleIn(BaseModel):
    idToken: str  # el "credential" que devuelve Google Identity Services


@app.get("/api/health")
def health():
    return {"status": "ok", "entraEnabled": ENTRA_ENABLED, "googleEnabled": GOOGLE_ENABLED}


@app.post("/api/auth/login")
def login(body: LoginIn):
    user = USERS.get(body.username)
    # Solo usuarios locales (con password_hash) pueden entrar por aquí
    if not user or "password_hash" not in user or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(401, "Credenciales inválidas")
    return {"token": issue_token(user), "user": public_user(user)}


@app.post("/api/auth/microsoft")
def login_microsoft(body: MicrosoftIn):
    if not ENTRA_ENABLED:
        raise HTTPException(503, "Entra ID no está configurado en el backend")

    # 1) Validar el ID token: firma (clave pública de Microsoft), caducidad,
    #    audiencia (debe ser NUESTRA app) y emisor (debe ser NUESTRO tenant).
    try:
        signing_key = jwks_client.get_signing_key_from_jwt(body.idToken).key
        claims = jwt.decode(
            body.idToken,
            signing_key,
            algorithms=["RS256"],
            audience=CLIENT_ID,
            issuer=ISSUER,
            leeway=10,  # tolerancia por pequeños desajustes de reloj
            options={"require": ["exp", "iss", "aud", "oid"]},
        )
    except jwt.PyJWTError as e:
        raise HTTPException(401, f"Token de Microsoft inválido: {e}")

    # 2) Identificar al usuario por 'oid' (inmutable), NO por email.
    user = get_or_create_user(f"entra:{claims['oid']}", claims.get("preferred_username", ""),
                              claims.get("name", ""), "entra")

    # 3) Emitir NUESTRO token de sesión, igual en el login local
    return {"token": issue_token(user), "user": public_user(user)}


@app.post("/api/auth/google")
def login_google(body: GoogleIn):
    if not GOOGLE_ENABLED:
        raise HTTPException(503, "Google no está configurado en el backend")

    # 1) Validar el ID token de Google: firma, caducidad, audiencia (NUESTRO client id) y emisor.
    try:
        signing_key = google_jwks_client.get_signing_key_from_jwt(body.idToken).key
        claims = jwt.decode(
            body.idToken,
            signing_key,
            algorithms=["RS256"],
            audience=GOOGLE_CLIENT_ID,
            issuer=GOOGLE_ISSUERS,
            leeway=10,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.PyJWTError as e:
        raise HTTPException(401, f"Token de Google inválido: {e}")

    # 2) Comprobaciones propias de Google
    if not claims.get("email_verified"):
        raise HTTPException(401, "El email de la cuenta de Google no está verificado")
    if GOOGLE_ALLOWED_DOMAIN and claims.get("hd") != GOOGLE_ALLOWED_DOMAIN:
        raise HTTPException(403, "Dominio de Google no permitido")

    # 3) Identificar por 'sub' (inmutable), NO por email; y emitir nuestro JWT
    user = get_or_create_user(f"google:{claims['sub']}", claims.get("email", ""),
                              claims.get("name", ""), "google")
    return {"token": issue_token(user), "user": public_user(user)}


@app.get("/api/auth/me")
def me(user: dict = Depends(current_user)):
    return public_user(user)


@app.get("/api/admin/ping")
def admin_ping(user: dict = Depends(require_role("admin"))):
    return {"message": f"Hola {user['name']}, tienes rol admin ✅"}
