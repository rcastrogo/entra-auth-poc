import { useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { loginRequest, entraEnabled, googleEnabled } from '../authConfig';
import GoogleButton from '../components/GoogleButton';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, SectionHeader, useToast } from '../components/ui';

export default function LinkAccounts({ onLinked = () => {} }) {
  const { user } = useAuth();
  const { instance } = useMsal();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const link = async (provider, idToken) => {
    try {
      await api.users.linkIdentitySelf(user.id, provider, idToken);
      toast.success('Cuenta vinculada');
      onLinked?.();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const linkMicrosoft = async () => {
    setBusy(true);
    try {
      const { idToken } = await instance.loginPopup({ ...loginRequest, prompt: 'select_account' });
      await link('entra', idToken);
      onLinked?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const linkGoogle = async (idToken) => {
    link('google', idToken)
  }

  if (!user) return null;

  return (
    <div>
      <SectionHeader description="Añade otra forma de iniciar sesión." />
      <div className="flex flex-wrap items-center justify-center content-center gap-3">
        {entraEnabled && (
          <Button 
            variant="outline" 
            loading={busy} 
            onClick={linkMicrosoft}>Iniciar con Microsoft
          </Button>
        )}
        {googleEnabled && (
          <GoogleButton 
            onCredential={linkGoogle} 
            text="signin" 
            type="standard"
            shape="rectangular"
            logo_alignment="center"
            size="medium"
            width={150}
            theme="outline"
            />
        )}
      </div>
    </div>
  );
}
