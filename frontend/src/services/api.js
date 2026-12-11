async function request(url, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch { /* sin cuerpo JSON */ }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  login: (username, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  // Se envía el ID token; el backend lee el email/nombre de SUS claims, no del cliente
  loginMicrosoft: (idToken) =>
    request('/auth/microsoft', { method: 'POST', body: JSON.stringify({ idToken }) }),
  loginGoogle: (idToken) =>
    request('/auth/google', { method: 'POST', body: JSON.stringify({ idToken }) }),
  getMe: () => request('/auth/me'),
  adminPing: () => request('/admin/ping'),
};
