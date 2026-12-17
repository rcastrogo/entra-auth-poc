import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export const PALETTES = [
  { id: 'violet', label: 'Violeta', color: '#a855f7' },
  { id: 'red', label: 'Rojo', color: '#ef4444' },
  { id: 'blue', label: 'Azul', color: '#3b82f6' },
  { id: 'green', label: 'Verde', color: '#22c55e' },
  { id: 'gray', label: 'Gris', color: '#6b7280' },
  { id: 'yellow', label: 'Ámbar', color: '#eab308' },
  { id: 'summer', label: 'Summer', color: '#f97316' },
  { id: 'winter', label: 'Winter', color: '#06b6d4' },
];



const ThemeContext = createContext(null);

const read = (key, fallback) => {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
};

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(() => read('theme-mode', 'system'));
  const [palette, setPaletteState] = useState(() => read('theme-palette', 'violet'));
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const [showBackground, setShowBackgroundState] = useState(
    () => read('theme-background', 'true') === 'true'
  );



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

  const setMode = useCallback((m) => {
    setModeState(m);
    try { localStorage.setItem('theme-mode', m); } catch {}
  }, []);

  const setPalette = useCallback((p) => {
    setPaletteState(p);
    try { localStorage.setItem('theme-palette', p); } catch {}
  }, []);

  const setShowBackground = useCallback((value) => {
    setShowBackgroundState(value);
    try { localStorage.setItem('theme-background', String(value)); } catch {}
  }, []); 

  const toggleMode = useCallback(() => setMode(isDark ? 'light' : 'dark'), [isDark, setMode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, isDark, toggleMode, palette, setPalette, showBackground, setShowBackground }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
