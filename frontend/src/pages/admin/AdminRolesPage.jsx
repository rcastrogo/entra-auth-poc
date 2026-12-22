import { useCallback, useEffect, useState } from 'react';
import { api } from '@/services/api';
import {
  Badge, Card, ErrorBanner, Field, Input, LoadingState, SectionHeader, Textarea, useToast, Button, Icon
} from '@/components/ui/ui';
import { DataTable } from '@/components/table/DataTable';
import { dialogService, literals } from '@/services/dialog.service';


const CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

const columns = [
  {
    key: 'id',
    title: 'ID',
    sorter: true,
    options: { canBeRemoved: false, shouldShowFilterButton: false },
  },
  {
    key: 'code',
    title: 'Código',
    sorter: true,
    options: { canBeRemoved: false },
    cellRender: (r) => <Badge variant="primary">{r.code}</Badge>,
  },
  { key: 'name', title: 'Nombre', sorter: true },
  {
    key: 'description',
    title: 'Descripción',
    sorter: true,
    accessor: (r) => r.description ?? '',
    cellRender: (r) => <span className="text-muted-foreground">{r.description || '—'}</span>,
    options: { shouldShowFilterButton: false },
  },
  {
    key: 'actions',
    title: 'Acciones',
    cellRender: (r) => (
      <Icon name="more-horizontal" className="size-4 opacity-60 w-full" />
    ),
    options: { shouldShowFilterButton: false },
  }
];

export default function AdminRolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [firstLoad, setFirstLoad] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.roles.list();
      setRoles(Array.isArray(data) ? data : data.items ?? []);
      setFirstLoad(false);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openForm = (role = null) => {

    const isEdit = role !== null;

    dialogService.showDialog({
      title: isEdit ? 'Editar rol' : 'Nuevo rol',
      size: 'sm',
      showConfirmButton: true,
      literals: isEdit ? literals.cancelSave : literals.cancelCreate,
      message: (
        <form id="role-form" className="space-y-4 text-left p-2" onSubmit={(e) => e.preventDefault()}>
          <Field
            label="Código"
            htmlFor="role-code"
            hint={isEdit ? 'El código no se puede cambiar.' : 'Mayúsculas, números y _. Ejemplo: GESTOR_VENTAS'}
          >
            <Input
              id="role-code" name="code" maxLength={50} autoFocus
              defaultValue={role?.code ?? ''}
              disabled={isEdit}
              onInput={(e) => { e.target.value = e.target.value.toUpperCase(); }}
            />
          </Field>
          <Field label="Nombre" htmlFor="role-name">
            <Input id="role-name" name="name" maxLength={100} defaultValue={role?.name ?? ''} />
          </Field>
          <Field label="Descripción" htmlFor="role-description">
            <Textarea id="role-description" name="description" rows={3} defaultValue={role?.description ?? ''} />
          </Field>
        </form>
      ),
      onConfirm: async (sender, values) => {
        const code = (values.code ?? '').trim();
        const name = (values.name ?? '').trim();
        const description = (values.description ?? '').trim();

        const invalid = (msg) => {
          sender.setFeedback(msg);
          setTimeout(() => sender.setFeedback(''), 2500);
          return false; // el diálogo sigue abierto
        };

        if (!isEdit && !CODE_PATTERN.test(code)) {
          return invalid('El código debe empezar por una letra y usar solo mayúsculas, números o _');
        }
        if (!name) return invalid('El nombre es obligatorio');

        try {
          // El código no se puede modificar: RoleUpdate no lo incluye
          if (isEdit) await api.roles.update(role.id, { name, description });
          else await api.roles.create({ code, name, description });
          toast.success(isEdit ? 'Rol actualizado' : 'Rol creado');
          load();
          return true;
        } catch (err) {
          return invalid(err.message);
        }
      },
    });
  };


  const handleDelete = async (ids) => {
    const names = roles.filter((r) => ids.includes(r.id)).map((r) => `«${r.name}»`).join(', ');
    const message = ids.length === 1
      ? `¿Seguro que quieres eliminar el rol ${names}? Esta acción no se puede deshacer.`
      : `¿Seguro que quieres eliminar ${ids.length} roles (${names})? Esta acción no se puede deshacer.`;

    const ok = await dialogService.confirm(message, {
      title: ids.length === 1 ? 'Eliminar rol' : 'Eliminar roles',
      literals: literals.cancelDelete,
      confirmButtonVariant: 'destructive'
    });
    if (!ok) return;

    const results = await Promise.allSettled(ids.map((id) => api.roles.delete(id)));
    const failed = results.filter((r) => r.status === 'rejected');
    const deleted = ids.filter((_, i) => results[i].status === 'fulfilled');

    if (deleted.length) {
      setRoles((prev) => prev.filter((r) => !deleted.includes(r.id)));
      toast.success(`${deleted.length} rol/es eliminado/s`);
    }
    if (failed.length) toast.error(failed[0].reason?.message ?? 'No se pudo eliminar algún rol');
  };

  return (
    <Card>
      <SectionHeader title="Gestión de roles" description="Crea, edita y elimina los roles de la aplicación" />
      <ErrorBanner error={error} onRetry={load} />
      {loading && firstLoad ? (
        <LoadingState label="Cargando roles…" className="h-20 py-0" />
      ) : (
        <DataTable
          tableKey="roles"
          data={roles}
          columns={columns}
          loading={loading}
          resizeColumns
          onRefresh={load}
          onCreate={() => openForm()}
          onEdit={(role) => openForm(role)}
          onDelete={handleDelete}
          confirmDelete={false}
        />
      )}
    </Card>
  );
}