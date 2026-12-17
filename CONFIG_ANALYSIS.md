# Análisis de Configuración - Proyecto Entra Auth POC

## 📋 Estado Actual

### Ubicación de archivos `.env`
```
C:\Proyectos\entra-auth-poc\
├── .env                          ← Raíz (Entra + Google config)
├── .env.example                  ← Raíz (template)
└── backend/
    └── .env                      ← Backend (DB + Entra + Google + JIT + CORS)

frontend/
└── .env.local                    ← Frontend (Entra + Google + APP_JWT_SECRET)
```

### Problemas Identificados

1. **Inconsistencia de ubicación**: Las variables están parcialmente en raíz y parcialmente en backend
   - `.env` raíz: `ENTRA_*`, `GOOGLE_*`, `APP_JWT_SECRET`
   - `.env` backend: `POSTGRES_*`, `SESSION_JWT_SECRET`, `CORS_ORIGINS`, `ENTRA_*`, `JIT_*` (repetidas)

2. **Redundancia**: Variables definidas en múltiples lugares
   - `ENTRA_CLIENT_ID` en raíz y backend
   - `GOOGLE_CLIENT_ID` en raíz y backend
   - `SESSION_JWT_SECRET` en raíz y backend

3. **Frontend**: Usa `.env.local` (Vite) pero no `.env` de raíz
   - En Docker, recibe variables via script de runtime (`40-runtime-config.sh`)
   - En desarrollo local, usa `.env.local` con `import.meta.env.VITE_*`

4. **docker-compose.yml**: Lee de `.env` raíz pero inyecta a ambos servicios
   - Backend recibe variables que luego intenta leer de su propio `.env`
   - Esto causa duplicación y confusión

5. **Main.py vs server.py**: Inconsistencia en punto de entrada
   - Dockerfile dice `COPY main.py` pero CMD usa `server:api`
   - Backend realmente usa `server.py` como aplicación FastAPI

## ✅ Recomendación: Estructura Óptima

### Opción Recomendada: **Configuración Centralizada en Raíz + Sobrescrituras por servicio**

```
Proyectos\entra-auth-poc\
│
├── .env                          ← RAÍZ: Variables compartidas (Entra, Google, DB)
├── .env.example                  ← Plantilla
├── .env.dev                      ← Override para desarrollo local
├── .env.prod                     ← Override para producción
│
├── docker-compose.yml            ← Inyecta TODAS las variables desde .env raíz
│
├── backend/
│   ├── .env.backend              ← (Opcional) Solo overrides específicos del backend
│   └── config.py                 ← Lee de os.environ (que Docker ya inyectó)
│
└── frontend/
    ├── .env.local                ← (Opcional) Solo para dev local sin Docker
    └── authConfig.js             ← Lee de import.meta.env (Vite) o window.RUNTIME_CONFIG
```

### Variables por Categoría

#### 🔐 Secretos Compartidos (RAÍZ `.env`)
```bash
# Entra ID (compartido frontend + backend)
ENTRA_TENANT_ID=d539d4bf-5610-471a-afc2-1c76685cfefa
ENTRA_CLIENT_ID=fdc26ea9-990c-4230-808e-38db26d9c6fc

# Google (compartido frontend + backend)
GOOGLE_CLIENT_ID=927589452405-...
GOOGLE_ALLOWED_DOMAIN=

# Base de datos (solo backend, pero definido en raíz)
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
POSTGRES_DB=confluence
POSTGRES_USER=confluence
POSTGRES_PASSWORD=Rcg.atos.ai
```

#### 🔒 Secretos del Backend (Raíz `.env`)
```bash
SESSION_JWT_SECRET=b4a85c0ff95506b356c2c7a7fd4e6264f55cc83787a21945c544c682b066e5c5
SESSION_TTL_SECONDS=3600
```

#### 🌐 Backend Dinámicas (Raíz `.env`)
```bash
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
JIT_ENABLED=true
JIT_DEFAULT_ROLE=USER
```

#### 📦 Frontend (En Docker: vía `window.RUNTIME_CONFIG` inyectado por `40-runtime-config.sh`)
```javascript
// En desarrollo local: .env.local con prefijo VITE_
VITE_MICROSOFT_TENANT_ID=
VITE_MICROSOFT_CLIENT_ID=
VITE_GOOGLE_CLIENT_ID=
```

## 🐳 Cambios en Docker

### docker-compose.yml (MEJORADO)
```yaml
services:
  backend:
    build: ./backend
    env_file: .env              # ← Lee TODOS los valores de raíz
    # NO necesita environment: {...} - docker-compose los carga del env_file
    ports:
      - "8000:8000"

  frontend:
    build: ./frontend
    env_file: .env              # ← Para que build pueda acceder si lo necesita
    ports:
      - "3000:80"
    depends_on:
      - backend
```

