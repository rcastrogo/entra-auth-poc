# 📡 API Frontend - Referencia de Endpoints

Documentación de cómo usar los endpoints del backend desde el frontend.

## 📋 Estructura

```javascript
import { api } from '@/services/api';

// Autenticación
api.login(username, password)
api.loginMicrosoft(idToken)
api.loginGoogle(idToken)
api.getMe()

// Admin
api.adminPing()

// Usuarios
api.users.list(limit, offset)
api.users.get(userId)
api.users.create(userData)
api.users.update(userId, userData)
api.users.delete(userId)
api.users.resetPassword(userId, newPassword, mustChangePassword)

// Identidades (Entra/Google)
api.users.getIdentities(userId)
api.users.linkIdentity(userId, identityData)
api.users.linkIdentitySelf(userId, provider, idToken)
api.users.unlinkIdentity(userId, identityId)

// Roles
api.roles.list()
api.roles.get(roleId)
api.roles.create(roleData)
api.roles.update(roleId, roleData)
api.roles.delete(roleId)
```

---

## 🔐 Autenticación

Todos los endpoints requieren token Bearer. El token se obtiene en login y se guarda en `localStorage`.

```javascript
// Login local
const { token, user } = await api.login('admin', 'admin123');
localStorage.setItem('token', token);

// Login Microsoft (Entra ID)
const { token, user } = await api.loginMicrosoft(idToken);
localStorage.setItem('token', token);

// Login Google
const { token, user } = await api.loginGoogle(idToken);
localStorage.setItem('token', token);

// Obtener usuario actual
const me = await api.getMe();
// { id, username, name, role, provider }
```

---

## 👥 Usuarios

### Listar usuarios (Admin)

```javascript
// Parámetros opcionales
const { items, total, limit, offset } = await api.users.list(
  limit = 50,   // máximo 200
  offset = 0
);

// items es array de UserOut
// { id, username, email, display_name, role_id, role_code, active, created_at, updated_at }
```

### Obtener usuario (Admin o self)

```javascript
// Admin puede ver cualquiera, usuario solo a sí mismo
const user = await api.users.get(userId);
// { id, username, email, display_name, role_id, role_code, active, ... }
```

### Crear usuario (Admin)

```javascript
const newUser = await api.users.create({
  username: 'juan_perez',
  email: 'juan@example.com',
  display_name: 'Juan Pérez',
  password: 'temporal123!',
  role_id: 2,              // O usar role_code en lugar de role_id
  role_code: 'USER',       // O usar role_id en lugar de role_code
  must_change_password: true  // Fuerza cambio en próximo acceso
});
```

### Actualizar usuario (Admin)

```javascript
const updated = await api.users.update(userId, {
  email: 'nuevo@example.com',           // Opcional
  display_name: 'Nuevo Nombre',         // Opcional
  role_id: 3,                           // Opcional (no ambos role_id y role_code)
  active: false                         // Opcional
});
```

### Eliminar usuario (Admin)

```javascript
await api.users.delete(userId);
// No devuelve nada (204 No Content)
```

### Resetear contraseña (Admin)

```javascript
await api.users.resetPassword(
  userId,
  'nuevaContraseña123!',
  true  // fuerza cambio en próximo login
);
```

---

## 🔗 Identidades (Entra ID / Google)

Permite a un usuario tener múltiples formas de acceder (usuario local + Entra + Google).

### Listar identidades del usuario (Admin o self)

```javascript
const identities = await api.users.getIdentities(userId);
// Array de:
// {
//   id: 1,
//   user_id: 5,
//   provider: 'entra',
//   subject_id: 'oid-de-azure',
//   tenant_id: 'tenant-id',
//   email_snapshot: 'user@company.com',
//   linked_at: '2026-12-14T10:30:00'
// }
```

### Vincular identidad manualmente (Admin - pre-provisión)

```javascript
const identity = await api.users.linkIdentity(userId, {
  provider: 'entra',  // o 'google'
  tenant_id: 'd539d4bf-5610-471a-afc2-1c76685cfefa',  // para Entra
  subject_id: 'oid-del-usuario',  // oid (Entra) o sub (Google)
  email_snapshot: 'user@company.com'  // opcional
});
```

### Vincular cuenta (Usuario vincula su propia Entra/Google)

```javascript
// Usuario demuestra control del account con ID token
const identity = await api.users.linkIdentitySelf(
  userId,
  'entra',  // o 'google'
  idToken   // del flujo OAuth
);
```

### Desvincular identidad (Admin o self)

```javascript
await api.users.unlinkIdentity(userId, identityId);
// No devuelve nada (204 No Content)
```

---

## 🎖️ Roles

### Listar roles (Admin)

```javascript
const roles = await api.roles.list();
// Array de:
// { id: 1, code: 'ADMIN', name: 'Administrador', description: '...' }
```

### Obtener rol (Admin)

```javascript
const role = await api.roles.get(roleId);
// { id: 2, code: 'USER', name: 'Usuario', description: '...' }
```

### Crear rol (Admin)

```javascript
const newRole = await api.roles.create({
  code: 'MANAGER',
  name: 'Gestor',
  description: 'Puede gestionar otros usuarios'
});
```

