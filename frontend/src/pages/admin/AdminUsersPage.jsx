import { useState } from 'react';

export default function AdminUsersPage() {
  const [users] = useState([
    { id: 1, username: 'admin', name: 'Administrador', role: 'admin', status: 'active', lastLogin: 'Hoy' },
    { id: 2, username: 'demo', name: 'Demo User', role: 'user', status: 'active', lastLogin: 'Ayer' },
    { id: 3, username: 'usuario123', name: 'Usuario Prueba', role: 'user', status: 'active', lastLogin: 'Hace 2 días' },
    { id: 4, username: 'test02', name: 'Test Usuario', role: 'user', status: 'inactive', lastLogin: 'Hace 1 semana' },
    { id: 5, username: 'moderador', name: 'Moderador Sistema', role: 'moderator', status: 'active', lastLogin: 'Hoy' },
  ]);

  const getStatusColor = (status) => {
    return status === 'active' ? 'text-green-600' : 'text-gray-500';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Gestión de usuarios</h1>
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition">
          + Nuevo usuario
        </button>
      </div>

      <div className="mb-6 flex gap-3">
        <input
          type="text"
          placeholder="Buscar usuario..."
          className="flex-1 px-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <select className="px-4 py-2 rounded-lg border border-border bg-card text-foreground">
          <option>Todos los roles</option>
          <option>Admin</option>
          <option>Moderator</option>
          <option>User</option>
        </select>
      </div>

      <div className="border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background border-b border-border">
            <tr>
              <th className="text-left p-4 font-semibold">Username</th>
              <th className="text-left p-4 font-semibold">Nombre</th>
              <th className="text-left p-4 font-semibold">Rol</th>
              <th className="text-left p-4 font-semibold">Estado</th>
              <th className="text-left p-4 font-semibold">Último acceso</th>
              <th className="text-left p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-border hover:bg-muted/50">
                <td className="p-4 font-medium">{user.username}</td>
                <td className="p-4">{user.name}</td>
                <td className="p-4 capitalize">{user.role}</td>
                <td className={`p-4 ${getStatusColor(user.status)}`}>
                  <span className="inline-block w-2 h-2 rounded-full mr-2 bg-current"></span>
                  {user.status === 'active' ? 'Activo' : 'Inactivo'}
                </td>
                <td className="p-4 text-muted-foreground text-xs">{user.lastLogin}</td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <button className="px-3 py-1 text-xs rounded border border-border hover:bg-muted transition">
                      Editar
                    </button>
                    <button className="px-3 py-1 text-xs rounded border border-border hover:bg-muted transition text-red-600">
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-between items-center text-sm text-muted-foreground">
        <span>Mostrando 5 de 1,234 usuarios</span>
        <div className="flex gap-2">
          <button className="px-3 py-1 rounded border border-border hover:bg-muted transition">←</button>
          <button className="px-3 py-1 rounded border border-border hover:bg-muted transition">→</button>
        </div>
      </div>
    </div>
  );
}
