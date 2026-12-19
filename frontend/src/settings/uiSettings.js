// Esquema, valores por defecto y validación de las preferencias de UI.
// Es la única fuente de verdad: para añadir una preferencia nueva basta con
// añadirla a DEFAULT_UI_SETTINGS (y, si necesita algo más que "mismo tipo
// que el valor por defecto", una regla en RULES).

export const UI_SETTINGS_VERSION = 1;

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

export const THEME_MODES = ['light', 'dark', 'system'];
export const BLEND_MODES = ['lighter', 'multiply'];
export const CAMERA_MODES = ['off', 'drift', 'director', 'interactive'];

export const DEFAULT_UI_SETTINGS = deepFreeze({
  theme: {
    mode: 'system',
    palette: 'violet',
  },
  layout: {
    showBackground: false,
    showHeaderBackground: false,
    surfaceOpacity: 0.8,
  },
  backgroundFx: {
    effect: 'auto',
    autoIntervalMs: 2500,
    speed: 0.48,
    density: 1,
    fps: 30,
    resolution: 0.6,
    interactive: false,
    camera: 'drift',
    cameraStrength: 1,
    opacity: 0.3,
    light: {
      opacity: 0.6,
      background: '#f6f7fb',
      blend: 'multiply',
      colors: ['#0ea5e9', '#6366f1', '#10b981', '#ec4899'],
    },
    dark: {
      opacity: 0.4,
      background: '#09090b',
      blend: 'lighter',
      colors: ['#38bdf8', '#818cf8', '#34d399', '#f472b6'],
    },
  },
});

const isUnit = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const isPositive = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isNonEmptyString = (v) => typeof v === 'string' && v.length > 0;
const isHexColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isColorList = (v) => Array.isArray(v) && v.length > 0 && v.every(isHexColor);

