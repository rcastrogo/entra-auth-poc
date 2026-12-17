# Gestión de Configuración - Diagrama Visual

## 🏗️ Estructura de Configuración

```
┌─────────────────────────────────────────────────────────────┐
│                 Raíz del Monorepo                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  .env              ← Archivo principal de configuración    │
│  .env.example      ← Plantilla (documentación)             │
│  .env.dev          ← Overrides para desarrollo (opcional)  │
│  .env.prod         ← Overrides para producción (opcional)  │
│  docker-compose.yml ← Inyecta .env en ambos servicios     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
              │                           │
              ▼                           ▼
    ┌──────────────────┐       ┌──────────────────┐
    │     Backend      │       │    Frontend      │
    └──────────────────┘       └──────────────────┘
              │                           │
    ┌─────────┴──────────┐      ┌────────┴──────────┐
    │ Dockerfile (copia) │      │ Dockerfile        │
    │ config.py (lee)    │      │ 40-runtime-...sh  │
    │ server.py          │      │ (inyecta /config) │
    └────────────────────┘      └───────────────────┘
              │                           │
              ▼                           ▼
    os.environ           window.RUNTIME_CONFIG
    settings.POSTGRES_*  window.RUNTIME_CONFIG.VITE_*
```

## 📋 Flujo de Variables de Entorno

### En Docker Compose

```
docker-compose.yml
      │
      ├─ env_file: .env
      │
      ├─────────► backend:8000
      │            ├─ receives: POSTGRES_HOST, SESSION_JWT_SECRET, etc.
      │            ├─ via os.environ
      │            └─ read by config.py
      │
      └─────────► frontend:3000 (nginx)
                   ├─ receives: ENTRA_CLIENT_ID, GOOGLE_CLIENT_ID, etc.
                   ├─ via 40-runtime-config.sh
                   └─ creates /config.js with window.RUNTIME_CONFIG
```

### En Desarrollo Local (sin Docker)

#### Backend
```
Backend (Desarrollo Local)
      │
      ├─ python server.py
      │
      ├─ load_dotenv() ← lee backend/.env
      │
      ├─ config.py ← crea Settings()
      │
      └─ os.environ
           └─ POSTGRES_HOST, SESSION_JWT_SECRET, etc.
```

#### Frontend
```
Frontend (Desarrollo Local - Vite)
      │
      ├─ npm run dev
      │
      ├─ .env.local ← VITE_MICROSOFT_CLIENT_ID, etc.
      │
      ├─ import.meta.env ← accede a variables en TypeScript
      │
      └─ window.location.origin/api ← proxy a http://localhost:8000
```

## 🔄 Comparación: Antes vs. Después

### ANTES ❌

```
Raíz/.env
├─ ENTRA_TENANT_ID
├─ ENTRA_CLIENT_ID
├─ GOOGLE_CLIENT_ID
└─ SESSION_JWT_SECRET

backend/.env
├─ POSTGRES_HOST
├─ POSTGRES_PORT
├─ POSTGRES_DB
├─ POSTGRES_USER
├─ POSTGRES_PASSWORD
├─ SESSION_JWT_SECRET ← DUPLICADO
├─ CORS_ORIGINS
├─ ENTRA_CLIENT_ID ← DUPLICADO
├─ ENTRA_ALLOWED_TENANTS
├─ ENTRA_TENANT_ID ← DUPLICADO
├─ JIT_ENABLED
└─ JIT_DEFAULT_ROLE

docker-compose.yml
└─ environment: {...} ← copia manual de variables

Problemas:
  ✗ Variables duplicadas en dos .env
  ✗ Docker compose re-enuncia cada variable
  ✗ Difícil mantener sincronización
  ✗ Poco escalable
```

### DESPUÉS ✅

