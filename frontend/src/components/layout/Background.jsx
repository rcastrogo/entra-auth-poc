import { useTheme } from '@/theme/theme';
import BackgroundFX from './BackgroundFX';
import { useUiSetting } from '@/settings/uiSettingsStore';

export default function Background() {
  const { showBackground } = useTheme();
  const [opacity] = useUiSetting('backgroundFx.opacity');  
  if (!showBackground) return null;

  return (
    <>
      <div className="bg" aria-hidden="true" />
      <div className="bgGrain" aria-hidden="true" />
      <BackgroundFX style={{ opacity }} />
    </>
  );
}