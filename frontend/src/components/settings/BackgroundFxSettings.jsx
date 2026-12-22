import { RotateCcw } from 'lucide-react';
import { Button, Card, SectionHeader } from '@/components/ui/ui';
import { UiSettingControl } from '@/components/settings/UiSettingControl';
import { useTheme } from '@/theme/theme';
import { useUiSetting, resetUiSettings } from '@/settings/uiSettingsStore';
import {
  BackgroundFXCameraSelect,
  BackgroundFXEffectSelect,
} from '@/components/layout/BackgroundFX';

const GENERAL_PATHS = [
  'backgroundFx.speed',
  'backgroundFx.density',
  'backgroundFx.fps',
  'backgroundFx.resolution',
  'backgroundFx.autoIntervalMs',
  'backgroundFx.opacity',
];

const VARIANT_KEYS = [ 'blend', 'background', 'colors', 'opacity'];


export function BackgroundFxSettings({ showModeSelector = false }) {
  const { isDark } = useTheme();
  const [camera] = useUiSetting('backgroundFx.camera');
  const [effect] = useUiSetting('backgroundFx.effect');

  const variant = isDark ? 'dark' : 'light';

  const reset = () => resetUiSettings([
    ...GENERAL_PATHS,
    'backgroundFx.interactive',
    'backgroundFx.cameraStrength',
    'backgroundFx.light',
    'backgroundFx.dark',
  ]);

  return (
    <Card>
      <SectionHeader
        title="Efectos de fondo"
        actions={(
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcw className="size-4" /> Restablecer
          </Button>
        )}
      />
      <div className="grid grid-cols-1 gap-2 text-sm font-medium sm:grid-cols-2 lg:grid-cols-3">
        
        {showModeSelector && (
          <div className="col-span-full flex items-center justify-between">
            Efecto
            <BackgroundFXEffectSelect className="justify-end" />
          </div>
        )}

        {effect !== 'classic' && (
          <>
            <div className="col-span-full flex items-center justify-between">
              Tipo de cámara
              <BackgroundFXCameraSelect className="justify-end" />
            </div>
            <hr className="col-span-full my-2" />
            
            {GENERAL_PATHS.map((path) => (
              <UiSettingControl key={path} path={path} />
            ))}
            {camera !== 'off' && <UiSettingControl path="backgroundFx.cameraStrength" />}

            <UiSettingControl path="backgroundFx.interactive" className="col-span-full my-2" />

            <p className="col-span-full flex border-t pt-4 text-xs uppercase tracking-wide text-muted-foreground">
              Modo {isDark ? 'oscuro' : 'claro'}
            </p>
            {VARIANT_KEYS.map((key) => (
              <UiSettingControl 
                path={`backgroundFx.${variant}.${key}`} 
                key={`${variant}.${key}`}
                className="col-span-full min-w-0 overflow-hidden"
                />
            ))}          
          </>
        )}    

      </div>
    </Card>
  );
}
