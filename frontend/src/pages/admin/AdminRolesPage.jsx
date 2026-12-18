import { useCallback, useEffect, useState } from 'react';
import {
  Icon, Card, Button, Badge, EmptyState, LoadingState, ErrorBanner,
  Field, Input, Textarea, Modal, ConfirmDialog, useToast, th, td
} from '../../components/ui/ui';
import { api } from '../../services/api';

const EMPTY_FORM = { code: '', name: '', description: '' };
const CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

export default function AdminRolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(null); // null = modal cerrado; con id = edición
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.roles.list();
      setRoles(Array.isArray(data) ? data : data.items ?? []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  const closeForm = () => { if (!busy) setForm(null); };
  const setValue = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = { name: form.name.trim(), description: form.description.trim() };
    const isEdit = form.id != null;
    if (!isEdit && !CODE_PATTERN.test(form.code)) {
      return toast.error('El código debe empezar por una letra y usar solo mayúsculas, números o _');
    }
    if (!payload.name) return toast.error('El nombre es obligatorio');

    setBusy(true);
    try {
      // El código no se puede modificar: RoleUpdate no lo incluye
      if (isEdit) await api.roles.update(form.id, payload);
      else await api.roles.create({ code: form.code, ...payload });
      toast.success(isEdit ? 'Rol actualizado' : 'Rol creado');
      setForm(null);
      loadRoles();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await api.roles.delete(toDelete.id);
      toast.success('Rol eliminado');
      setToDelete(null);
      loadRoles();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Gestión de roles</h1>
        <Button onClick={() => setForm(EMPTY_FORM)}>
          <Icon name="plus" /> Nuevo rol
        </Button>
      </div>

      <ErrorBanner error={error} onRetry={loadRoles} />

      <Card>
        {loading ? (
          <LoadingState label="Cargando roles…" />
        ) : roles.length === 0 ? (
          !error && <EmptyState>Todavía no hay roles. Crea el primero con «Nuevo rol».</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr>
                  <th className={th}>Código</th>
                  <th className={th}>Nombre</th>
                  <th className={th}>Descripción</th>
                  <th className={`${th} text-right`}>Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td className={td}><Badge variant="primary">{role.code}</Badge></td>
                    <td className={`${td} font-medium`}>{role.name}</td>
                    <td className={`${td} text-muted-foreground`}>{role.description || '—'}</td>
                    <td className={td}>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost" size="icon" aria-label={`Editar ${role.name}`}
                          onClick={() => setForm({
                            id: role.id,
                            code: role.code,
                            name: role.name ?? '',
                            description: role.description ?? '',
                          })}
                        >
                          <Icon name="edit" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" aria-label={`Eliminar ${role.name}`}
                          onClick={() => setToDelete(role)}
                        >
                          <Icon name="trash" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={form !== null}
        onClose={closeForm}
        title={form?.id != null ? 'Editar rol' : 'Nuevo rol'}
        size="sm"
        footer={<>
          <Button variant="outline" onClick={closeForm} disabled={busy}>Cancelar</Button>
          <Button type="submit" form="role-form" loading={busy}>Guardar</Button>
        </>}
      >
        {form && (
          <form id="role-form" onSubmit={handleSave} className="space-y-4">
            <Field
              label="Código"
              htmlFor="role-code"
              hint={form.id != null ? 'El código no se puede cambiar.' : 'Mayúsculas, números y _. Ejemplo: GESTOR_VENTAS'}
            >
              <Input
                id="role-code" value={form.code} maxLength={50} required autoFocus
                disabled={form.id != null}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              />
            </Field>
            <Field label="Nombre" htmlFor="role-name">
              <Input id="role-name" value={form.name} onChange={setValue('name')} maxLength={100} required />
            </Field>
            <Field label="Descripción" htmlFor="role-description">
              <Textarea id="role-description" rows={3} value={form.description} onChange={setValue('description')} />
            </Field>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar rol"
        message={`¿Seguro que quieres eliminar el rol «${toDelete?.name}»? Esta acción no se puede deshacer.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => { if (!busy) setToDelete(null); }}
      />
    </div>
  );
}
