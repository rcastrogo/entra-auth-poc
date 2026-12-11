import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1000);
  };

  return (
    <div>
      <h1 className="text-4xl font-bold mb-8">Mi Perfil</h1>

      <div className="max-w-2xl">
        <div className="p-6 rounded-lg border border-border bg-card mb-6">
          <h2 className="text-xl font-bold mb-6">Información personal</h2>

          <form className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">Username</label>
              <input
                type="text"
                defaultValue={user?.username}
                disabled
                className="w-full px-4 py-2 rounded-lg border border-border bg-background opacity-50 cursor-not-allowed"
              />
              <p className="text-xs text-muted-foreground mt-1">No se puede cambiar</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Nombre completo</label>
              <input
                type="text"
                defaultValue={user?.name || ''}
                placeholder="Tu nombre"
                className="w-full px-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                defaultValue={user?.email || ''}
                placeholder="tu@email.com"
                className="w-full px-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition disabled:opacity-50"
            >
              {isSaving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </form>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card mb-6">
          <h2 className="text-xl font-bold mb-4">Seguridad</h2>

          <div className="space-y-3">
            <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-left">
              Cambiar contraseña
            </button>
            <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-left">
              Autenticación de dos factores
            </button>
            <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-left">
              Sesiones activas
            </button>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Preferencias</h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Notificaciones por email</label>
              <input type="checkbox" defaultChecked className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Mantener sesión activa</label>
              <input type="checkbox" defaultChecked className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
