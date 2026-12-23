import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { Zap } from 'lucide-react';
import { loginRequest, entraEnabled, googleEnabled } from '@/authConfig';
import GoogleButton from '@/components/auth/GoogleButton';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { LoadingPage } from './LoadingPage';
import { Card, Button, Field, Input, ErrorBanner } from '@/components/ui/ui';
import HeaderBackground  from '@/components/layout/HeaderBackground';
import PaletteDots from '@/components/theme/PaletteDots';
import ThemeToggle, { FxToggle } from '@/components/theme/ThemeToggle';

function Header() {
  return (
    <div className="mb-2 flex flex-col items-center text-center relative bg-background/40 border border-border py-2 rounded-3xl">
      
      <span className="relative grid size-10 place-items-center">
        <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping [animation-duration:2.5s]" />
        <span className="relative grid size-10 place-items-center rounded-full bg-primary/80 text-background">
          <Zap className="size- motion-safe:animate-pulse" fill="currentColor" aria-hidden="true" />
        </span>
      </span>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Aceleradores</h1>
      <p className="mb-1 text-xs text-muted-foreground">Inicia sesión para continuar.</p>
      <HeaderBackground className="rounded-3xl" />
    </div>
  );
}

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('rafa');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(entraEnabled); // true mientras comprobamos si volvemos de Microsoft

  const { login } = useAuth();
  const { instance } = useMsal();
  const navigate = useNavigate();
  const started = useRef(false); // evita el doble efecto de StrictMode en dev

  const goAfterLogin = (user) =>
    navigate(user.mustChangePassword ? '/change-password' : '/dashboard', { replace: true });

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
        goAfterLogin(data.user);
      })
      .catch((err) => {
        console.error('[AUTH]', err);
        setError(err?.message || 'Error en el login con Microsoft');
        setIsLoading(false);
      });
  }, [instance, login, navigate]);

  // Flujo común: ejecuta la llamada de login y gestiona estado/errores
  async function run(fn) {
    setError('');
    setIsLoading(true);
    try {
      const data = await fn();
      login(data.token, data.user);
      goAfterLogin(data.user);
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión');
      setIsLoading(false);
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    run(() => api.login(username, password));
  };

  const handleGoogle = (idToken) => run(() => api.loginGoogle(idToken));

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

  if (isLoading) return <LoadingPage />;

  return (
    <Card className="mx-auto w-full p-5 max-w-90">
      <Header />
      <hr className="mb-2 border-border" />
      <div className="flex justify-center items-center-safe gap-2 zoom-75">        

        <ThemeToggle className="size-9" />   
        <div className="border-r h-9" />
        <FxToggle className="size-9" />
        <div className="border-r h-9" />     
        <PaletteDots /> 
      </div>
      <hr className="my-2 border-border" />
      <ErrorBanner error={error} />
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Usuario" htmlFor="u">
          <Input
            id="u"
            type="text"
            required
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>

        <Field label="Contraseña" htmlFor="p">
          <Input
            id="p"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Button type="submit" className="w-full">Entrar</Button>
      </form>

      {(entraEnabled || googleEnabled) && (
        <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          o
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      <div className="space-y-2">
        {entraEnabled && (
          <Button variant="outline" className="w-full" onClick={handleMicrosoftLogin}>
            Iniciar sesión con Microsoft
          </Button>
        )}

        {googleEnabled && (
          <GoogleButton
            onCredential={handleGoogle}
            text="signin_with"
            type="standard"
            shape="rectangular"
            logo_alignment="center"
            size="medium"
            theme="outline"
          />
        )}
      </div>

      <Button variant="ghost" className="mt-3 w-full" onClick={() => navigate('/')}>
        Cancelar
      </Button>
    </Card>
  );
}