# 🔧 Guía Rápida: Dónde Cambiar la Configuración

## 📌 TL;DR - Lo Más Importante

| Necesito... | Archivo | Ubicación |
|-------------|---------|-----------|
| Cambiar secretos Entra/Google | `.env` | Raíz |
| Cambiar BD (host, puerto, etc) | `.env` | Raíz |
| Cambiar CORS | `.env` | Raíz |
| Desarrollo local sin Docker | `.env.local` | frontend/ |
| Desarrollo local backend sin Docker | `.env` | backend/ |
| Documentar todas las variables | `.env.example` | Raíz |

---

## 🎯 Escenarios Comunes

### Escenario 1: "Cambio Entra Client ID en desarrolllo"

```bash
# Editar este archivo:
C:\Proyectos\entra-auth-poc\.env

# Cambiar esta línea:
ENTRA_CLIENT_ID=TU_NUEVO_CLIENT_ID

# Si usas Docker Compose:
docker-compose down && docker-compose up

# Si usas desarrollo local:
# - Backend: reinicia (python server.py)
# - Frontend: Vite refresca automáticamente
```

### Escenario 2: "Cambio la contraseña de BD"

```bash
# Editar:
C:\Proyectos\entra-auth-poc\.env

# Cambiar:
POSTGRES_PASSWORD=nueva_contraseña

# Luego:
docker-compose down && docker-compose up

# IMPORTANTE: Si ya existe la BD, necesitas:
# - Eliminar volumen: docker volume rm entra-auth-poc_postgres_data
# - O acceder a la BD y cambiar contraseña manualmente
```

### Escenario 3: "Desarrollo local - Solo Frontend"

```bash
# Frontend lee de:
# 1. window.RUNTIME_CONFIG (si existe /config.js)
# 2. import.meta.env.VITE_* (desde .env.local)
# 3. Valores por defecto en authConfig.js

# Archivo a editar:
C:\Proyectos\entra-auth-poc\frontend\.env.local

# Variables disponibles:
VITE_MICROSOFT_TENANT_ID=...
VITE_MICROSOFT_CLIENT_ID=...
VITE_GOOGLE_CLIENT_ID=...

# Luego:
npm run dev
# Vite refresca automáticamente
```

### Escenario 4: "Desarrollo local - Backend solamente"

```bash
# Backend lee de:
# 1. os.environ (desde docker-compose o shell)
# 2. load_dotenv() → backend/.env
# 3. config.py → Settings()

# Archivo a editar:
C:\Proyectos\entra-auth-poc\backend\.env

# O, mejor, editar Raíz/.env:
C:\Proyectos\entra-auth-poc\.env

# Luego:
cd backend
source .venv/Scripts/activate
python server.py
```

### Escenario 5: "Agregar nueva variable de entorno"

```bash
# 1. Crear en .env:
C:\Proyectos\entra-auth-poc\.env
NEW_VARIABLE=valor

# 2. Documentar en .env.example:
C:\Proyectos\entra-auth-poc\.env.example

# 3. Backend: agregar a config.py:
# C:\Proyectos\entra-auth-poc\backend\config.py
NEW_VARIABLE: str = os.getenv("NEW_VARIABLE", "default")

# 4. Frontend: agregar a vite.config.js (si es necesario)
# O leer desde authConfig.js si es runtime

# 5. Docker recogerá automáticamente del env_file
```

### Escenario 6: "Producción - Cambiar variables con secretos"

```bash
# OPCIÓN A: docker-compose (simple)
docker-compose --env-file .env.prod up

# OPCIÓN B: Variables del SO (CI/CD)
export SESSION_JWT_SECRET="tu-secreto-aqui"
docker-compose up

# OPCIÓN C: Kubernetes Secrets
kubectl create secret generic app-secrets --from-file=.env.prod
kubectl set env deployment/app --from=secret/app-secrets

# OPCIÓN D: GitHub Actions
# En .github/workflows/deploy.yml:
# env:
#   SESSION_JWT_SECRET: ${{ secrets.SESSION_JWT_SECRET }}
```

---

## 🗂️ Localización de Archivos de Configuración

