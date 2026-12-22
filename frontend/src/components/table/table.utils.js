// Utilidades mínimas para la tabla. Si ya tienes equivalentes en tu core
// (toDate, accentNumericComparer, debounce, getValueByPath...) puedes sustituirlas.

export function getValueByPath(obj, path) {
  return String(path)
    .split('.')
    .reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/** Comparador sin acentos, sin distinguir mayúsculas y con orden numérico ("a2" < "a10"). */
export const accentNumericComparer = (a, b) =>
  String(a).localeCompare(String(b), undefined, { sensitivity: 'accent', numeric: true });

export function debounce(fn, ms) {
  let t;
  const debounced = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(t);
  return debounced;
}

/** Acepta Date, ISO y "dd/mm/yyyy[, hh:mm[:ss]]" (formato de fmtDate en es-ES). */
export function toDate(v) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  const s = String(v ?? '').trim();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[, T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  const d = m
    ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))
    : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible */
  }
}
