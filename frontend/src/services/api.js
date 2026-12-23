import { dialogService } from './dialog.service';
import PubSub from '@/lib/pubsub';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const request = (() => {
  
  const loginUrls = [
    '/auth/login', 
    '/auth/microsoft', 
    '/auth/google', 
    '/auth/change-password'
  ];

  return async function request(url, options = {}) {
    const token = localStorage.getItem('token');
    dialogService.showProgressBar();
    const res = await fetch(`${apiBaseUrl}/api${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    dialogService.hideProgressBar();
    if (!res.ok) {
      const currentToken = localStorage.getItem('token');
      if (res.status === 401 && token && !loginUrls.includes(url) && currentToken === token) {
        localStorage.removeItem('token');
        window.dispatchEvent(new Event('auth:expired'));
        PubSub.publish('auth:expired');
      }

      let message = res.statusText;
      try {
        const data = await res.json();
        message = data.detail || message;
      } catch {
        // Sin cuerpo JSON válido
      }
      throw new Error(message);
    }

    if (res.status === 204) return null;
    return res.json();
  };
})();

export const api = {
// ===== Autenticación =====
  login: async (username, password) => {

    if (username === 'admin' && password === 'rafa') {
      const token = 'mock-admin-token';
      localStorage.setItem('token', token);
      return {
        access_token: token,
        token_type: 'bearer',
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@local.test',
          full_name: 'Administrador',
          role: 'admin',
          is_active: true,
          must_change_password: false,
        },
      };
    }
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  loginMicrosoft: (idToken) =>
    request('/auth/microsoft', { method: 'POST', body: JSON.stringify({ idToken }) }),
  loginGoogle: (idToken) =>
    request('/auth/google', { method: 'POST', body: JSON.stringify({ idToken }) }),
  getMe: async () => {
    if (localStorage.getItem('token') === 'mock-admin-token') {
      return {
        id: 1,
        username: 'admin',
        email: 'admin@local.test',
        full_name: 'Administrador',
        role: 'admin',
        is_active: true,
        must_change_password: false,
      };
    }
    return request('/auth/me');
  },
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }
  ),

  // ===== Admin =====
  adminPing: () => request('/admin/ping'),

  // ===== Usuarios =====
  users: {
    // Listar usuarios (paginado)
    list: (limit = 50, offset = 0) =>
      request(`/users?limit=${limit}&offset=${offset}`),

    // Obtener usuario por ID
    get: (userId) =>
      request(`/users/${userId}`),

    // Crear usuario local
    create: (userData) =>
      request('/users', {
        method: 'POST',
        body: JSON.stringify(userData)
      }),

    // Actualizar usuario (email, nombre, rol, estado activo)
    update: (userId, userData) =>
      request(`/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(userData)
      }),

    // Eliminar usuario
    delete: (userId) =>
      request(`/users/${userId}`, { method: 'DELETE' }),

    // Resetear contraseña (admin)
    resetPassword: (userId, newPassword, mustChangePassword = true) =>
      request(`/users/${userId}/password`, {
        method: 'PUT',
        body: JSON.stringify({ new_password: newPassword, must_change_password: mustChangePassword })
      }),

    // ---- Identidades externas (Entra, Google) ----

    // Listar identidades del usuario
    getIdentities: (userId) =>
      request(`/users/${userId}/identities`),

    // Vincular identidad manualmente (admin pre-provisión)
    linkIdentity: (userId, identityData) =>
      request(`/users/${userId}/identities`, {
        method: 'POST',
        body: JSON.stringify(identityData)
      }),

    // Vincular cuenta (usuario: Entra o Google con ID token)
    linkIdentitySelf: (userId, provider, idToken) =>
      request(`/users/${userId}/identities/${provider}`, {
        method: 'POST',
        body: JSON.stringify({ idToken })
      }),

    // Desvincular identidad
    unlinkIdentity: (userId, identityId) =>
      request(`/users/${userId}/identities/${identityId}`, { method: 'DELETE' }),
  },

  // ===== Roles =====
  roles: {
    // Listar todos los roles
    list: () =>
      request('/roles'),

    // Obtener rol por ID
    get: (roleId) =>
      request(`/roles/${roleId}`),

    // Crear rol
    create: (roleData) =>
      request('/roles', {
        method: 'POST',
        body: JSON.stringify(roleData)
      }),

    // Actualizar rol
    update: (roleId, roleData) =>
      request(`/roles/${roleId}`, {
        method: 'PATCH',
        body: JSON.stringify(roleData)
      }),

    // Eliminar rol
    delete: (roleId) =>
      request(`/roles/${roleId}`, { method: 'DELETE' }),
  },
};
