import { NavLink } from 'react-router-dom';
import PaletteSwitcher from '@/components/theme/PaletteSwitcher';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Show } from '@/components/ui/Show';
import Logo from '@/components/layout/Logo';
import HeaderBackground from './HeaderBackground';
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

import { useSyncExternalStore } from 'react';
import { getSnapshot, subscribe } from '../../services/dialog.service';

export default function Header() {
  const { user } = useAuth();
  const isAdmin = Boolean(user && user.role === 'admin');
  const { loading } = useSyncExternalStore(subscribe, getSnapshot);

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
      <header className="border-b border-border bg-background/90 relative">
        <HeaderBackground />
        <Logo loading={loading} />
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
          {loading > 0 && (
            <div className="fixed inset-x-0 bottom-0 h-px overflow-hidden bg-primary/25" style={{ zIndex: 9999 }} role="progressbar" aria-label="Cargando">
              <div className="dlg-progress h-full w-full bg-primary/85" />       
            </div>
          )}
        </div>
      </nav>
    </>




  );
}