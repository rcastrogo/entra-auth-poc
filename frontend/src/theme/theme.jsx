import { createContext, useContext, useEffect, useState } from 'react';
import { PALETTES } from '@/settings/uiSettings';
import { useUiSetting } from '@/settings/uiSettingsStore';

export { PALETTES };

const ThemeContext = createContext(null);

// Envoltorio sobre el store de preferencias (src/settings): expone la misma API
// de siempre y aplica al documento los valores que dependen del tema.
export function ThemeProvider({ children }) {
  const [mode, setMode] = useUiSetting('theme.mode');
  const [palette, setPalette] = useUiSetting('theme.palette');
  const [showBackground, setShowBackground] = useUiSetting('layout.showBackground');
  const [showHeaderBackground, setShowHeaderBackground] = useUiSetting('layout.showHeaderBackground');
  const [surfaceOpacity] = useUiSetting('layout.surfaceOpacity');
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);

  const isDark = mode === 'dark' || (mode === 'system' && systemDark);

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('dark', isDark);
    if (palette === 'violet') el.removeAttribute('data-theme');
    else el.setAttribute('data-theme', palette);
  }, [isDark, palette]);

  useEffect(() => {
    document.documentElement.style.setProperty('--opa-global', String(surfaceOpacity));
  }, [surfaceOpacity]);

  const toggleMode = () => setMode(isDark ? 'light' : 'dark');

  return (
    <ThemeContext.Provider value={{
      mode, setMode,
      isDark, toggleMode,
      palette, setPalette,
      showBackground, setShowBackground,
      showHeaderBackground, setShowHeaderBackground,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
