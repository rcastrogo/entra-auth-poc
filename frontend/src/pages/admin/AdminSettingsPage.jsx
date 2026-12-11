export default function AdminSettingsPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold mb-8">Configuración</h1>        
      </div>


      <div className="max-w-2xl space-y-6">
        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4"></h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nombre de la aplicación</label>
              <input
                type="text"
                defaultValue="Mi Aplicación"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">URL de la aplicación</label>
              <input
                type="url"
                defaultValue="https://app.example.com"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Descripción</label>
              <textarea
                defaultValue="Descripción de tu aplicación"
                rows="4"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Autenticación</h2>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Entra ID habilitado</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Google Sign-In habilitado</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Autenticación local (usuario/contraseña)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-4 h-4" />
              <span className="text-sm">Requerir verificación de email</span>
            </label>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Seguridad</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Duración de sesión (minutos)</label>
              <input
                type="number"
                defaultValue="1440"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Reintentos de login fallido</label>
              <input
                type="number"
                defaultValue="5"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4" />
              <span className="text-sm">Autenticación de dos factores obligatoria</span>
            </label>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Email</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Servidor SMTP</label>
              <input
                type="text"
                placeholder="smtp.gmail.com"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Puerto</label>
              <input
                type="number"
                placeholder="587"
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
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
