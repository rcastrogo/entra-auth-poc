// Persistencia de las preferencias de UI. El resto de la app no accede a
// localStorage directamente: cuando se guarden en base de datos bastará con
// añadir otro adaptador con la misma interfaz (load / save / subscribe).

import { UI_SETTINGS_VERSION, diffFromDefaults, setIn } from './uiSettings';

// index.html lee esta clave antes de arrancar React (tema sin parpadeo):
// si cambia la clave o el formato, hay que actualizar también ese script.
const STORAGE_KEY = 'ui-settings';

// Claves sueltas usadas antes de centralizar las preferencias.
const LEGACY_KEYS = {
  'theme-mode': ['theme.mode', (v) => v],
  'theme-palette': ['theme.palette', (v) => v],
  'theme-background': ['layout.showBackground', (v) => v === 'true'],
  'theme-header-background': ['layout.showHeaderBackground', (v) => v === 'true'],
  'ui-opa-global': ['layout.surfaceOpacity', (v) => Number(v)],
  bgEffect: ['backgroundFx.effect', (v) => v],
};

function readLegacy() {
  let settings = null;
  for (const [key, [path, parse]] of Object.entries(LEGACY_KEYS)) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    settings = setIn(settings, path, parse(raw));
  }
  return settings;
}

function write(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    version: UI_SETTINGS_VERSION,
    settings: diffFromDefaults(settings),
  }));
}

export const localSettingsStorage = {
  // Devuelve las preferencias guardadas (posiblemente parciales) o null.
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) return JSON.parse(raw)?.settings ?? null;

      const legacy = readLegacy();
      if (legacy) {
        write(legacy);
        Object.keys(LEGACY_KEYS).forEach((key) => localStorage.removeItem(key));
      }
      return legacy;
    } catch {
      return null;
    }
  },

  save(settings) {
    try { write(settings); } catch { /* sin storage */ }
  },

  // Cambios hechos desde otra pestaña.
  subscribe(onChange) {
    const handler = (e) => {
      if (e.storageArea === localStorage && (e.key === STORAGE_KEY || e.key === null)) {
        onChange(this.load());
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },
};