```
Raíz/.env
├─ ENTRA_TENANT_ID
├─ ENTRA_CLIENT_ID
├─ ENTRA_ALLOWED_TENANTS
├─ GOOGLE_CLIENT_ID
├─ GOOGLE_ALLOWED_DOMAIN
├─ POSTGRES_HOST
├─ POSTGRES_PORT
├─ POSTGRES_DB
├─ POSTGRES_USER
├─ POSTGRES_PASSWORD
├─ SESSION_JWT_SECRET
├─ SESSION_TTL_SECONDS
├─ CORS_ORIGINS
├─ JIT_ENABLED
└─ JIT_DEFAULT_ROLE

backend/.env (opcional, solo dev local)
└─ Referencias/documentación

docker-compose.yml
└─ env_file: .env ← lee TODO desde raíz

Ventajas:
  ✓ Único source of truth
  ✓ Sin duplicación
  ✓ Docker simplificado
  ✓ Fácil de escalar
  ✓ Menos errores
```

## 🚀 Cómo Funciona en Diferentes Escenarios

### 1️⃣ Desarrollo Local sin Docker (Python + npm run dev)

```bash
# Terminal 1: Backend
$ cd backend
$ source .venv/Scripts/activate
$ python server.py

# Lee backend/.env vía load_dotenv()
# Variables disponibles en os.environ
# config.py crea Settings() leyendo os.environ
```

```bash
# Terminal 2: Frontend
$ cd frontend
$ npm run dev

# Lee .env.local vía Vite
# Variables disponibles como import.meta.env.VITE_*
# Proxy a http://localhost:8000 definido en vite.config.js
```

### 2️⃣ Con Docker Compose

```bash
$ docker-compose up

# Backend:
# - Recibe todas las variables de Raíz/.env
# - config.py las lee desde os.environ
# - PostgreSQL: http://backend:5432

# Frontend (nginx):
# - Recibe todas las variables de Raíz/.env
# - 40-runtime-config.sh genera /config.js
# - window.RUNTIME_CONFIG contiene config
# - nginx proxy /api/ → http://backend:8000
```

### 3️⃣ Producción (Kubernetes / Cloud)

```bash
# En lugar de .env, inyecta via:
# - Secrets de Kubernetes
# - Variables de ambiente del cloud provider
# - CI/CD (GitHub Secrets, etc.)

# docker-compose.yml sigue siendo válido:
$ docker-compose --env-file .env.prod up

# O sin docker-compose:
$ export $(cat .env.prod) && docker run backend
```

## 📝 Checklist de Migración Completada

- [x] Consolidar todas las variables en Raíz/.env
- [x] Actualizar .env.example con documentación completa
- [x] Simplificar docker-compose.yml a usar env_file
- [x] Corregir Dockerfile backend (main.py → server.py)
- [x] Documentar backend/.env como "solo desarrollo"
- [x] Crear CONFIG_ANALYSIS.md con análisis detallado
- [x] Crear este diagrama visual

## 🔐 Consideraciones de Seguridad

```
✅ SEGURO:
  - .env en .gitignore (no se versionan secretos)
  - .env.example en git (documentación sin valores reales)
  - En CI/CD: usar Secrets/Variables de entorno
  - En Kubernetes: usar Secrets + ConfigMaps

❌ INSEGURO:
  - Commitear .env con valores reales
  - Pasar secretos en docker-compose.yml comentarios
  - Usar valores por defecto en código (usar validaciones)
  - Loguear o mostrar valores de secretos
```

## 🎯 Próximos Pasos Opcionales

1. **Validación**: Agregar validación en config.py para requeridos
   ```python
   @property
   def entra_enabled(self) -> bool:
       if not self.ENTRA_CLIENT_ID:
           print("⚠️ Entra no configurado (ENTRA_CLIENT_ID vacío)")
       return bool(self.ENTRA_CLIENT_ID and self.ENTRA_ALLOWED_TENANTS)
   ```

2. **Múltiples ambientes**: Crear .env.{dev,staging,prod}
   ```bash
   docker-compose --env-file .env.prod up
   ```

3. **Validación en startup**:
   ```python
   # backend/server.py
   if not settings.SESSION_JWT_SECRET:
       raise RuntimeError("SESSION_JWT_SECRET no configurado")
   ```

4. **Logging de configuración**:
   ```python
   # backend/server.py (sin loguear valores secretos)
   logger.info(f"Database: {settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}")
   logger.info(f"Entra enabled: {settings.entra_enabled}")
   ```

