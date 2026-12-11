export default function AdminDashboardPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Resumen</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Usuarios totales</p>
          <p className="text-3xl font-bold">1,234</p>
          <p className="text-xs text-green-600 mt-2">+12% este mes</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Sesiones activas</p>
          <p className="text-3xl font-bold">456</p>
          <p className="text-xs text-blue-600 mt-2">En tiempo real</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Nuevos usuarios</p>
          <p className="text-3xl font-bold">89</p>
          <p className="text-xs text-purple-600 mt-2">Últimos 7 días</p>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground mb-2">Errores</p>
          <p className="text-3xl font-bold">12</p>
          <p className="text-xs text-red-600 mt-2">Hoy</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Actividad reciente</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between pb-2 border-b border-border">
              <span>usuario123 inició sesión</span>
              <span className="text-muted-foreground">Hace 5 min</span>
            </li>
            <li className="flex justify-between pb-2 border-b border-border">
              <span>admin cambió configuración</span>
              <span className="text-muted-foreground">Hace 15 min</span>
            </li>
            <li className="flex justify-between pb-2 border-b border-border">
              <span>test02 creó nueva sesión</span>
              <span className="text-muted-foreground">Hace 1 hora</span>
            </li>
            <li className="flex justify-between">
              <span>usuario456 cambió contraseña</span>
              <span className="text-muted-foreground">Hace 3 horas</span>
            </li>
          </ul>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-xl font-bold mb-4">Estado del sistema</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Base de datos</span>
              <span className="inline-block w-3 h-3 rounded-full bg-green-500"></span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">API Backend</span>
              <span className="inline-block w-3 h-3 rounded-full bg-green-500"></span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Autenticación</span>
              <span className="inline-block w-3 h-3 rounded-full bg-green-500"></span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Email service</span>
              <span className="inline-block w-3 h-3 rounded-full bg-yellow-500"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
