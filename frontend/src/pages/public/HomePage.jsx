import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Package, Info, Sparkles, Zap } from 'lucide-react';
import { Show } from '../../components/Show';

const PROVIDERS = { 
  entra: 'Microsoft Entra ID', 
  google: 'Google', 
  local: 'usuario/contraseña' 
};

function decodeJwt(token) {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b64));
  } catch {
    return null;
  }
}

export default function HomePage() {

  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const token = localStorage.getItem('token') || '';

  async function call(fn) {
    try {
      setResult({ ok: true, text: JSON.stringify(await fn(), null, 2) });
    } catch (err) {
      setResult({ ok: false, text: err.message });
    }
  }

  return (
    <> 
      <div className="mx-auto">
        
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-4">Bienvenido a nuestra aplicación</h1>
          <p className="text-lg text-muted-foreground">
            Una plataforma moderna para gestionar tu cuenta y acceder a funcionalidades exclusivas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-2">Seguro</h3>
            <p className="text-sm text-muted-foreground">
              Autenticación con Entra ID, Google y usuario/contraseña.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-2">Rápido</h3>
            <p className="text-sm text-muted-foreground">
              Interfaz intuitiva y responsiva para todos los dispositivos.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-2">Confiable</h3>
            <p className="text-sm text-muted-foreground">
              Gestión robusta de roles y permisos para tu tranquilidad.
            </p>
          </div>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Explora más</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <NavLink
              to="/about"
              className="p-4 rounded-lg border border-border bg-card hover:bg-muted transition text-center font-medium"
            >
              <Info className="inline mr-2 size-4 align-text-bottom" />
              Sobre nosotros
            </NavLink>
            <NavLink
              to="/features"
              className="p-4 rounded-lg border border-border bg-card hover:bg-muted transition text-center font-medium"
            >
              <Zap className="inline mr-2 size-4 align-text-bottom" />
              Características
            </NavLink>
          </div>
        </div>

        <Show when={!user}>
          <div className="p-6 rounded-lg border border-border bg-background text-center">
            <h2 className="text-xl font-bold mb-4">¿Listo para comenzar?</h2>
            <p className="text-muted-foreground mb-4">
              Inicia sesión con tu cuenta para acceder a todas las funcionalidades.
            </p>
            <NavLink
              to="/login"
              className="inline-block px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition font-medium"
            >
              Iniciar sesión
            </NavLink>
          </div>
        </Show>

      </div>

      <Show when={user}>
        <div className="mx-auto w-full rounded-lg border border-border bg-card p-7">
          <h2 className="text-2xl font-semibold mb-4">Hola, {user?.name || user?.username} 👋</h2>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span
              className={`rounded-full px-2.5 py-0.5 font-medium ${
                user?.role === 'admin'
                  ? 'bg-primary/20 text-primary'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              Rol: {user?.role}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-muted-foreground">
              Origen: {PROVIDERS[user?.provider] ?? user?.provider}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => call(api.getMe)}
              className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              GET /auth/me
            </button>
            <button
              onClick={() => call(api.adminPing)}
              className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              GET /admin/ping (solo admin)
            </button>
          </div>

          {result && (
            <pre
              className={`mt-4 overflow-auto rounded-lg p-3 text-xs leading-relaxed break-all whitespace-pre-wrap ${
                result.ok
                  ? 'bg-background text-foreground'
                  : 'border border-destructive/50 bg-destructive/5 text-destructive'
              }`}
            >
              {result.ok ? result.text : `❌ ${result.text}`}
            </pre>
          )}

          <h3 className="mt-8 mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Tu token de sesión (emitido por el backend)
          </h3>
          <pre className="overflow-auto rounded-lg bg-background p-3 text-xs leading-relaxed break-all whitespace-pre-wrap">
            {token}
          </pre>

          <h3 className="mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Payload decodificado
          </h3>
          <pre className="overflow-auto rounded-lg bg-background p-3 text-xs leading-relaxed">
            {JSON.stringify(decodeJwt(token), null, 2)}
          </pre>
        </div>
      </Show>

    </>
  );
}
