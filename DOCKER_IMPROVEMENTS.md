# 🐳 Dockerfiles y Docker Compose - Revisión y Mejoras

## 📋 Estado Actual Revisado

### ✅ Lo que está bien

#### docker-compose.yml
```yaml
✓ Define backend y frontend
✓ Establece relaciones (depends_on)
✓ Mapea puertos correctamente
✓ Ahora usa env_file (centralizado)
```

#### backend/Dockerfile
```dockerfile
✓ Usa python:3.12-slim (ligero)
✓ Instala requirements sin caché
✓ Expone puerto 8000 correctamente
✓ CMD correcto (tras arreglo)
```

#### frontend/Dockerfile
```dockerfile
✓ Build multi-stage (eficiente)
✓ Usa node:22-alpine para build
✓ Usa nginx:1.27-alpine para runtime
✓ Script de runtime para config dinámica
✓ Nginx proxy de /api al backend
```

---

## 🔍 Problemas Identificados y Soluciones

### Problema 1: Falta Database en docker-compose.yml

**Situación Actual**: 
- Backend intenta conectar a PostgreSQL en `POSTGRES_HOST=127.0.0.1`
- Pero no hay servicio PostgreSQL definido

**Opciones de Solución**:

#### Opción A: Agregar PostgreSQL a docker-compose ✅ RECOMENDADO

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    # ... resto de config
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      POSTGRES_HOST: postgres  # ← Usar nombre del servicio

volumes:
  postgres_data:
```

**Ventajas**:
- Todo en un comando: `docker-compose up`
- PostgreSQL se inicia automáticamente
- Volumen persistente
- Health check asegura que esté listo

#### Opción B: PostgreSQL externo (producción)

```yaml
# docker-compose.yml (dev)
backend:
  environment:
    POSTGRES_HOST: postgres  # dev local

# docker-compose.prod.yml
backend:
  environment:
    POSTGRES_HOST: prod-db.example.com  # producción
```

#### Opción C: SQLite para desarrollo (si es POC)

```python
# config.py
USE_SQLITE = os.getenv("USE_SQLITE", "false").lower() == "true"
if USE_SQLITE:
    DB_URL = "sqlite:///./test.db"
else:
    DB_URL = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
```

---

### Problema 2: Variables No Validadas en Startup

**Situación Actual**:
- Backend arranca sin validar si variables requeridas están presentes
- Errores solo aparecen cuando se usa la variable

**Mejora Recomendada**:

```python
# backend/server.py

def validate_config():
    """Valida que todas las variables requeridas estén configuradas."""
    required = [
        ("POSTGRES_PASSWORD", settings.POSTGRES_PASSWORD),
        ("SESSION_JWT_SECRET", settings.SESSION_JWT_SECRET),
    ]
    
    errors = []
    for name, value in required:
        if not value:
            errors.append(f"❌ {name} no está configurado")
    
    if errors:
        print("\n".join(errors))
        print("\nRevisa .env o variables de entorno")
        sys.exit(1)
    else:
        print("✅ Configuración validada correctamente")
        print(f"   📦 Base de datos: {settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}")
        print(f"   🔐 Entra: {'habilitado' if settings.entra_enabled else 'deshabilitado'}")
        print(f"   🔍 Google: {'habilitado' if settings.google_enabled else 'deshabilitado'}")

if __name__ == "__main__":
    validate_config()
    uvicorn.run("server:api", host="0.0.0.0", port=8000, reload=True)
```

---

### Problema 3: .dockerignore Incompletos

**Estado Actual**: Solo ignora `__pycache__` y `.venv`

**Mejorado**:

#### backend/.dockerignore
```
# Versión control
.git
.gitignore

# Python
__pycache__
.venv
*.pyc
*.pyo
*.egg-info
.pytest_cache
.coverage

# IDE
.vscode
.idea
*.swp
*.swo

# Sistema operativo
.DS_Store
Thumbs.db

# Desarrollo local
.env
.env.local
*.log
```

#### frontend/.dockerignore
```
# Versión control
.git
.gitignore

# Node
node_modules
npm-debug.log
yarn-error.log

# Build
dist
.next
.nuxt

# IDE
.vscode
.idea
*.swp
*.swo

# Sistema operativo
.DS_Store
Thumbs.db

# Desarrollo local
.env
.env.local

# Docker
.dockerignore
Dockerfile
docker-compose.yml
```

---

## 🎯 Configuración Mejorada (Propuesta)

### docker-compose.yml (VERSIÓN 2 - CON PostgreSQL)

```yaml
version: '3.8'