### Actualizar rol (Admin)

```javascript
const updated = await api.roles.update(roleId, {
  name: 'Super Gestor',                    // Opcional
  description: 'Descripción actualizada'   // Opcional
});
```

### Eliminar rol (Admin)

```javascript
await api.roles.delete(roleId);
// No devuelve nada (204 No Content)
```

---

## 🛠️ Ejemplos de Uso Práctico

### Ejemplo 1: Listar y filtrar usuarios

```javascript
import { api } from '@/services/api';

export async function getAdminUsers() {
  try {
    const { items, total } = await api.users.list(50, 0);
    return items.filter(u => u.role_code === 'ADMIN');
  } catch (error) {
    console.error('Error listando usuarios:', error.message);
    return [];
  }
}
```

### Ejemplo 2: Crear usuario y asignar rol

```javascript
export async function createUserWithRole(username, email, roleName) {
  try {
    // 1. Obtener el ID del rol
    const roles = await api.roles.list();
    const role = roles.find(r => r.name === roleName);
    if (!role) throw new Error(`Rol "${roleName}" no existe`);

    // 2. Crear el usuario
    const newUser = await api.users.create({
      username,
      email,
      display_name: username,
      password: `Temporal${Date.now()}!`,
      role_id: role.id,
      must_change_password: true
    });

    return newUser;
  } catch (error) {
    console.error('Error creando usuario:', error.message);
    throw error;
  }
}
```

### Ejemplo 3: Vinculación de cuenta (componente React)

```javascript
import { useCallback } from 'react';
import { api } from '@/services/api';
import { useToast } from '@/components/ui/ui';

export function LinkAccountComponent({ userId, provider }) {
  const toast = useToast();

  const handleLinkAccount = useCallback(async (idToken) => {
    try {
      const identity = await api.users.linkIdentitySelf(
        userId,
        provider,
        idToken
      );
      toast?.success(`Cuenta ${provider} vinculada correctamente`);
      return identity;
    } catch (error) {
      toast?.error(`Error vinculando cuenta: ${error.message}`);
      throw error;
    }
  }, [userId, provider, toast]);

  return handleLinkAccount;
}
```

### Ejemplo 4: Gestión de roles desde Admin Panel

```javascript
export async function manageRole(action, roleId, roleData) {
  try {
    switch (action) {
      case 'CREATE':
        return await api.roles.create(roleData);
      case 'UPDATE':
        return await api.roles.update(roleId, roleData);
      case 'DELETE':
        await api.roles.delete(roleId);
        return null;
      case 'GET':
        return await api.roles.get(roleId);
      default:
        throw new Error(`Acción desconocida: ${action}`);
    }
  } catch (error) {
    console.error(`Error en ${action}:`, error.message);
    throw error;
  }
}
```

---

## ⚠️ Errores Comunes

### "Error: Unauthorized" (401)
- **Causa**: Token expirado o no presente
- **Solución**: 
  ```javascript
  if (!localStorage.getItem('token')) {
    window.location.href = '/login';
  }
  ```

### "Error: Forbidden" (403)
- **Causa**: Usuario no tiene permisos (no es admin para operación admin)
- **Solución**: Verificar rol del usuario antes de permitir acción

### "Error: Not Found" (404)
- **Causa**: Usuario, rol o identidad no existe
- **Solución**: Validar IDs antes de hacer request

### "Error: Conflict" (409)
- **Causa**: Violación de constraint (username duplicado, rol no puede eliminarse, etc.)
- **Solución**: Revisar mensaje de error y validar datos

---

## 📌 Notas de Implementación

### Paginación
Algunos endpoints soportan paginación con `limit` y `offset`:
- Máximo `limit`: 200
- Mínimo: 1
- Defecto: 50

```javascript
// Siguiente página
const { items, total, offset, limit } = await api.users.list(50, offset + 50);
```

### Validaciones Backend
El backend valida:
- Username: único, 3-50 caracteres
- Email: formato válido
- Password: mínimo 8 caracteres con mayúsculas, minúsculas, números y símbolos
- Role: debe existir
- Identity: provider válido (entra/google)

### Manejo de Errores
Todos los errores del backend incluyen un mensaje `detail`:
```javascript
try {
  await api.users.create({ username: 'test' });
} catch (error) {
  console.error(error.message); // "Detail from backend"
}
```

---

## 🔒 Restricciones de Acceso

| Endpoint | Admin | User | Guest |
|----------|-------|------|-------|
| `users.list()` | ✅ | ❌ | ❌ |
| `users.get(own_id)` | ✅ | ✅ | ❌ |
| `users.get(other_id)` | ✅ | ❌ | ❌ |
| `users.create()` | ✅ | ❌ | ❌ |
| `users.update()` | ✅ | ❌ | ❌ |
| `users.delete()` | ✅ | ❌ | ❌ |
| `users.resetPassword()` | ✅ | ❌ | ❌ |
| `users.getIdentities(own)` | ✅ | ✅ | ❌ |
| `users.linkIdentitySelf()` | ✅ | ✅ | ❌ |
| `roles.*` | ✅ | ❌ | ❌ |

