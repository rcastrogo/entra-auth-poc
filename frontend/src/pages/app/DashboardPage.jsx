import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <h1 className="text-4xl font-bold mb-8">Panel de Control</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">ID de usuario</p>
          <p className="text-2xl font-bold">{user?.id}</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Username</p>
          <p className="text-2xl font-bold">{user?.username}</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Rol</p>
          <p className="text-2xl font-bold capitalize">{user?.role || 'user'}</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Estado</p>
          <p className="text-2xl font-bold text-green-600">Activo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Actividad reciente</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>✓ Inicio de sesión hace 5 minutos</li>
            <li>✓ Perfil actualizado hace 2 horas</li>
            <li>✓ Contraseña cambiada hace 1 día</li>
          </ul>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Próximas acciones</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>→ Verificar dispositivos conectados</li>
            <li>→ Actualizar información de seguridad</li>
            <li>→ Explorar configuración de privacidad</li>
          </ul>
        </div>
      </div>

      <div className="p-6 rounded-lg border border-border bg-background">
        <h2 className="text-xl font-bold mb-4">Información de cuenta</h2>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Nombre:</span>
            <span>{user?.name || user?.username}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-3">
            <span className="text-muted-foreground">Email:</span>
            <span>{user?.email || 'No configurado'}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-3">
            <span className="text-muted-foreground">Creada:</span>
            <span>Diciembre 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}
