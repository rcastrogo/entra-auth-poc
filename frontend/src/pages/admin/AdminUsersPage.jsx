import { useCallback, useEffect, useMemo, useState} from 'react';
import { lazy, Suspense } from 'react';

import { api } from '@/services/api';
import {
  Icon, Badge, Button, Card, Checkbox, ErrorBanner, Field, Input, LoadingState, SectionHeader, fmtDate, useToast
} from '@/components/ui/ui';
import { DataTable } from '@/components/table/DataTable';

// const DataTable = lazy(() =>
//   import('@/components/table/DataTable').then((m) => ({ default: m.DataTable })),
// );

import ComboBox from '@/components/ui/ComboBox';
import { ColumnValueResolver, dateRangeGrouping, textInitialGrouping, valueGrouping } from '@/components/table/table.model';
import { dialogService, literals } from '@/services/dialog.service';

const PAGE = 50;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PASSWORD_MIN = 8; // Password en el backend: entre 8 y 128 caracteres
const PASSWORD_MAX = 128;
const PASSWORD_HINT = `Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`;

// Carga todas las páginas del listado (la tabla pagina, ordena y filtra en cliente)
async function fetchAllUsers() {
  const items = [];
  let total = 0;
  do {
    const res = await api.users.list(PAGE, items.length);
    if (!res.items.length) break;
    items.push(...res.items);
    total = res.total;
  } while (items.length < total);

  // Simula una API sin datos del rol: solo queda role_id
  return items.map(({ role, ...u }) => ({ ...u, role_id: role.id }));
}

async function fetchRoles() {
  const data = await api.roles.list();
  return Array.isArray(data) ? data : data.items ?? [];
}

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [firstLoad, setFirstLoad] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
  setLoading(true);
  setError(null);
  try {
    // La tabla maestra y los datos se cargan juntos: así la tabla nunca pinta ids sin resolver
    const [u, r] = await Promise.all([fetchAllUsers(), fetchRoles()]);
    setRoles(r);
    setUsers(u);
    setFirstLoad(false);
  } catch (e) {
    setError(e);
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => { load(); }, [load]);

