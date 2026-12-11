import { NavLink, Outlet } from 'react-router-dom';
import Header from '../components/Header';
import {User, Settings, FileText,  Rows2, LayoutDashboard, BarChart} from 'lucide-react';

const sidebarLink = ({ isActive }) =>
  `block rounded-md px-3 py-2 text-sm transition ${
    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
  }`;

export default function AdminLayout() {
  return (
    <div className="flex flex-col">
      <Header />
      <div className="flex min-h-[calc(100vh-57px)]">
        <aside className="flex w-64 shrink-0 flex-col gap-1 border-r border-border bg-background p-4">
          <NavLink to="/admin" end className={sidebarLink}>
            <BarChart className="inline mr-2 size-4 align-text-bottom" />
            Resumen
          </NavLink>
          <NavLink to="/admin/users" className={sidebarLink}>
            <User className="inline mr-2 size-4 align-text-bottom" />
            Usuarios
          </NavLink>
          <NavLink to="/admin/settings" className={sidebarLink}>
            <Settings className="inline mr-2 size-4 align-text-bottom" />
            Configuración
          </NavLink>
          <NavLink to="/admin/logs" className={sidebarLink}>
            <FileText className="inline mr-2 size-4 align-text-bottom" />
            Registros
          </NavLink>
        </aside>
        <main className="flex-1 p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
