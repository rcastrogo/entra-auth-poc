import { accentNumericComparer, getValueByPath, toDate } from './table.utils';

/*
 * Definición de columna (Column):
 * {
 *   key, title, className, isVisible, width,
 *   sorter?:   true | 'campo' | (a, b) => number   // habilita la ordenación
 *   accessor?: 'campo' | (item) => valor            // valor usado para ordenar/filtrar/agrupar
 *   cellRender?: (item, column) => ReactNode        // contenido de la celda
 *   options?: { shouldShowFilterButton, shouldShowTextBox, shouldShowValueList, canBeRemoved },
 *   resolver?: ColumnValueResolver,                 // id -> etiqueta (tablas maestras)
 *   grouping?: ColumnGrouping,                      // agrupación al ordenar por esta columna
 * }
 *
 * Acción personalizada (ActionButton):
 * { key, label, icon?, show?: 'button' | 'menu' | 'both', onClick?(selectedSet), enabledWhen?(selectedSet) }
 */

export const TABLE_ACTIONS = {
  SELECT_ALL: 'select-all',
  CLEAR_ALL: 'clear-all',
  INVERT_SELECTION: 'invert-selection',
  SHOW_ONLY_SELECTED: 'show-only-selected',
};

export const DEFAULT_GROUP_CLASS =
  'bg-muted px-3 py-2 text-xs font-semibold tracking-wide text-muted-foreground border-b';

// ==============================================================
// Resolver de valores (id -> etiqueta)
// ==============================================================

export class ColumnValueResolver {
  /**
   * @param {object[]} data       Registros de la tabla maestra.
   * @param {string} idField      Campo identificador ('id', 'key'...).
   * @param {string} labelField   Campo a mostrar ('descripcion', 'name'...). Admite rutas 'a.b'.
   * @param {string} fallback     Valor cuando no hay coincidencia.
   */
  constructor(data, idField, labelField, fallback = '-') {
    this.idField = idField;
    this.labelField = labelField;
    this.fallback = fallback;
    this.map = new Map();
    this.sourceMap = new Map();
    this.load(data);
  }

  load(data) {
    this.map.clear();
    this.sourceMap.clear();
    for (const item of data) {
      const id = item[this.idField];
      this.map.set(id, getValueByPath(item, this.labelField) ?? this.fallback);
      this.sourceMap.set(id, item);
    }
  }

  resolve(item, column) {
    return this.map.get(item[column.key]) ?? this.fallback;
  }
  label(id) { return this.map.get(id) ?? this.fallback; }
  get(id) { return this.sourceMap.get(id); }
  entries() { return [...this.map.entries()]; }
  get size() { return this.map.size; }
}

// ==============================================================
// Agrupaciones
// ==============================================================

export function numericRangeGrouping(ranges = [
  { max: 10, label: 'Menores que 10' },
  { max: 100, label: 'Del 11 al 99' },
]) {
  return {
    getGroupKey(value, column) {
      const n = Number(value);
      if (Number.isNaN(n)) return `${column.title}: N/A`;
      for (const range of ranges) if (n < range.max) return `${column.title}: ${range.label}`;
      return `${column.title}: Mayores que ${ranges[ranges.length - 1]?.max ?? 0}`;
    },
  };
}

export function textInitialGrouping() {
  const initial = (value) => {
    const str = String(value ?? '').trim();
    return str.length > 0 ? str[0].toUpperCase() : '(vacío)';
  };
  return {
    getGroupKey: (value) => initial(value),
    getGroupCaption: (value, column, _rows, _data, groupRows) => ({
      text: `${column.title}: ${initial(value)} (${groupRows.length} Elementos)`,
      className: DEFAULT_GROUP_CLASS,
    }),
  };
}

export function valueGrouping(suffix = 'Elemento/s') {
  return {
    getGroupCaption: (value, column, _rows, _data, groupRows) => ({
      text: `${column.title}: ${value ?? '(vacío)'} (${groupRows.length} ${suffix})`,
      className: DEFAULT_GROUP_CLASS,
    }),
  };
}

