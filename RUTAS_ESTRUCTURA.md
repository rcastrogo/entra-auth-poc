# Mapa de rutas y permisos

```
┌─ / (HomePage)
│  ├─ /about (AboutPage)
│  ├─ /features (FeaturesPage)
│  └─ /contact (ContactPage)
│     [PublicLayout - Header + Footer]
│
├─ /login (LoginPage) [GuestGuard + LoginLayout - Solo login]
│
└─ [AuthGuard - Requiere autenticación]
   │
   ├─ /dashboard (DashboardPage)
   ├─ /profile (ProfilePage)
   ├─ /settings (SettingsPage)
   ├─ /notifications (NotificationsPage)
   │  [AppLayout - Header + Footer - Para usuarios normales]
   │
   └─ [AdminGuard - Requiere rol: admin]
      ├─ /admin/dashboard (AdminDashboardPage)
      ├─ /admin/users (AdminUsersPage)
      ├─ /admin/settings (AdminSettingsPage)
      └─ /admin/logs (AdminLogsPage)
         [AdminLayout - Header + Sidebar - Para administradores]
```

## Matriz de acceso

| Ruta | Anónimo | Usuario | Admin | Descripción |
|------|---------|---------|-------|-------------|
| / | ✅ | ✅ | ✅ | Página de inicio pública |
| /about | ✅ | ✅ | ✅ | Información de la empresa |
| /features | ✅ | ✅ | ✅ | Características del producto |
| /contact | ✅ | ✅ | ✅ | Formulario de contacto |
| /login | ✅ | ❌* | ❌* | Página de login (*redirige si ya autenticado) |
| /dashboard | ❌ | ✅ | ✅ | Panel de usuario |
| /profile | ❌ | ✅ | ✅ | Perfil personal |
| /settings | ❌ | ✅ | ✅ | Configuración de cuenta |
| /notifications | ❌ | ✅ | ✅ | Centro de notificaciones |
| /admin/* | ❌ | ❌ | ✅ | Funciones administrativas |

## Flujo de guardias

```
Request a ruta
    ↓
¿Es ruta pública? → Sí → PublicLayout → ✅ Render
    ↓ No
¿Es /login? → Sí → ¿Autenticado? → Sí → Redirige a /dashboard
         → No → LoginLayout → ✅ Render
    ↓
¿Autenticado? → No → Redirige a /login
    ↓ Sí
¿Es ruta admin? → No → AppLayout → ✅ Render
    ↓ Sí
¿Es admin? → Sí → AdminLayout → ✅ Render
    ↓ No
Redirige a /dashboard
```

## Componentes por sección

### Rutas Públicas
- Accesibles sin autenticación
- Layout simple con Header y Footer
- Para información general sobre la aplicación

### Rutas de Autenticación
- Página de login con 3 opciones:
  - Entra ID (Microsoft)
  - Google Sign-In
  - Usuario/Contraseña local
- Layout minimalista sin distracciones

### Rutas de Usuario
- Accessibles solo para usuarios autenticados
- Panel principal con información de cuenta
- Gestión de perfil y configuración
- Centro de notificaciones
- Layout con Header y Footer consistente

### Rutas de Administración
- Accesibles solo para usuarios con rol admin
- Panel de control del sistema
- Gestión de usuarios
- Configuración de sistema
- Registros de auditoría
- Layout diferenciado con Header + Sidebar

## Notas importantes

- El logout se realiza desde cualquier pantalla autenticada (Header)
- La verificación de autenticación ocurre en el AuthContext
- Los guards de cliente son solo protección UX; el backend debe validar todos los accesos
- El token se almacena en localStorage y se envía con cada request
- El tema (claro/oscuro) se mantiene globalmente via ThemeProvider
