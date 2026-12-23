import { NavLink } from 'react-router-dom';
import RouteOutlet from './RouteOutlet';
import Header from '../components/layout/Header';
import {User, UserCog, Settings, FileText,  Rows2, BarChart, Users} from 'lucide-react';
import { cn } from '../lib/utils';

const sidebarLink = (extra = '') => ({ isActive }) =>
    cn(
      'block rounded-md px-3 py-2 text-sm transition',
      extra,
      isActive
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted'
    );

export default function AdminLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <div className="flex flex-1">
        <aside className="flex w-64 shrink-0 flex-col gap-1 border-r border-border bg-background p-4">
          <NavLink to="/admin" end className={sidebarLink()}>
            <BarChart className="inline mr-2 size-4 align-text-bottom" />
            Resumen
          </NavLink>
          <NavLink to="/admin/users" className={sidebarLink()}>
            <Users className="inline mr-2 size-4 align-text-bottom" />
            Usuarios
          </NavLink>
          <NavLink to="/admin/roles" className={sidebarLink()}>
            <UserCog className="inline mr-2 size-4 align-text-bottom" />
            Roles
          </NavLink>
          <NavLink to="/admin/settings" className={sidebarLink()}>
            <Settings className="inline mr-2 size-4 align-text-bottom" />
            Configuración
          </NavLink>
          <NavLink to="/admin/logs" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Registros
          </NavLink>
          <hr className="my-2 border-border" />
          <NavLink to="/admin/dialog-examples" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Diálogos
          </NavLink>
          <NavLink to="/admin/ui-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            UI.js
          </NavLink>
          <NavLink to="/admin/popover-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Popover
          </NavLink>
          <NavLink to="/admin/menu-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Menús
          </NavLink>
          <NavLink to="/admin/table-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Tablas
          </NavLink>
          <NavLink to="/admin/background-fx-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Efectos de Fondo
          </NavLink>
          <NavLink to="/admin/dashboard-example" className={sidebarLink()}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Dashboard
          </NavLink>
        </aside>
        <main className="flex-1 p-4">
          <RouteOutlet />
        </main>
      </div>
    </div>
  );
}