export function dateRangeGrouping(ranges = [
  { maxDaysAgo: 7, label: 'Última semana' },
  { maxDaysAgo: 30, label: 'Último mes' },
  { maxDaysAgo: 90, label: 'Últimos 3 meses' },
  { maxDaysAgo: 365, label: 'Último año' },
]) {
  const getLabel = (value) => {
    const str = String(value ?? '').trim();
    if (!str || str === '-') return 'Sin fecha';
    const date = toDate(str);
    if (!date) return 'Fecha inválida';
    const diffDays = Math.floor((Date.now() - date.getTime()) / 86_400_000);
    if (diffDays < 0) return 'Futuro';
    const matched = ranges.find((r) => diffDays <= r.maxDaysAgo);
    return matched ? matched.label : `Más de ${ranges[ranges.length - 1]?.maxDaysAgo ?? 0} días`;
  };
  return {
    getGroupKey: (value) => getLabel(value),
    getGroupCaption: (value, column, _rows, _data, groupRows) => ({
      text: `${column.title}: ${getLabel(value)} (${groupRows.length} ${groupRows.length === 1 ? 'Elemento' : 'Elementos'})`,
      className: DEFAULT_GROUP_CLASS,
    }),
  };
}

/** Texto y clase de la fila de cabecera de un grupo. */
export function resolveGroupCaption(column, value, key, groupRows, rows, data) {
  let text = key;
  let className = DEFAULT_GROUP_CLASS;
  const cap = column.grouping.getGroupCaption?.(value, column, rows, data, groupRows);
  if (typeof cap === 'string') text = cap;
  else if (cap && typeof cap === 'object') {
    text = cap.text;
    className = cap.className ?? DEFAULT_GROUP_CLASS;
  }
  return { text, className };
}

// ==============================================================
// Valores, filtrado y ordenación
// ==============================================================

export function resolveCellValue(column, item) {
  const { accessor, resolver } = column;
  if (typeof accessor === 'function') return accessor(item);
  if (typeof accessor === 'string') return getValueByPath(item, accessor);
  if (resolver) return resolver.resolve(item, column);
  return getValueByPath(item, column.key);
}

/** Clave textual de un valor para filtros (null/undefined => ''). */
export const toFilterKey = (v) => (v == null ? '' : String(v));

/** Valores únicos (ordenados) que ofrece el filtro de una columna. */
export function getColumnUniqueValues(column, data) {
  if (!column || !data.length) return [];
  let values;
  if (column.resolver && typeof column.resolver.entries === 'function') {
    values = [...new Set(column.resolver.entries().map((e) => e[1]))];
  } else {
    values = [...new Set(data.map((row) => resolveCellValue(column, row)))];
  }
  return values.sort((a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return accentNumericComparer(a, b);
  });
}

/** filters: { [columnKey]: { searchText, selectedValues: Set<string> } } — AND lógico. */
export function filterRows(data, columns, filters) {
  const entries = Object.entries(filters);
  if (entries.length === 0) return data;
  return data.filter((row) => {
    for (const [key, { searchText, selectedValues }] of entries) {
      const column = columns.find((c) => c.key === key);
      if (!column) continue;
      const cell = toFilterKey(resolveCellValue(column, row));
      if (searchText.length > 0 && !cell.toLowerCase().includes(searchText.toLowerCase())) return false;
      if (selectedValues.size > 0 && !selectedValues.has(cell)) return false;
    }
    return true;
  });
}

export function sortRows(rows, columns, { column: key, direction }) {
  const list = [...rows];
  if (!key || !direction) return list;
  const column = columns.find((c) => c.key === key);
  if (!column || (!column.sorter && !column.resolver)) return list;

  const getValue = typeof column.sorter === 'string'
    ? (r) => getValueByPath(r, column.sorter)
    : (r) => resolveCellValue(column, r);
  const sign = direction === 'asc' ? 1 : -1;

  return list.sort((a, b) => {
    let result;
    if (typeof column.sorter === 'function') {
      result = column.sorter(a, b);
    } else {
      const va = getValue(a);
      const vb = getValue(b);
      if (va == null && vb == null) result = 0;
      else if (va == null) result = -1;
      else if (vb == null) result = 1;
      else if (typeof va === 'string' && typeof vb === 'string') result = accentNumericComparer(va, vb);
      else result = va < vb ? -1 : va > vb ? 1 : 0;
    }
    return sign * result;
  });
}
