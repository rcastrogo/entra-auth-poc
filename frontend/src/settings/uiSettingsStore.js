import { useCallback, useSyncExternalStore } from 'react';
import {
  DEFAULT_UI_SETTINGS,
  getIn,
  isValidUiSetting,
  normalizeUiSettings,
  setIn,
} from './uiSettings';
import { localSettingsStorage } from './settingsStorage';

const storage = localSettingsStorage;
const listeners = new Set();
let state = normalizeUiSettings(storage.load());

function setState(next) {
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

storage.subscribe((raw) => setState(normalizeUiSettings(raw)));

export function getUiSettings() {
  return state;
}

export function subscribeUiSettings(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateUiSetting(path, value) {
  if (!isValidUiSetting(path, value)) {
    console.warn(`[uiSettings] Valor no válido para "${path}":`, value);
    return;
  }
  const next = setIn(state, path, value);
  if (next === state) return;
  setState(next);
  storage.save(next);
}

export function resetUiSettings(paths) {
  const next = paths
    ? paths.reduce((acc, path) => {
      const def = getIn(DEFAULT_UI_SETTINGS, path);
      if (def === undefined) throw new Error(`[uiSettings] Preferencia desconocida: "${path}"`);
      return setIn(acc, path, def);
    }, state)
    : normalizeUiSettings(null);
  if (next === state) return;
  setState(next);
  storage.save(next);
}

// const [opacity, setOpacity] = useUiSetting('layout.surfaceOpacity');
export function useUiSetting(path) {
  if (getIn(DEFAULT_UI_SETTINGS, path) === undefined) {
    throw new Error(`[uiSettings] Preferencia desconocida: "${path}"`);
  }
  const value = useSyncExternalStore(subscribeUiSettings, () => getIn(state, path));
  const set = useCallback((v) => updateUiSetting(path, v), [path]);
  return [value, set];
}