```
C:\Proyectos\entra-auth-poc\
│
├── 📄 .env                           ← PRINCIPAL: todas las variables
├── 📄 .env.example                   ← Plantilla documentada
│
├── backend/
│   ├── 📄 .env                       ← Fallback para dev local
│   ├── 🐍 config.py                  ← Lee variables de entorno
│   ├── 🐍 server.py                  ← APP FastAPI
│   └── 🐳 Dockerfile                 ← Copia config.py, server.py, app/
│
├── frontend/
│   ├── 📄 .env.local                 ← Vite (dev local)
│   ├── 🏗️ Dockerfile                 ← Build + nginx
│   ├── 🔧 nginx.conf.template        ← Configuración nginx
│   ├── 🔧 40-runtime-config.sh       ← Genera /config.js
│   └── 🐢 src/
│       ├── authConfig.js             ← Lee de window.RUNTIME_CONFIG
│       └── services/api.js           ← Cliente HTTP
│
└── 🐳 docker-compose.yml             ← Orquestación (env_file: .env)
```

---

## 🔀 Flujo de Variables por Componente

### Backend (FastAPI)

```python
# 1. Docker lee: .env → ENV variables
# 2. Backend corre: CMD ["uvicorn", "server:api", ...]
# 3. config.py se importa en:
#    - app/db/connection.py
#    - app/api/middleware.py
#    - etc.
# 4. Acceso:
#    settings.POSTGRES_HOST
#    settings.SESSION_JWT_SECRET
#    settings.entra_enabled
```

### Frontend (React + Vite)

```javascript
// 1a. Dev local sin Docker:
//     .env.local → import.meta.env.VITE_*
// 1b. Docker:
//     .env → 40-runtime-config.sh → /config.js → window.RUNTIME_CONFIG

// 2. authConfig.js:
const cfg = window.RUNTIME_CONFIG ?? {};
const clientId = cfg.VITE_MICROSOFT_CLIENT_ID || import.meta.env.VITE_MICROSOFT_CLIENT_ID || '';

// 3. Acceso en componentes:
import { msalConfig, entraEnabled, googleClientId } from './authConfig';
```

---

## ⚠️ Errores Comunes

| Error | Causa | Solución |
|-------|-------|----------|
| `NameError: name 'settings' is not defined` | Backend: `config.py` no importado | `from config import settings` en el archivo |
| `window.RUNTIME_CONFIG is undefined` | Frontend: `40-runtime-config.sh` no ejecutado | Revisa que el contenedor nginx arrancó correctamente |
| `Connection refused: postgresql` | Backend no puede conectar a BD | Revisa `POSTGRES_HOST` (en Docker: `postgres` o `db`, no `localhost`) |
| `CORS error: Origin not allowed` | Frontend URL no en `CORS_ORIGINS` | Agrega a `.env`: `CORS_ORIGINS=http://localhost:3000,...` |
| `Entra login no muestra botón` | `ENTRA_CLIENT_ID` vacío | Rellena en `.env` o `.env.local` |

---

## ✅ Checklist: Después de Cambiar Configuración

```bash
# 1. ¿Cambié .env raíz?
[ ] Revisar que el cambio esté en la línea correcta
[ ] Revisar sintaxis (sin comillas, ni espacios extras)

# 2. ¿Necesito reiniciar Docker?
[ ] docker-compose down
[ ] docker-compose up --build  # si cambié Dockerfile

# 3. ¿Necesito invalidar caché?
[ ] Browser: Ctrl+Shift+Delete (clear cookies/storage)
[ ] Backend: Puede quedar cacheado (revisar @cached_property)

# 4. ¿Funciona?
[ ] Backend: curl http://localhost:8000/health
[ ] Frontend: http://localhost:3000
[ ] Revisa logs: docker-compose logs backend
```

---

## 🔐 Checklist de Seguridad

Cuando hagas cambios de configuración:

```bash
# ANTES de hacer push:
[ ] Revisar que .env tiene credenciales reales
[ ] Revisar que .env.example NO tiene credenciales
[ ] Revisar que .env está en .gitignore
[ ] Revisar que no hay secretos en .env* dentro de git

# En .gitignore debe estar:
.env
.env.local
.env.prod
!.env.example

# Verificar:
git status  # No debe mostrar .env, .env.local, etc.
git check-ignore .env  # Debe devolver .env
```

