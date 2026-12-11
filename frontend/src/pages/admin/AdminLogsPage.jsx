export default function AdminLogsPage() {
  const logs = [
    { id: 1, timestamp: '2026-12-06 14:35:12', action: 'LOGIN', user: 'admin', status: 'success', details: 'Inicio de sesión exitoso' },
    { id: 2, timestamp: '2026-12-06 14:30:45', action: 'USER_CREATED', user: 'admin', status: 'success', details: 'Nuevo usuario creado: test@example.com' },
    { id: 3, timestamp: '2026-12-06 14:28:20', action: 'PASSWORD_CHANGE', user: 'usuario123', status: 'success', details: 'Contraseña cambiada' },
    { id: 4, timestamp: '2026-12-06 14:25:33', action: 'LOGIN', user: 'demo', status: 'success', details: 'Inicio de sesión exitoso' },
    { id: 5, timestamp: '2026-12-06 14:22:11', action: 'LOGIN_FAILED', user: 'unknown', status: 'error', details: 'Usuario no encontrado' },
    { id: 6, timestamp: '2026-12-06 14:20:00', action: 'USER_DELETED', user: 'admin', status: 'success', details: 'Usuario eliminado: olduser@example.com' },
    { id: 7, timestamp: '2026-12-06 14:15:45', action: 'SETTINGS_UPDATED', user: 'admin', status: 'success', details: 'Configuración del sistema actualizada' },
    { id: 8, timestamp: '2026-12-06 14:10:30', action: 'LOGOUT', user: 'moderador', status: 'success', details: 'Sesión cerrada' },
  ];

  const getActionColor = (action) => {
    if (action === 'LOGIN' || action === 'PASSWORD_CHANGE' || action === 'USER_CREATED' || action === 'SETTINGS_UPDATED') {
      return 'bg-green-50 dark:bg-green-500/10';
    }
    if (action === 'LOGIN_FAILED') {
      return 'bg-red-50 dark:bg-red-500/10';
    }
    return 'bg-blue-50 dark:bg-blue-500/10';
  };

  const getStatusIcon = (status) => {
    return status === 'success' ? '✓' : '✗';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Registros</h1>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Buscar..."
            className="px-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <select className="px-4 py-2 rounded-lg border border-border bg-card text-foreground">
            <option>Todos los eventos</option>
            <option>LOGIN</option>
            <option>LOGOUT</option>
            <option>USER_CREATED</option>
            <option>PASSWORD_CHANGE</option>
            <option>ERROR</option>
          </select>
        </div>
      </div>

      <div className="border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background border-b border-border">
            <tr>
              <th className="text-left p-4 font-semibold">Timestamp</th>
              <th className="text-left p-4 font-semibold">Acción</th>
              <th className="text-left p-4 font-semibold">Usuario</th>
              <th className="text-left p-4 font-semibold">Estado</th>
              <th className="text-left p-4 font-semibold">Detalles</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className={`border-b border-border ${getActionColor(log.action)}`}>
                <td className="p-4 text-xs">{log.timestamp}</td>
                <td className="p-4 font-medium">{log.action}</td>
                <td className="p-4">{log.user}</td>
                <td className="p-4">
                  <span className={`inline-block w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    log.status === 'success' ? 'bg-green-200 text-green-700' : 'bg-red-200 text-red-700'
                  }`}>
                    {getStatusIcon(log.status)}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground text-xs">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-between items-center text-sm text-muted-foreground">
        <span>Mostrando 8 de 15,234 registros</span>
        <div className="flex gap-2">
          <button className="px-3 py-1 rounded border border-border hover:bg-muted transition">←</button>
          <button className="px-3 py-1 rounded border border-border hover:bg-muted transition">→</button>
        </div>
      </div>
    </div>
  );
}