const RULES = {
  'theme.mode': (v) => THEME_MODES.includes(v),
  'theme.palette': (v) => PALETTES.some((p) => p.id === v),
  'layout.surfaceOpacity': isUnit,
  'backgroundFx.effect': isNonEmptyString,
  'backgroundFx.autoIntervalMs': (v) => isPositive(v) && v >= 500,
  'backgroundFx.speed': isPositive,
  'backgroundFx.density': isPositive,
  'backgroundFx.fps': (v) => Number.isInteger(v) && v >= 1 && v <= 120,
  'backgroundFx.resolution': (v) => isUnit(v) && v > 0,
  'backgroundFx.camera': (v) => CAMERA_MODES.includes(v),
  'backgroundFx.cameraStrength': (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 2,
  'backgroundFx.opacity': isUnit,
  'backgroundFx.light.opacity': isUnit,
  'backgroundFx.light.background': isHexColor,
  'backgroundFx.light.blend': (v) => BLEND_MODES.includes(v),
  'backgroundFx.light.colors': isColorList,
  'backgroundFx.dark.opacity': isUnit,
  'backgroundFx.dark.background': isHexColor,
  'backgroundFx.dark.blend': (v) => BLEND_MODES.includes(v),
  'backgroundFx.dark.colors': isColorList,
};

const pct = (v) => `${Math.round(v * 100)}%`;

const fxVariantMeta = (variant) => ({
  [`backgroundFx.${variant}.opacity`]: { label: 'Intensidad', type: 'range', min: 0, max: 1, step: 0.05, format: pct },
  [`backgroundFx.${variant}.blend`]: {
    label: 'Mezcla',
    type: 'select',
    options: [
      { value: 'lighter', label: 'Aclarar' },
      { value: 'multiply', label: 'Multiplicar' },
    ],
  },
  [`backgroundFx.${variant}.background`]: { label: 'Color de fondo', type: 'color' },
  [`backgroundFx.${variant}.colors`]: { label: 'Colores', type: 'colors' },
});

// Cómo se muestra cada preferencia editable en la UI (ver UiSettingControl).
// Los rangos deben ser compatibles con las reglas de validación de RULES.
export const UI_SETTINGS_META = {
  'backgroundFx.speed': { label: 'Velocidad', type: 'range', min: 0.1, max: 2, step: 0.02, format: (v) => `${v.toFixed(2)}×` },
  'backgroundFx.density': { label: 'Densidad', type: 'range', min: 0.25, max: 2, step: 0.05, format: (v) => `${v.toFixed(2)}×` },
  'backgroundFx.fps': { label: 'FPS máximos', type: 'range', min: 10, max: 60, step: 5, format: (v) => `${v} fps` },
  'backgroundFx.resolution': { label: 'Resolución', type: 'range', min: 0.2, max: 1, step: 0.05, format: pct },
  'backgroundFx.autoIntervalMs': {
    label: 'Cambio automático cada', type: 'range', min: 1000, max: 30000, step: 500,
    format: (v) => `${(v / 1000).toFixed(1)} s`,
  },
  'backgroundFx.interactive': { label: 'Reaccionar al ratón', type: 'switch' },
  'backgroundFx.cameraStrength': {
    label: 'Intensidad de cámara', type: 'range', min: 0, max: 2, step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  'backgroundFx.opacity': { label: 'Opacidad', type: 'range', min: 0, max: 1, step: 0.05, format: pct },
  ...fxVariantMeta('light'),
  ...fxVariantMeta('dark'),
};

function deepFreeze(obj) {
  Object.values(obj).forEach((v) => {
    if (v && typeof v === 'object') deepFreeze(v);
  });
  return Object.freeze(obj);
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function sameType(value, def) {
  if (Array.isArray(def)) return Array.isArray(value);
  return typeof value === typeof def;
}

export function isValidUiSetting(path, value) {
  const def = getIn(DEFAULT_UI_SETTINGS, path);
  if (def === undefined || isPlainObject(def)) return false;
  const rule = RULES[path];
  return rule ? rule(value) : sameType(value, def);
}

export function getIn(obj, path) {
  return path.split('.').reduce((acc, key) => (isPlainObject(acc) ? acc[key] : undefined), obj);
}

// Copia inmutable: sólo se recrean los objetos del camino modificado, así los
// componentes suscritos a otras secciones mantienen la misma referencia.
export function setIn(obj, path, value) {
  const [key, ...rest] = path.split('.');
  const current = isPlainObject(obj) ? obj : {};
  const next = rest.length ? setIn(current[key], rest.join('.'), value) : value;
  return next === current[key] ? current : { ...current, [key]: next };
}

function merge(defaults, raw, prefix) {
  const source = isPlainObject(raw) ? raw : {};
  const out = {};
  for (const [key, def] of Object.entries(defaults)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const value = source[key];
    if (isPlainObject(def)) out[key] = merge(def, value, path);
    else out[key] = value !== undefined && isValidUiSetting(path, value) ? value : def;
  }
  return out;
}

// Combina valores guardados (parciales, antiguos o incorrectos) con los
// valores por defecto. Siempre devuelve un objeto completo y válido.
export function normalizeUiSettings(raw) {
  return merge(DEFAULT_UI_SETTINGS, raw, '');
}

function sameValue(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  }
  return Object.is(a, b);
}

// Sólo se persiste lo que el usuario ha cambiado; así, si cambian los valores
// por defecto en el código, se aplican a quien no los haya personalizado.
export function diffFromDefaults(settings, defaults = DEFAULT_UI_SETTINGS) {
  const out = {};
  for (const [key, def] of Object.entries(defaults)) {
    const value = settings?.[key];
    if (isPlainObject(def)) {
      const nested = diffFromDefaults(value, def);
      if (Object.keys(nested).length) out[key] = nested;
    } else if (value !== undefined && !sameValue(value, def)) {
      out[key] = value;
    }
  }
  return out;
}
