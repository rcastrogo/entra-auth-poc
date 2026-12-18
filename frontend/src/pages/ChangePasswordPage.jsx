import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, ErrorBanner, Field, Input, useToast } from '@/components/ui/ui';

export default function ChangePasswordPage() {
  const { user, login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { current, next, confirm } = Object.fromEntries(new FormData(e.currentTarget));

    if (next !== confirm) return setError(new Error('Las contraseñas no coinciden'));
    if (next === current) return setError(new Error('La nueva contraseña debe ser distinta de la actual'));

    setBusy(true);
    setError(null);
    try {
      await api.changePassword(current, next);

      login(localStorage.getItem('token'), await api.getMe());
      toast.success('Contraseña cambiada');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-sm p-8">
      <h2 className="text-center text-2xl font-semibold">Cambiar contraseña</h2>
      {user?.mustChangePassword && (
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Debes establecer una contraseña nueva para continuar.
        </p>
      )}

      <hr className="my-5 border-border" />
      <ErrorBanner error={error} />

      <form onSubmit={handleSubmit} className="space-y-4">

        <Field label="Contraseña actual" htmlFor="current">
          <Input id="current" name="current" type="password" required autoFocus />
        </Field>
        <Field label="Nueva contraseña" htmlFor="next" hint="Entre 8 y 128 caracteres">
          <Input id="next" name="next" type="password" />
        </Field>
        <Field label="Repetir nueva contraseña" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" />
        </Field>

        <Button type="submit" loading={busy} className="w-full">Cambiar contraseña</Button>
      </form>

      <hr className="my-5 border-border" />
      <Button variant="ghost" className="w-full" onClick={logout} disabled={busy}>
        Cerrar sesión
      </Button>
      
    </Card>
  );
}