services:
  # Base de datos PostgreSQL
  postgres:
    image: postgres:16-alpine
    container_name: entra-auth-postgres
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-confluence}
      POSTGRES_USER: ${POSTGRES_USER:-confluence}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-confluence}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - app-network
    restart: unless-stopped

  # Backend FastAPI
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: entra-auth-backend
    env_file: .env
    environment:
      POSTGRES_HOST: postgres  # Nombre del servicio en la red
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "8000:8000"
    networks:
      - app-network
    restart: unless-stopped
    volumes:
      # Opcional: para desarrollo con cambios en vivo
      - ./backend:/app
    command: uvicorn server:api --host 0.0.0.0 --port 8000 --reload

  # Frontend Nginx + React
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: entra-auth-frontend
    env_file: .env
    ports:
      - "3000:80"
    depends_on:
      - backend
    networks:
      - app-network
    restart: unless-stopped

networks:
  app-network:
    driver: bridge

volumes:
  postgres_data:
    driver: local
```

**Cambios principales**:
- ✅ Agrega servicio PostgreSQL
- ✅ Healthcheck para esperar a que BD esté lista
- ✅ Networks explícitas (mejor aislamiento)
- ✅ Container names específicos (debugging)
- ✅ Restart policy (auto-recuperación)
- ✅ Volúmenes nombrados (persist BD)
- ✅ Volumen de desarrollo opcional (cambios en vivo)

---

### backend/Dockerfile (VERSIÓN 2 - CON VALIDACIÓN)

```dockerfile
FROM python:3.12-slim

WORKDIR /app

# Instalar dependencias del SO
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copiar y instalar requerimientos
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar aplicación
COPY config.py .
COPY server.py .
COPY app ./app

EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Comando de entrada
CMD ["uvicorn", "server:api", "--host", "0.0.0.0", "--port", "8000"]
```

**Mejoras**:
- ✅ Instala `postgresql-client` (para debugging)
- ✅ Agrega HEALTHCHECK para verificar que servidor está listo
- ✅ Mejor estructura de capas (cacheable)

---

### frontend/Dockerfile (VERSIÓN 2 - MEJORADO)

```dockerfile
# ---- build stage ----
FROM node:22-alpine AS build

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm ci --frozen-lockfile

# Copiar código fuente
COPY . .

# Build de producción
RUN npm run build

# ---- runtime stage ----
FROM nginx:1.27-alpine

# Copiar configuración de nginx
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

# Copiar script de runtime
COPY 40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh

# Copiar aplicación compilada
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1
```

**Mejoras**:
- ✅ `npm ci` en lugar de `npm install` (reproducible)
- ✅ `--frozen-lockfile` (asegura versiones exactas)
- ✅ HEALTHCHECK para verificar que nginx está respondiendo
- ✅ Script de runtime se ejecuta automáticamente

---

## 📊 Comparativa de Configuraciones

| Aspecto | Actual | Propuesta | Beneficio |
|--------|--------|-----------|-----------|
| **BD en Compose** | ❌ No | ✅ Sí | Standalone setup |
| **Healthchecks** | ❌ No | ✅ Sí | Auto-recovery |
| **Networks explícitas** | ❌ No | ✅ Sí | Aislamiento |
| **Volumes BD** | ❌ No | ✅ Sí | Persistencia |
| **postgresql-client** | ❌ No | ✅ Sí | Debugging |
| **Restart policy** | ❌ No | ✅ Sí | Resiliencia |
| **Dev mode (reload)** | ❌ No | ✅ Sí | Hot reload |

---

## 🚀 Cómo Implementar las Mejoras

### Paso 1: Backup
```bash
cp docker-compose.yml docker-compose.yml.backup
```

### Paso 2: Reemplazar docker-compose.yml
```bash
# Copiar la nueva versión con PostgreSQL
# Verificar que .env tiene POSTGRES_PASSWORD
```

### Paso 3: Actualizar Dockerfiles
```bash
# Copiar nuevos Dockerfiles a backend/ y frontend/
# Copiar .dockerignore mejorados
```

### Paso 4: Limpiar volúmenes viejos
```bash
docker-compose down -v  # Elimina volúmenes anteriores
```

### Paso 5: Probar
```bash
docker-compose up --build

# En otra terminal:
curl http://localhost:8000/health
curl http://localhost:3000
```

---

## ⚙️ Troubleshooting

| Problema | Causa | Solución |
|----------|-------|----------|
| `Connection refused: postgres` | BD no lista | Revisa `docker-compose logs postgres` |
| `nginx: bad response` | Backend no responde | Revisa healthcheck del backend |
| `permission denied: 40-runtime-config.sh` | Script no ejecutable | `chmod +x` en Dockerfile |
| `POSTGRES_PASSWORD required` | Variable no seteada | Revisa `.env` tiene valor |

---

## 📝 Checklist de Implementación

- [ ] Respaldar configuración actual
- [ ] Actualizar docker-compose.yml
- [ ] Actualizar Dockerfiles (backend + frontend)
- [ ] Actualizar .dockerignore files
- [ ] Probar: `docker-compose up --build`
- [ ] Verificar endpoints responden
- [ ] Revisar logs: `docker-compose logs -f`
- [ ] Documentar cambios en CHANGELOG_CONFIG.md

