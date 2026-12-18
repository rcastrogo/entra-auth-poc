import { useTheme } from '@/theme/theme';
import BackgroundFX from './BackgroundFX';


export default function Background() {
  const { showBackground } = useTheme();
  if (!showBackground) return null;

  return (
    <>
      <BackgroundFX />
      <div className="bg" aria-hidden="true" />
      <div className="bgGrain" aria-hidden="true" />
    </>
  );
}