import { useCallback, useEffect, useState } from 'react';
import { api } from '@/services/api';
import { Badge, Card, ErrorBanner, SectionHeader, fmtDate, useToast, LoadingState } from '@/components/ui/ui';
import { DataTable } from '@/components/table/DataTable';
import { dateRangeGrouping, textInitialGrouping, valueGrouping } from '@/components/table/table.model';

const columns = [
  {
    key: 'username',
    title: 'Usuario',
    sorter: true,
    grouping: textInitialGrouping(),
    options: { canBeRemoved: false },
  },
  { key: 'email', title: 'Email', sorter: true },
  {
    key: 'display_name',
    title: 'Nombre',
    sorter: true,
    cellRender: (u) => u.display_name ?? '—',
  },
  { 
    key: 'role', 
    title: 'Rol', 
    sorter: true, 
    grouping: valueGrouping(),
    accessor: (u) => u.role.name 
  },
  {
    key: 'is_active',
    title: 'Estado',
    sorter: true,
    accessor: (u) => (u.is_active ? 'Activo' : 'Inactivo'),
    grouping: valueGrouping(),
    cellRender: (u) => (
      <Badge variant={u.is_active ? 'success' : 'warning'}>{u.is_active ? 'Activo' : 'Inactivo'}</Badge>
    ),
  },
  {
    key: 'last_login_at',
    title: 'Último acceso',
    sorter: true,
    accessor: (u) => u.last_login_at ?? '',
    cellRender: (u) => fmtDate(u.last_login_at),
    grouping: dateRangeGrouping(),
    options: { shouldShowValueList: false },
  },
];

export default function UsersTablePage() {

  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [firstLoad, setFirstLoad] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.users.list(50, 0);
      setUsers(res.items);
      setFirstLoad(false);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (ids) => {
    try {
      // await Promise.all(ids.map((id) => api.users.delete(id)));
      setUsers((prev) => prev.filter((u) => !ids.includes(u.id)));
      toast.success(`${ids.length} usuario/s eliminado/s`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <Card>
      <SectionHeader title="Usuarios" description="Gestión de usuarios y roles" />
      <ErrorBanner error={error} onRetry={load} />
      {loading && firstLoad ? (
        <LoadingState label="Cargando usuarios..." className="h-20 py-0" />
      ) : 
        <DataTable
          tableKey="users"
          data={users}
          columns={columns}
          loading={loading}
          resizeColumns
          onRefresh={load}
          onDelete={handleDelete}
          // onCreate={() => ...abrir Modal de alta}
          // onEdit={(user) => ...abrir Modal de edición}
        />
      }
    </Card>
  );
}
