# POC: Microsoft Entra ID + usuario/contraseña (React + MSAL + FastAPI)

Monorepo mínimo para entender cómo funciona la autenticación "bajo el capó".

```
entra-auth-poc/
├── docker-compose.yml
├── .env.example
├── backend/     FastAPI: valida tokens de Entra, login local, emite el JWT de sesión
└── frontend/    React 19 + Vite + MSAL (msal-browser ^5.12, msal-react ^5.4), servido por nginx
```

## Arranque rápido

```bash
cp .env.example .env        # (opcional) rellena ENTRA_TENANT_ID y ENTRA_CLIENT_ID
docker compose up --build
```

- App: http://localhost:3000
- Swagger del backend: http://localhost:8000/docs
- Usuarios locales de prueba: `admin / admin123` (rol admin) y `demo / demo123` (rol user)

Sin variables de Entra el login usuario/contraseña funciona igual y el botón de Microsoft no aparece.

## Publicar el frontend con GitHub Pages

El workflow `.github/workflows/deploy-pages.yml` compila `frontend/` y publica el sitio al hacer push a `main`. También comprueba la compilación en pull requests. Para activarlo:

1. En **Settings → Pages**, selecciona **GitHub Actions** como fuente de publicación.
2. En **Settings → Secrets and variables → Actions → Variables**, crea las variables necesarias:
   - `VITE_API_BASE_URL`: URL HTTPS del backend publicado, sin `/` al final (por ejemplo, `https://api.ejemplo.com`). Es necesaria para que funcionen el login y las llamadas a la API.
   - `VITE_MICROSOFT_CLIENT_ID` y `VITE_MICROSOFT_TENANT_ID`: opcionales; configúralas para habilitar el login con Entra.
   - `VITE_GOOGLE_CLIENT_ID`: opcional; configúrala para habilitar Google.
3. Configura el backend para permitir el origen `https://rcastrogo.github.io` en `CORS_ORIGINS` (no incluyas `/entra-auth-poc`). El backend no se publica en Pages y debe desplegarse por separado.
4. Si habilitas Entra, registra `https://rcastrogo.github.io/entra-auth-poc/login` como URI de redirección de tipo **Single-page application** en Azure.
5. Después de guardar las variables, ejecuta el workflow manualmente desde **Actions** o haz un nuevo push a `main`.

La URL del sitio será `https://rcastrogo.github.io/entra-auth-poc/`. El workflow configura el prefijo del proyecto, el fallback para rutas internas de React y la URI de retorno de Entra.

## Cómo funciona

```
Usuario/contraseña:  Login ──POST /api/auth/login──────────────► backend valida hash ──┐
                                                                                         ├─► JWT propio ─► localStorage ─► Authorization: Bearer ...
Entra ID:  MSAL ─► Microsoft ─► idToken ─POST /api/auth/microsoft─► backend valida firma ┘
```

Ambos caminos terminan igual: **el backend emite su propio JWT**. El resto de la API solo valida ese token.

Flujo Entra, paso a paso:

1. `loginRedirect` lleva al usuario a Microsoft (Authorization Code + PKCE; no hace falta *client secret*).
2. Microsoft devuelve al usuario a `/login`; `handleRedirectPromise()` entrega el **ID token** (JWT firmado por Microsoft).
3. El frontend lo envía a `POST /api/auth/microsoft`.
4. El backend descarga las claves públicas de Microsoft (JWKS) y verifica **firma, caducidad, `aud` (tu clientId) e `iss` (tu tenant)**.
5. Identifica al usuario por el claim `oid` (inmutable; no por email), lo da de alta si es la primera vez y devuelve su JWT.

## Configurar Entra ID

1. Azure Portal → Microsoft Entra ID → **App registrations → New registration** (Single tenant).
2. **Authentication → Add a platform → Single-page application**, redirect URI: `http://localhost:3000/login`
   (debe ser tipo **SPA**, no *Web*, y coincidir exactamente).
3. Copia *Application (client) ID* y *Directory (tenant) ID* a `.env`.
4. `docker compose up --build` de nuevo (o `docker compose up -d --force-recreate`, la config se inyecta al arrancar el contenedor).

> Cambiar la URL/puerto de la app implica registrar el nuevo redirect URI en Azure y que coincida con `redirectUri` en `frontend/src/authConfig.js`.

## Desarrollo sin Docker

```bash
# Backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
ENTRA_TENANT_ID=... ENTRA_CLIENT_ID=... uvicorn main:app --reload --port 8000


cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Frontend (otra terminal). El proxy de Vite reenvía /api a localhost:8000
cd frontend
printf "VITE_MICROSOFT_CLIENT_ID=...\nVITE_MICROSOFT_TENANT_ID=...\n" > .env.local
npm install && npm run dev
```

## Para ver qué pasa por dentro

- En la pantalla Home se muestra el JWT de sesión y su payload decodificado.
- Pega el ID token de Microsoft (pestaña Network → petición `/api/auth/microsoft`) en https://jwt.ms y mira `aud`, `iss`, `oid`, `preferred_username`.
- Cambia un carácter del token en `localStorage` y pulsa "GET /auth/me": 401.
- Entra con `demo` y pulsa "GET /admin/ping": 403. Con `admin`: 200.

## Errores típicos

| Error | Causa |
|---|---|
| `AADSB90005`/`AADSTS50011` redirect URI mismatch | El redirect URI en Azure no coincide exactamente con `http://localhost:3000/login` |
| `AADSTS9002326` cross-origin token redemption | La plataforma está registrada como *Web* en vez de *SPA* |
| 401 "Token de Microsoft inválido: Audience doesn't match" | `ENTRA_CLIENT_ID` del backend distinto al del frontend |
| 401 "Issuer doesn't match" | `ENTRA_TENANT_ID` incorrecto, o la app no es single-tenant |

## Qué es POC y qué cambiar para producción

- Usuarios en un `dict` en memoria (`backend/main.py`): sustituir por tu base de datos. Es el punto donde encaja un flujo de "registro pendiente de activación" para usuarios nuevos de Entra.
- `APP_JWT_SECRET`: usar un secreto fuerte (`openssl rand -hex 32`) y gestionarlo como secreto real.
- JWT en `localStorage`: simple, pero expuesto a XSS. En producción, mejor cookie `HttpOnly` + `SameSite`.
- HTTPS obligatorio fuera de localhost (y registrar el redirect URI https en Azure).
- El logout solo borra el token propio; no cierra la sesión de Microsoft (`instance.logoutRedirect()` si se quiere).
- Roles: los usuarios Entra entran como `user`. Para roles desde Entra, usa *App roles* o grupos y mapea el claim `roles` en el backend.
- Sin refresh token propio: el JWT dura 1 hora. Añade renovación si lo necesitas.

## Integrarlo en tu app existente

Los ficheros relevantes son `frontend/src/{authConfig.js,main.jsx,pages/Login.jsx,services/api.js}` y todo `backend/main.py`.
En tu `Login.jsx` original, elimina el `login(..., role: 'admin')` del `.catch` y el `admin/admin123` hardcodeado.
