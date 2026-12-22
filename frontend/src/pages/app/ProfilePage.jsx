import { useCallback, useEffect, useState } from 'react';
import { Sun, Moon, ChevronDown, Menu, KeySquare, Save, LinkInterlocked } from 'lucide-react';
import {
  Card,
  Button, 
  SectionHeader, 
  Field, 
  Input, 
  Switch, 
  LoadingState, 
  ErrorBanner, 
  useToast, 
  fmtDate
} from '@/components/ui/ui';
import { useTheme } from '@/theme/theme';
import { useUiSetting } from '@/settings/uiSettingsStore';
import PaletteDots from '@/components/theme/PaletteDots';
import LinkAccounts from '@/components/auth/LinkAccounts';
import { MenuTrigger } from '@/components/ui/MenuTrigger';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { dialogService, literals } from '@/services/dialog.service';
import { useBackgroundEffect, BackgroundFXEffectSelect } from '@/components/layout/BackgroundFX';
import { BackgroundFxSettings } from '@/components/settings/BackgroundFxSettings';

const PROVIDERS = {
  entra: 'Microsoft Entra ID',
  google: 'Google',
  local: 'usuario/contraseña',
};

export default function ProfilePage() {

  const toast = useToast();  
  const { user } = useAuth();
  const { mode, setMode, showBackground, setShowBackground, showHeaderBackground, setShowHeaderBackground } = useTheme();  
  const [backgroundEffect] = useBackgroundEffect();
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [account, setAccount] = useState(null);
  const [identities, setIdentities] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [unlinkingId, setUnlinkingId] = useState(null);


  const loadProfile = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [data, linkedIdentities] = await Promise.all([
        api.users.get(user.id),
        api.users.getIdentities(user.id),
      ]);
      setAccount(data);
      setIdentities(Array.isArray(linkedIdentities) ? linkedIdentities : []);      
      setProfile({ name: data.display_name ?? '', email: data.email });
    } catch (e) {
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { 
    loadProfile(); 
  }, [loadProfile]);

  const handleSaveProfile = async (e) => {
    e && e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = { 
        display_name: profile.name.trim(), 
        email: profile.email.trim() 
      };
      await api.users.update(user.id, payload);
      toast.success('Datos actualizados');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLinkAccount = async () => {

    const onLinked = () => {
      dialogService.close();
      loadProfile();
    };
    
    dialogService.showDialog({
      title: 'Vincular cuenta',
      size: 'sm',
      showFooter: false,
      message: 
        <div className="mb-4">
          <LinkAccounts onLinked={onLinked} />
        </div>
      ,
    });

  };

  const handleUnlinkIdentity = async (identity) => {

    const makeRequest = async () => {
      setUnlinkingId(identity.id);
      try {
        await api.users.unlinkIdentity(user.id, identity.id);
        setIdentities((prev) => prev.filter((item) => item.id !== identity.id));
        toast.success('Vinculación eliminada');
      } catch (err) {
        toast.error(err.message);
      } finally {
        setUnlinkingId(null);
      }
    };

    dialogService.showDialog({
      title: 'Desvincular cuenta',
      size: 'sm',
      showConfirmButton: true,
      literals: literals.noYes,
      message: `¿Quitar la vinculación con ${PROVIDERS[identity.provider] ?? identity.provider}?`,
      onConfirm: makeRequest
    });

  };

  const handleChangePassword = async () => {

    const makeRequest = async (dlg, values) => {
      if (values.next !== values.confirm) {
        return 'Las contraseñas no coinciden';
      }
      if (values.current === values.next) {
        dlg.setFeedback('La nueva contraseña no puede ser igual a la actual');
        return false;
      }

      try {
        await api.changePassword(values.current, values.next);
        toast.success('Contraseña cambiada');
        return true;
      } catch (err) {
        dlg.setFeedback(err.message);
        return false;
      }
    };

    dialogService.showDialog({
      title: 'Cambiar contraseña',
      size: 'sm',
      showConfirmButton: true,
      literals: literals.closeAccept,
      message:
        <div className="space-y-1 p-2 text-left">
          <Field label="Contraseña actual" htmlFor="current">
            <Input id="current" name="current" type="password" />
          </Field>
          <Field label="Nueva contraseña" htmlFor="next">
            <Input id="next" name="next" type="password" />
          </Field>
          <Field label="Confirmar nueva contraseña" htmlFor="confirm">
            <Input id="confirm" name="confirm" type="password" />
          </Field>
        </div>
      ,
      onConfirm: makeRequest
    });

  };

  const setProfileValue = (key) => (e) => setProfile((p) => ({ ...p, [key]: e.target.value }));

  const isLocalProvider = user?.provider === 'local';
  const canChangePassword = isLocalProvider;
  const canLinkAccount = user?.provider === 'local';
  const canSaveProfile = user?.mustChangePassword === false;
  const isLoggedIn = !!user;


  const testAlerts = () => {
    dialogService.showQuestion('¿Esta es una pregunta?', { 
      title: 'Pregunta',
      onConfirm: () => toast.success('Pregunta confirmada'),
      onCancel: () => toast.error('Pregunta cancelada')
    });

  };

  const menuItems = [
    { id: 'refresh', label: 'Recargar', icon: 'refresh', action: () => location.reload() },
    { id: 'save', label: 'Guardar', icon: <Save className="size-4" />, action: () => handleSaveProfile(), disabled: !canSaveProfile },
    { id: 'clear', label: 'Eliminar', icon: 'clear', separator: true, disabled: true },
    { id: 'link', label: 'Vincular cuenta', icon: <LinkInterlocked className="size-4" />, action: handleLinkAccount, disabled: !canLinkAccount },
    { id: 'changePwd', label: 'Cambiar contraseña', icon: <KeySquare className="size-4" />, separator: true, action: handleChangePassword },
  ];

  return (
    <div>

      <div className="mb-8 flex gap-2">
        <h1 className="flex-1 text-3xl font-bold">Mi perfil</h1>
        <Button variant="outline" onClick={handleSaveProfile} 
          loading={savingProfile} 
          disabled={savingProfile || !canSaveProfile || !isLoggedIn}
          >
          <Save className="size-4" /> <span className="hidden sm:inline">Guardar</span>
        </Button>
        { canChangePassword && 
          <Button variant="outline" onClick={handleChangePassword}>
            <KeySquare className="size-4" /> <span className="hidden sm:inline">Cambiar contraseña</span>
          </Button>
        }
        { canLinkAccount && 
          <Button variant="outline" onClick={handleLinkAccount}>
            <LinkInterlocked className="size-4" /> <span className="hidden sm:inline">Vincular</span>  
          </Button>
        }
        {isLoggedIn && (
          <MenuTrigger items={menuItems}>
            <Button variant="outline"><Menu className="size-4" /></Button>
          </MenuTrigger>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {isLoggedIn && (
          <Card>
            <SectionHeader title="Información personal" />
            {loading ? (
              <LoadingState />
            ) : loadError ? (
              <ErrorBanner error={loadError} onRetry={loadProfile} />
            ) : (
              <form>
                <Field label="Usuario" htmlFor="username">
                  <Input id="username" value={user?.username ?? ''} disabled />
                </Field>
                <Field label="Nombre completo" htmlFor="name">
                  <Input id="name" value={profile.name} onChange={setProfileValue('name')}
                    placeholder="Tu nombre" />
                </Field>
                <Field label="Email" htmlFor="email">
                  <Input id="email" type="email" value={profile.email} onChange={setProfileValue('email')}
                  placeholder="tu@email.com" />
                </Field>
              </form>
            )}
          </Card>
        )}

        {isLoggedIn && (
          <Card>
            <SectionHeader title="Datos de la cuenta" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Rol" htmlFor="role">
                <Input id="role" readOnly value={account?.role.name ?? user?.role ?? ''} disabled />
              </Field>
              <Field label="Tipo de inicio" htmlFor="provider">
                <Input id="provider" readOnly value={PROVIDERS[user?.provider] ?? user?.provider ?? ''} disabled />
              </Field>
              <Field label="Fecha de alta" htmlFor="created-at">
                <Input id="created-at" readOnly value={fmtDate(account?.created_at)} disabled />
              </Field>
              <Field label="Última modificación" htmlFor="updated-at">
                <Input id="updated-at" readOnly value={fmtDate(account?.updated_at)} disabled />
              </Field>
              <Field label="Último acceso" htmlFor="last-login">
                <Input id="last-login" readOnly value={fmtDate(account?.last_login_at)} disabled/>
              </Field>
            </div>
          </Card>        
        )}

        {isLocalProvider && (
          <Card>
            <SectionHeader title="Cuentas vinculadas" />
            {loading ? (
              <LoadingState />
            ) : identities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay proveedores vinculados.</p>
            ) : (
              <ul className="divide-y">
                {identities.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{PROVIDERS[item.provider] ?? item.provider}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.email_snapshot || item.subject_id}
                        {item.last_login_at ? ` · Último acceso: ${fmtDate(item.last_login_at)}` : ''}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      loading={unlinkingId === item.id}
                      disabled={unlinkingId !== null || identities.length == 0}
                      onClick={() => handleUnlinkIdentity(item)}
                    >
                      Quitar
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        <Card>
          <SectionHeader title="Preferencias visuales" />
          <div className="space-y-4 text-sm font-medium">

            <div className="flex items-center justify-between">
              <label htmlFor="theme-mode" className="mr-2">Tema</label>  
              <MenuTrigger items={[
                { label: 'Claro', value: 'light', selected: mode === 'light', icon: <Sun className="size-4" />, action: () => setMode('light') },
                { label: 'Oscuro', value: 'dark', selected: mode === 'dark', icon:  <Moon className="size-4" />, action: () => setMode('dark') }
              ]}>
                <Button type="button" variant="outline" className="">
                  <span className="inline-flex items-center gap-2">
                    {mode === 'light' ? 'Claro' : 'Oscuro'}
                    <ChevronDown className="size-4" />
                  </span>
                </Button>
              </MenuTrigger>            
            </div>  

            <div className="flex flex-wrap items-center justify-between gap-2">
              Paleta de colores
              <div role="radiogroup" aria-label="Paleta de colores" className="flex flex-wrap gap-2">
                <PaletteDots />
              </div>
            </div>

            <div className="flex items-center justify-between">
              Mostrar fondo
              <Switch label="Mostrar fondo" checked={showBackground} onChange={setShowBackground} />
            </div>

            {showBackground && (
              <div className="flex items-center justify-between">
                <label htmlFor="background-effect" className="mr-2">Efecto de fondo</label>
                <BackgroundFXEffectSelect className="justify-end w-60" />
              </div>
            )}

            <div className="flex items-center justify-between">
              Mostrar fondo de cabecera
              <Switch label="Mostrar fondo de cabecera" checked={showHeaderBackground} onChange={setShowHeaderBackground} />
            </div>

            <div>
              <GlobalOpacitySlider className="w-full" />
            </div>

          </div>
        </Card>

        {showBackground && backgroundEffect !== 'classic' && <BackgroundFxSettings />}

        <Card>
          <SectionHeader title="Otras preferencias" />
          <div className="space-y-4 text-sm font-medium">
            <div className="flex items-center justify-between">
              Notificaciones por email
              <Switch label="Notificaciones por email" checked={false} disabled />
            </div>
            <div className="flex items-center justify-between">
              Mantener sesión activa
              <Switch label="Mantener sesión activa" checked={false} disabled />
            </div>
          </div>
        </Card>
      
      </div>

    </div>
  );
}


export function GlobalOpacitySlider({ className }) {
  const [opacity, setOpacity] = useUiSetting('layout.surfaceOpacity');

  const transparency = Math.round((1 - opacity) * 100) / 100;

  return (
    <div className={className}>
      <div className="mb-2 flex flex-row items-center justify-between gap-4 text-sm">
        <label htmlFor="opa-global-slider" className="font-medium">
          Transparencia de la interfaz
        </label>
        <span className="tabular-nums text-muted-foreground">
          {Math.round(transparency * 100)}%
        </span>
      </div>
      <input
        id="opa-global-slider"
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={transparency}
        onChange={(e) => {
          const nextTransparency = Number(e.target.value);
          setOpacity(Math.round((1 - nextTransparency) * 100) / 100);
        }}
        className="h-2 w-full cursor-pointer accent-primary"
      />
    </div>
  );
}