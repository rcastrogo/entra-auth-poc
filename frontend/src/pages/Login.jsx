import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { loginRequest, entraEnabled, googleEnabled } from '../authConfig';
import GoogleButton from '../components/GoogleButton';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(entraEnabled); // true mientras comprobamos si volvemos de Microsoft

  const { login } = useAuth();
  const { instance } = useMsal();
  const navigate = useNavigate();
  const started = useRef(false); // evita el doble efecto de StrictMode en dev

  // ── Camino Entra ID, paso 2: al volver de Microsoft ──
  // handleRedirectPromise devuelve resultado SOLO si venimos de un redirect; si no, null.
  useEffect(() => {
    if (!entraEnabled || started.current) return;
    started.current = true;

    instance
      .handleRedirectPromise()
      .then(async (result) => {
        if (!result?.idToken) {
          setIsLoading(false);
          return;
        }
        // El backend valida el ID token y nos devuelve SU token (igual que en el login local)
        const data = await api.loginMicrosoft(result.idToken);
        login(data.token, data.user);
        navigate('/');
      })
      .catch((err) => {
        console.error('[AUTH]', err);
        setError(err?.message || 'Error en el login con Microsoft');
        setIsLoading(false);
      });
  }, [instance, login, navigate]);

  // ── Camino usuario/contraseña ──
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const data = await api.login(username, password);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  }

  // ── Camino Google: el botón entrega un ID token en un callback JS (sin redirect) ──
  async function handleGoogle(idToken) {
    setError('');
    setIsLoading(true);
    try {
      const data = await api.loginGoogle(idToken);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  }

  // ── Camino Entra ID, paso 1: redirigir a Microsoft ──
  async function handleMicrosoftLogin() {
    setError('');
    setIsLoading(true);
    try {
      await instance.loginRedirect(loginRequest);
    } catch (err) {
      setError(err?.message || 'Error iniciando el login con Microsoft');
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-lg border border-border bg-card p-8 flex flex-col items-center gap-4 text-center">
        <h2 className="text-xl font-semibold">Cargando…</h2>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-muted border-t-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm rounded-lg border border-border bg-card p-8">
      <h2 className="text-2xl font-semibold text-center">Iniciar sesión</h2>
      <hr className="my-5 border-border" />
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="u" className="mb-2 block text-sm font-medium">
            Usuario
          </label>
          <input
            id="u"
            type="text"
            required
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div>
          <label htmlFor="p" className="mb-2 block text-sm font-medium">
            Contraseña
          </label>
          <input
            id="p"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          Entrar
        </button>
        
      </form>

      {(entraEnabled || googleEnabled) && (
        <div className="my-5 flex items-center gap-3 text-xs uppercase text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          o
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      {entraEnabled && (
        <button
          type="button"
          onClick={handleMicrosoftLogin}
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
        >
          Entrar con Microsoft
        </button>
      )}

      {googleEnabled && <GoogleButton onCredential={handleGoogle} />}

      <hr className="my-5 border-border" />
      <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          Cancelar
      </button>

      <p className="mt-6 text-xs text-muted-foreground">
        Usuarios de prueba:{' '}
        <code className="rounded bg-muted px-1 font-mono">admin / admin123</code> ·{' '}
        <code className="rounded bg-muted px-1 font-mono">demo / demo123</code>
      </p>

    </div>
  );
}