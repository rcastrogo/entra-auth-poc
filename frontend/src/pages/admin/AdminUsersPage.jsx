
import { useCallback, useEffect, useState } from 'react';
import {
  Icon, Card, Button, Badge, EmptyState, LoadingState, ErrorBanner,
  Field, Input, Select, Switch, Checkbox, Modal, ConfirmDialog, useToast, th, td, fmtDate
} from '../../components/ui';
import { api } from '../../services/api';

const PAGE_SIZE = 5;
const EMPTY_FORM = {
  username: '', email: '', display_name: '', password: '',
  role_id: '', is_active: true, must_change_password: true,
};

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(null);       // alta / edición (con id)
  const [pwdForm, setPwdForm] = useState(null); // reseteo de contraseña
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.users.list(PAGE_SIZE, offset);
      setUsers(data.items);
      setTotal(data.total);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  useEffect(() => {
    api.roles.list()
      .then((data) => setRoles(Array.isArray(data) ? data : data.items ?? []))
      .catch((e) => toast.error(`No se pudieron cargar los roles: ${e.message}`));
  }, [toast]);

  const setValue = (setter, key) => (e) => setter((f) => ({ ...f, [key]: e.target.value }));

  // Ejecuta una acción, avisa del resultado y devuelve true si ha ido bien
  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const isEdit = form.id != null;
    const payload = {
      email: form.email.trim(),
      display_name: form.display_name.trim(),
      ...(form.role_id ? { role_id: Number(form.role_id) } : {}),
    };
    const ok = await run(
      () => isEdit
        ? api.users.update(form.id, { ...payload, is_active: form.is_active })
        : api.users.create({
            ...payload,
            username: form.username.trim(),
            password: form.password,
            must_change_password: form.must_change_password,
          }),
      isEdit ? 'Usuario actualizado' : 'Usuario creado',
    );
    if (ok) {
      setForm(null);
      loadUsers();
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const ok = await run(
      () => api.users.resetPassword(pwdForm.user.id, pwdForm.password, pwdForm.mustChange),
      'Contraseña restablecida',
    );
    if (ok) {
      setPwdForm(null);
      loadUsers();
    }
  };

  const handleDelete = async () => {
    const ok = await run(() => api.users.delete(toDelete.id), 'Usuario eliminado');
    if (!ok) return;
    setToDelete(null);
    // Si era el último de la página, retrocede a la anterior
    if (users.length === 1 && offset > 0) setOffset(offset - PAGE_SIZE);
    else loadUsers();
  };

  const closeUnlessBusy = (setter) => () => { if (!busy) setter(null); };
  const isEdit = form?.id != null;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Gestión de usuarios</h1>
        <Button onClick={() => setForm(EMPTY_FORM)}>
          <Icon name="plus" /> Nuevo usuario
        </Button>
      </div>

      <ErrorBanner error={error} onRetry={loadUsers} />

      <Card>
        {loading ? (
          <LoadingState label="Cargando usuarios…" />
        ) : users.length === 0 ? (
          !error && <EmptyState>No hay usuarios.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr>
                  <th className={th}>Usuario</th>
                  <th className={th}>Email</th>
                  <th className={th}>Rol</th>
                  <th className={th}>Estado</th>
                  <th className={th}>Último acceso</th>
                  <th className={`${th} text-right`}>Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className={td}>
                      <div className="font-medium">{user.display_name || user.username}</div>
                      <div className="text-xs text-muted-foreground">{user.username}</div>
                    </td>
                    <td className={td}>{user.email}</td>
                    <td className={td}><Badge variant="primary">{user.role.name}</Badge></td>
                    <td className={td}>
                      <Badge variant={user.is_active ? 'success' : 'warning'}>
                        {user.is_active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className={td}>{fmtDate(user.last_login_at)}</td>
                    <td className={td}>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost" size="icon" aria-label={`Editar ${user.username}`}
                          onClick={() => setForm({
                            ...EMPTY_FORM,
                            id: user.id,
                            username: user.username,
                            email: user.email,
                            display_name: user.display_name ?? '',
                            role_id: String(user.role.id),
                            is_active: user.is_active,
                          })}
                        >
                          <Icon name="edit" />
                        </Button>
                        <Button
                          variant="ghost" size="sm"
                          onClick={() => setPwdForm({ user, password: '', mustChange: true })}
                        >
                          Contraseña
                        </Button>
                        <Button
                          variant="ghost" size="icon" aria-label={`Eliminar ${user.username}`}
                          onClick={() => setToDelete(user)}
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

        {total > PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            <span className="text-muted-foreground">
              {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} de {total}
            </span>
            <Button variant="outline" size="sm" disabled={loading || offset === 0}
              onClick={() => setOffset(offset - PAGE_SIZE)}>
              Anterior
            </Button>
            <Button variant="outline" size="sm" disabled={loading || offset + PAGE_SIZE >= total}
              onClick={() => setOffset(offset + PAGE_SIZE)}>
              Siguiente
            </Button>
          </div>
        )}
      </Card>

      <Modal
        open={form !== null}
        onClose={closeUnlessBusy(setForm)}
        title={isEdit ? 'Editar usuario' : 'Nuevo usuario'}
        footer={<>
          <Button variant="outline" onClick={closeUnlessBusy(setForm)} disabled={busy}>Cancelar</Button>
          <Button type="submit" form="user-form" loading={busy}>Guardar</Button>
        </>}
      >
        {form && (
          <form id="user-form" onSubmit={handleSave} className="space-y-4">
            <Field label="Usuario" htmlFor="user-username">
              <Input id="user-username" value={form.username} onChange={setValue(setForm, 'username')}
                disabled={isEdit} required minLength={3} maxLength={320} />
            </Field>
            <Field label="Email" htmlFor="user-email">
              <Input id="user-email" type="email" value={form.email} onChange={setValue(setForm, 'email')}
                required maxLength={320} />
            </Field>
            <Field label="Nombre visible" htmlFor="user-name">
              <Input id="user-name" value={form.display_name} onChange={setValue(setForm, 'display_name')}
                maxLength={200} />
            </Field>
            {!isEdit && (
              <Field label="Contraseña" htmlFor="user-password" hint="Entre 8 y 128 caracteres.">
                <Input id="user-password" type="password" autoComplete="new-password" value={form.password}
                  onChange={setValue(setForm, 'password')} />
              </Field>
            )}
            <Field label="Rol" htmlFor="user-role">
              <Select id="user-role" value={form.role_id} onChange={setValue(setForm, 'role_id')}>
                {!isEdit && <option value="">Rol por defecto</option>}
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </Select>
            </Field>
            {isEdit ? (
              <div className="flex items-center gap-2 text-sm">
                <Switch label="Usuario activo" checked={form.is_active}
                  onChange={(value) => setForm((f) => ({ ...f, is_active: value }))} />
                Usuario activo
              </div>
            ) : (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.must_change_password}
                  onChange={(e) => setForm((f) => ({ ...f, must_change_password: e.target.checked }))} />
                Debe cambiar la contraseña al entrar
              </label>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={pwdForm !== null}
        onClose={closeUnlessBusy(setPwdForm)}
        title={`Contraseña de ${pwdForm?.user.username}`}
        size="sm"
        footer={<>
          <Button variant="outline" onClick={closeUnlessBusy(setPwdForm)} disabled={busy}>Cancelar</Button>
          <Button type="submit" form="password-form" loading={busy}>Restablecer</Button>
        </>}
      >
        {pwdForm && (
          <form id="password-form" onSubmit={handleResetPassword} className="space-y-4">
            <Field label="Nueva contraseña" htmlFor="new-password" hint="Entre 8 y 128 caracteres.">
              <Input id="new-password" type="password" autoComplete="new-password" value={pwdForm.password}
                onChange={setValue(setPwdForm, 'password')} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={pwdForm.mustChange}
                onChange={(e) => setPwdForm((f) => ({ ...f, mustChange: e.target.checked }))} />
              Debe cambiarla al entrar
            </label>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar usuario"
        message={`¿Seguro que quieres eliminar a «${toDelete?.username}»? Esta acción no se puede deshacer.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={closeUnlessBusy(setToDelete)}
      />
    </div>
  );
}