### backend/Dockerfile (CORREGIDO)
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY config.py .
COPY server.py .              # ← Nombre correcto
COPY app ./app
EXPOSE 8000
CMD ["uvicorn", "server:api", "--host", "0.0.0.0", "--port", "8000"]
```

### frontend/Dockerfile (SIN CAMBIOS NECESARIOS)
```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY 40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
```

## 🔄 Cambios en Código

### backend/config.py
```python
import os
from dataclasses import dataclass
from dotenv import load_dotenv

# En desarrollo local solo: lee .env
load_dotenv()

@dataclass(frozen=True)
class Settings:
    # BD
    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "127.0.0.1")
    POSTGRES_PORT: int = int(os.getenv("POSTGRES_PORT", "5432"))
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "confluence")
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "confluence")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "")
    
    # Sesión
    SESSION_JWT_SECRET: str = os.getenv("SESSION_JWT_SECRET", "")
    SESSION_TTL_SECONDS: int = int(os.getenv("SESSION_TTL_SECONDS", "3600"))
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "")
    
    # Entra
    ENTRA_CLIENT_ID: str = os.getenv("ENTRA_CLIENT_ID", "")
    ENTRA_ALLOWED_TENANTS: str = os.getenv("ENTRA_ALLOWED_TENANTS", "")
    
    # Google
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_ALLOWED_DOMAIN: str = os.getenv("GOOGLE_ALLOWED_DOMAIN", "")
    
    # JIT
    JIT_ENABLED: bool = os.getenv("JIT_ENABLED", "true").lower() in {"1", "true", "yes"}
    JIT_DEFAULT_ROLE: str = os.getenv("JIT_DEFAULT_ROLE", "USER")

settings = Settings()
```

### frontend/.env.local (Solo para desarrollo local sin Docker)
```bash
# Estos se reemplazan por window.RUNTIME_CONFIG en Docker
VITE_MICROSOFT_TENANT_ID=d539d4bf-5610-471a-afc2-1c76685cfefa
VITE_MICROSOFT_CLIENT_ID=fdc26ea9-990c-4230-808e-38db26d9c6fc
VITE_GOOGLE_CLIENT_ID=927589452405-...
```

## 🚀 Procedimiento de Migración

### Paso 1: Consolidar en `.env` raíz
Mover TODAS las variables a `C:\Proyectos\entra-auth-poc\.env`:
```bash
# Entra
ENTRA_TENANT_ID=d539d4bf-5610-471a-afc2-1c76685cfefa
ENTRA_CLIENT_ID=fdc26ea9-990c-4230-808e-38db26d9c6fc
ENTRA_ALLOWED_TENANTS=d539d4bf-5610-471a-afc2-1c76685cfefa

# Google
GOOGLE_CLIENT_ID=927589452405-...
GOOGLE_ALLOWED_DOMAIN=

# Base de datos
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
POSTGRES_DB=confluence
POSTGRES_USER=confluence
POSTGRES_PASSWORD=Rcg.atos.ai

# Sesión
SESSION_JWT_SECRET=b4a85c0ff95506b356c2c7a7fd4e6264f55cc83787a21945c544c682b066e5c5
SESSION_TTL_SECONDS=3600

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# JIT
JIT_ENABLED=true
JIT_DEFAULT_ROLE=USER
```

### Paso 2: Actualizar docker-compose.yml
Usar `env_file: .env` en lugar de `environment: {...}`

### Paso 3: Limpiar backend/.env
Eliminar duplicate variables o mantener solo overrides específicos

### Paso 4: Actualizar backend/Dockerfile
Corregir referencia a `main.py` → `server.py`

### Paso 5: Actualizar `.env.example` en raíz
Incluir TODAS las variables con comentarios

## ✨ Ventajas de esta Estructura

| Aspecto | Beneficio |
|--------|-----------|
| **Único source of truth** | Todas las variables en `.env` raíz |
| **Menos repetición** | No hay duplicados entre raíz y backend |
| **Escalable** | Fácil agregar `.env.staging`, `.env.prod` |
| **CI/CD ready** | Poder pasar variables via secrets en GitHub/GitLab |
| **Dev local simple** | `.env` y `.env.local` para frontend, nada más |
| **Docker predictible** | Comportamiento idéntico entre dev y prod |

## 📌 Resumen de Cambios

**Eliminar:**
- Duplicación de variables en backend/.env
- Referencia incorrecta a `main.py` en Dockerfile

**Crear:**
- `.env.example` más completo en raíz

**Mover:**
- Variables compartidas → raíz `.env`

**Mantener:**
- `frontend/.env.local` (solo para dev local sin Docker)
- `config.py` backend (ya está bien hecho)

