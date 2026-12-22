// Runtime (Docker: /config.js) con fallback a .env.local de Vite.
// clientId y tenantId NO son secretos (viajan en la URL de login).
const cfg = window.RUNTIME_CONFIG ?? {};
const clientId = cfg.VITE_MICROSOFT_CLIENT_ID || import.meta.env.VITE_MICROSOFT_CLIENT_ID || '';
const tenantId = cfg.VITE_MICROSOFT_TENANT_ID || import.meta.env.VITE_MICROSOFT_TENANT_ID || '';

export const googleClientId = cfg.VITE_GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const googleEnabled = Boolean(googleClientId);

export const entraEnabled = Boolean(clientId && tenantId);

export const msalConfig = {
  auth: {
    // Valores de relleno si no hay Entra configurado, para que MSAL pueda construirse
    clientId: clientId || '00000000-0000-0000-0000-000000000000',
    authority: `https://login.microsoftonline.com/${tenantId || 'common'}`,
    // Volvemos a /login, donde se procesa la respuesta.
    // Debe estar registrada TAL CUAL en Azure (plataforma "Single-page application").
    redirectUri: `${window.location.origin}${import.meta.env.BASE_URL}login`,
    navigateToLoginRequestUrl: false,
  },
};

// Solo scopes OIDC: queremos el ID token (aud = nuestro clientId), que es lo que valida el backend.
// Con "User.Read" obtendrías un access token para Microsoft Graph, que NO sirve para esto.
export const loginRequest = {
  scopes: ['openid', 'profile', 'email'],
  prompt: 'select_account',
};
