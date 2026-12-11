export default function SettingsPage() {
  return (
    <div>
      <h1 className="text-4xl font-bold mb-8">Configuración</h1>

      <div className="max-w-2xl space-y-6">
        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Apariencia</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Tema</label>
              <select className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground">
                <option>Claro</option>
                <option>Oscuro</option>
                <option>Automático</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Densidad de contenido</label>
              <select className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground">
                <option>Compacta</option>
                <option>Normal</option>
                <option>Espaciada</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Notificaciones</h2>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Notificaciones de seguridad</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Notificaciones de actualización</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-4 h-4" />
              <span className="text-sm">Newsletter semanal</span>
            </label>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Privacidad</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Perfil visible para</label>
              <select className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground">
                <option>Solo yo</option>
                <option>Usuarios registrados</option>
                <option>Públicos</option>
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-4 h-4" />
              <span className="text-sm">Permitir que otros usuarios me contacten</span>
            </label>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Datos</h2>

          <div className="space-y-3">
            <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-left text-sm">
              Descargar mis datos
            </button>
            <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-left text-sm">
              Eliminar cuenta y datos
            </button>
          </div>
        </div>

        <div className="flex gap-3">
          <button className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition font-medium">
            Guardar cambios
          </button>
          <button className="px-6 py-2 border border-border rounded-lg hover:bg-muted transition">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
