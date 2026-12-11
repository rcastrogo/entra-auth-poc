# Nueva estructura de rutas y layouts

## Resumen de cambios

Se ha refactorizado completamente la estructura del frontend para seguir un patrón de rutas más organizado y escalable.

## Estructura de Layouts

### 1. **PublicLayout** (`layouts/PublicLayout.jsx`)
- Usado para rutas públicas (sin autenticación requerida)
- Incluye Header y Footer
- Rutas:
  - `/` - HomePage (índice)
  - `/about` - Sobre nosotros
  - `/features` - Características
  - `/contact` - Contacto

### 2. **LoginLayout** (`layouts/LoginLayout.jsx`)
- Usado para la página de login
- Sin Header ni Footer
- Contenido centrado en la pantalla
- Rutas:
  - `/login` - Página de inicio de sesión

### 3. **AppLayout** (`layouts/AppLayout.jsx`)
- Usado para usuarios autenticados (rol: user)
- Incluye Header y Footer
- Acceso a funcionalidades de usuario normal
- Rutas:
  - `/dashboard` - Panel principal del usuario
  - `/profile` - Perfil personal
  - `/settings` - Configuración de usuario
  - `/notifications` - Centro de notificaciones

### 4. **AdminLayout** (`layouts/AdminLayout.jsx`)
- Usado para usuarios administradores (rol: admin)
- Incluye Header superior + Sidebar izquierdo
- Visualmente diferenciado del AppLayout
- Acceso a funcionalidades administrativas
- Rutas:
  - `/admin/dashboard` - Panel de administración
  - `/admin/users` - Gestión de usuarios
  - `/admin/settings` - Configuración del sistema
  - `/admin/logs` - Registros de auditoría

## Componentes principales

### Header (`components/Header.jsx`)
Barra de navegación superior que se adapta según el estado del usuario:
- Si usuario no autenticado: solo muestra logo y PaletteSwitcher
- Si usuario autenticado: muestra navegación, nombre de usuario y botón Salir
- Si usuario es admin: muestra acceso a panel admin

### Footer (`components/Footer.jsx`)
Pie de página simple incluido en PublicLayout y AppLayout

## Guardias de ruta

### GuestGuard
- Permite acceso solo a usuarios NO autenticados
- Redirige a `/dashboard` si ya hay sesión
- Usado para: `/login`

### AuthGuard
- Requiere autenticación
- Redirige a `/login` si no hay sesión
- Usado para: `/dashboard`, `/profile`, `/settings`, `/notifications`

### AdminGuard
- Requiere rol admin
- Redirige a `/dashboard` si no tiene permisos
- Usado para: `/admin/*`

## Páginas públicas

```
pages/public/
├── HomePage.jsx       - Índice principal con CTA
├── AboutPage.jsx      - Información sobre la empresa
├── FeaturesPage.jsx   - Características del producto
└── ContactPage.jsx    - Formulario de contacto
```

## Páginas de usuario autenticado

```
pages/app/
├── DashboardPage.jsx      - Panel de control del usuario
├── ProfilePage.jsx        - Edición de perfil personal
├── SettingsPage.jsx       - Configuración de cuenta y privacidad
└── NotificationsPage.jsx  - Centro de notificaciones
```

## Páginas administrativas

```
pages/admin/
├── AdminDashboardPage.jsx  - Resumen del sistema
├── AdminUsersPage.jsx      - Gestión de usuarios
├── AdminSettingsPage.jsx   - Configuración del sistema
└── AdminLogsPage.jsx       - Registros de auditoría
```

## Funcionalidades mantenidas

✅ Autenticación con Entra ID
✅ Autenticación con Google
✅ Autenticación local (usuario/contraseña)
✅ Manejo de sesiones
✅ Gestión de roles (user, admin)
✅ Protección de rutas
✅ Tema claro/oscuro

## Estilo

- Utiliza clases Tailwind CSS
- Colores: `bg-background` y `bg-card` como colores base
- Componentes simples y reutilizables
- Interfaz limpia y minimalista

## Flujo de autenticación

1. Usuario sin autenticación accede a `/` → PublicLayout
2. Usuario hace clic en "Iniciar sesión" → Redirige a `/login`
3. En `/login` elige método: Entra ID, Google o usuario/contraseña
4. Backend valida y devuelve token + userData
5. AuthContext almacena token en localStorage y usuario en estado
6. Usuario redirige a `/dashboard`
7. Si es admin, puede acceder a `/admin/*`

## Notas de desarrollo

- Todas las páginas usan lazy loading con Suspense
- LoadingPage se muestra mientras se cargan componentes
- Guards verifican estado de autenticación antes de renderizar
- Protección real está en el backend (guards son solo protección del cliente)
