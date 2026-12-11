import { NavLink } from 'react-router-dom';
import PaletteSwitcher from './PaletteSwitcher';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { Show } from './Show';
import {
  Home,
  Mail,
  User,
  Info,
  Settings,
  Zap,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';

export default function Header() {
  const { user } = useAuth();
  const isAdmin = Boolean(user && user.role === 'admin');

  const navLinkClass = (extra = '') => ({ isActive }) =>
    cn(
      'relative inline-flex h-9 items-center justify-center rounded-full border px-3 text-sm font-medium',
      'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      extra,
      isActive
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-border text-card-foreground hover:bg-muted'
    );

  return (
    <>
      <header className="border-b border-border bg-card/60">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Aceleradores
          </h1>
        </div>
      </header>

      <nav
        aria-label="Navegación principal"
        className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur"
      >
      <div className="mx-auto flex items-center gap-1.5 px-4 py-2">
          <NavLink to="/" end className={navLinkClass()}>
            <Home className="size-4 shrink-0" />
            <span className="ml-2 hidden sm:inline">Inicio</span>
          </NavLink>

          <Show when={user}>
            <NavLink to="/dashboard" className={navLinkClass()}>
              <LayoutDashboard className="size-4 shrink-0" />
              <span className="ml-2 hidden sm:inline">Panel</span>
            </NavLink>
            <NavLink to="/settings" className={navLinkClass()}>
              <Settings className="size-4 shrink-0" />
              <span className="ml-2 hidden sm:inline">Configuración</span>
            </NavLink>
          </Show>

          <NavLink to="/features" end className={navLinkClass()}>
            <Zap className="size-4 shrink-0" />
            <span className="ml-2 hidden lg:inline">Características</span>
          </NavLink>

          <NavLink to="/contact" end className={navLinkClass()}>
            <Mail className="size-4 shrink-0" />
            <span className="ml-2 hidden lg:inline">Contacto</span>
          </NavLink>

          <NavLink to="/about" end className={navLinkClass()}>
            <Info className="size-4 shrink-0" />
            <span className="ml-2 hidden lg:inline">Acerca de</span>
          </NavLink>

          <div className="ml-auto flex items-center gap-1.5">
            <PaletteSwitcher />

            <Show when={user}>
              <NavLink
                to="/profile"
                aria-label="Perfil"
                title="Perfil"
                className={navLinkClass('px-2.5')}
              >
                <User className="size-4 shrink-0" />
              </NavLink>
            </Show>

            <Show when={isAdmin}>
              <NavLink
                to="/admin"
                aria-label="Administración"
                title="Administración"
                className={navLinkClass('px-2.5')}
              >
                <ShieldCheck className="size-4 shrink-0" />
              </NavLink>
            </Show>
          </div>
        </div>
      </nav>
    </>




  );
}