// Se recrea solo cuando cambian los roles
const roleResolver = useMemo(() => new ColumnValueResolver(roles, 'id', 'name', '—'), [roles]);

  // ==============================================================================================================
  // Alta / edición 
  // ==============================================================================================================
  const openForm = (user = null) => {
    const isEdit = user !== null;

    // los items salen del resolver
    const roleItems = () => {
      const options = roleResolver.entries().map(([id, label]) => ({ label, value: String(id), data: { name: label, code: id }   }));
      return isEdit ? options : [{ label: 'Rol por defecto', value: '', data: { name: 'Rol por defecto', code: '' } }, ...options];
    };

    dialogService.showDialog({
      title: isEdit ? 'Editar usuario' : 'Nuevo usuario',
      size: 'md',
      showConfirmButton: true,
      literals: isEdit ? literals.cancelSave : literals.cancelCreate,
      message: (
        <form className="space-y-4 p-2 text-left" onSubmit={(e) => e.preventDefault()}>
          <Field label="Usuario" htmlFor="user-username" className="flex w-1/2">
            <Input
              id="user-username" name="username" maxLength={320} autoFocus={!isEdit}
              defaultValue={user?.username ?? ''} disabled={isEdit}
            />
          </Field>
          <Field label="Email" htmlFor="user-email">
            <Input id="user-email" name="email" type="email" maxLength={320} defaultValue={user?.email ?? ''} />
          </Field>
          <Field label="Nombre visible" htmlFor="user-name">
            <Input id="user-name" name="display_name" maxLength={200} defaultValue={user?.display_name ?? ''} />
          </Field>
          {!isEdit && (
            <Field label="Contraseña" htmlFor="user-password" hint={PASSWORD_HINT}>
              <Input id="user-password" name="password" type="password" autoComplete="new-password" />
            </Field>
          )}
          <Field label="Rol" htmlFor="user-role">
            <ComboBox
              id="user-role"
              name="role_id"
              className="flex w-full"
              options={roleItems()}
              resolve={(r) => 
                <span>
                  {r.name + (r.code ? ` (${r.code})` : '')}
                </span>
              }
              defaultValue={user ? String(user.role_id) : ''}
            />
          </Field>
          {isEdit ? (
            <Field inline label="Usuario activo" className="flex-row-reverse">
              <Checkbox switch name="is_active" defaultChecked={user.is_active} />
            </Field>
          ) : (
            <Field inline label="Debe cambiar la contraseña al entrar" className="flex-row-reverse">
              <Checkbox switch name="must_change_password" defaultChecked />
            </Field>
          )}
      
        </form>
      ),
      onConfirm: async (sender, values) => {
        const username = (values.username ?? '').trim();
        const email = (values.email ?? '').trim();
        const display_name = (values.display_name ?? '').trim();
        const password = values.password ?? '';

        if (!isEdit && username.length < 3) return reject(sender, 'El usuario debe tener al menos 3 caracteres');
        if (!EMAIL_PATTERN.test(email)) return reject(sender, 'Introduce un email válido');
        if (!isEdit && (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)) {
          return reject(sender, `La contraseña debe tener ${PASSWORD_HINT.toLowerCase()}`);
        }

        const payload = {
          email,
          display_name,
          ...(values.role_id ? { role_id: Number(values.role_id) } : {}),
        };

        try {
          if (isEdit) await api.users.update(user.id, { ...payload, is_active: values.is_active });
          else await api.users.create({
            ...payload,
            username,
            password,
            must_change_password: values.must_change_password,
          });
          toast.success(isEdit ? 'Usuario actualizado' : 'Usuario creado');
          load();
          return true;
        } catch (err) {
          return reject(sender, err.message);
        }
      },
    });
  };

  // ==============================================================================================================
  // Restablecer contraseña
  // ==============================================================================================================
  const openPasswordForm = (user) => {
    dialogService.showDialog({
      title: `Contraseña de ${user.username}`,
      size: 'sm',
      showConfirmButton: true,
      literals: literals.cancelSave,
      message: (
        <form className="space-y-4 p-2 text-left" onSubmit={(e) => e.preventDefault()}>
          <Field label="Nueva contraseña" htmlFor="new-password" hint={PASSWORD_HINT}>
            <Input id="new-password" name="password" type="password" autoComplete="new-password" autoFocus />
          </Field>
          <Field inline label="Debe cambiarla al entrar" className="flex-row-reverse">
            <Checkbox switch name="must_change_password" defaultChecked />
          </Field>
        </form>
      ),
      onConfirm: async (sender, values) => {
        const password = values.password ?? '';
        if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
          return reject(sender, `La contraseña debe tener ${PASSWORD_HINT.toLowerCase()}`);
        }
        try {
          await api.users.resetPassword(user.id, password, values.must_change_password);
          toast.success('Contraseña restablecida');
          load();
          return true;
        } catch (err) {
          return reject(sender, err.message);
        }
      },
    });
  };

  // ==============================================================================================================
  // Eliminación
  // ==============================================================================================================
  const handleDelete = async (ids) => {
    const names = users.filter((u) => ids.includes(u.id)).map((u) => `«${u.username}»`).join(', ');
    const message = ids.length === 1
      ? `¿Seguro que quieres eliminar al usuario ${names}? Esta acción no se puede deshacer.`
      : `¿Seguro que quieres eliminar ${ids.length} usuarios (${names})? Esta acción no se puede deshacer.`;

    const ok = await dialogService.confirm(message, {
      title: ids.length === 1 ? 'Eliminar usuario' : 'Eliminar usuarios',
      literals: literals.cancelDelete,
      confirmButtonVariant: 'destructive',
    });
    if (!ok) return;

    const results = await Promise.allSettled(ids.map((id) => api.users.delete(id)));
    const failed = results.filter((r) => r.status === 'rejected');
    const deleted = ids.filter((_, i) => results[i].status === 'fulfilled');

    if (deleted.length) {
      setUsers((prev) => prev.filter((u) => !deleted.includes(u.id)));
      toast.success(`${deleted.length} usuario/s eliminado/s`);
    }
    if (failed.length) toast.error(failed[0].reason?.message ?? 'No se pudo eliminar algún usuario');
  };


  // ==============================================================================================================
  // Columnas de la tabla
  // ==============================================================================================================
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
      accessor: (u) => u.display_name ?? '',
      cellRender: (u) => u.display_name || '—',
    },
    {
      key: 'role_id',
      title: 'Rol',
      sorter: true,
      grouping: valueGrouping(),
      accessor: (u) => roleResolver.label(u.role_id),
      cellRender: (u) => <Badge variant="primary">{roleResolver.label(u.role_id)}</Badge>,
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
    {
      key: 'actions',
      title: 'Acciones',
      cellRender: (u) => (
        <div className="flex justify-center ">
          <Button variant="outline" size="sm" className="text-xs text-center w-1/3" disabled>
            <Icon name="more-horizontal" className="size-3" />
          </Button>
        </div>
      ),
      options: { shouldShowFilterButton: false },
    },
  ];

  // ============================================================================
  // Acciones personalizadas: aparecen en la toolbar y en el menú (show: 'both')
  // =============================================================================
  const actions = [
    {
      key: 'reset-password',
      label: 'Cambiar contraseña',
      icon: 'key',
      show: 'toolbar', // menu | toolbar
      enabledWhen: (selected) => selected.size === 1,
      onClick: (selected) => {
        const user = users.find((u) => selected.has(u.id));
        if (user) openPasswordForm(user);
      },
    },
  ];

  return (
    <Card>
      <SectionHeader title="Gestión de usuarios" description="Crea, edita y elimina los usuarios de la aplicación" />
      <ErrorBanner error={error} onRetry={load} />
      {loading && firstLoad ? (
        <LoadingState label="Cargando usuarios…" className="h-20 py-0" />
      ) : (
        <DataTable
          tableKey="admin-users"
          data={users}
          columns={columns}
          actions={actions}
          loading={loading}
          resizeColumns
          onRefresh={load}
          onCreate={() => openForm()}
          onEdit={(user) => openForm(user)}
          onDelete={handleDelete}
          confirmDelete={false}
        />
      )}
    </Card>
  );
}