import { isValidElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsLeft, ChevronsRight,
  Menu, Minus, Plus, Shuffle, Square, Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Button, Checkbox, ConfirmDialog, EmptyState, Icon, Input,
  th as thClass, td as tdClass,
} from '@/components/ui/ui';
import { ColumnFilterButton } from './ColumnFilterButton';
import { Popover } from './Popover';
import { resolveCellValue, resolveGroupCaption, filterRows, sortRows, TABLE_ACTIONS } from './table.model';
import { readStorage, writeStorage } from './table.utils';

const EMPTY = [];
const PAGE_SIZES = [5, 10, 25, 50, 100];
const menuItem =
  'flex w-full items-center gap-2 rounded px-3 py-1 text-left text-sm transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40';
const menuTitle = 'px-3 pb-0.5 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground';

function ActionIcon({ icon }) {
  if (!icon) return null;
  if (typeof icon === 'string') return <Icon name={icon} />;
  if (isValidElement(icon)) return icon;
  const Component = icon; // componente de lucide-react
  return <Component className="size-4 shrink-0" aria-hidden="true" />;
}

function PageInput({ page, total, onChange }) {
  const [draft, setDraft] = useState(String(page));
  useEffect(() => setDraft(String(page)), [page]);
  const commit = () => {
    const v = parseInt(draft, 10);
    if (v >= 1 && v <= total) onChange(v);
    else setDraft(String(page));
  };
  return (
    <Input
      value={draft}
      inputMode="numeric"
      aria-label="Página"
      className="h-8 w-12 px-1 text-center"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  );
}

/**
 * Tabla de datos con selección, ordenación, filtros por columna, agrupación,
 * paginación, columnas visibles/redimensionables (persistidas) y acciones.
 *
 * Los datos son "controlados": el padre aporta `data` y reacciona a los
 * callbacks (onRefresh, onCreate, onEdit, onDelete...) actualizándolos.
 * Define `columns` fuera del componente (o con useMemo) para evitar recálculos.
 */
export function DataTable({
  tableKey = 'table',
  data = EMPTY,
  columns = EMPTY,
  actions = EMPTY,
  loading = false,
  pageSize: pageSizeProp,        // número, o 'none' para no paginar
  resizeColumns = false,
  confirmDelete = false,
  className,
  // visibilidad
  hideRowSelection = false,
  hideToolbar = false,
  hideStatusbar = false,
  hideButtons = false,
  hideCrudButtons = false,
  hidePagination = false,
  hideMenuButton = false,
  hideMenuSelection = false,
  hideMenuColumns = false,
  hideMenuPagination = false,
  // callbacks (cada botón CRUD solo aparece si existe su callback)
  onRefresh,
  onCreate,
  onEdit,     // (item) => void
  onDelete,   // (ids) => void | Promise
  onAction,   // (actionKey) => void  — acciones sin onClick propio
  onRowClick, // (id) => void
}) {
  const storageKey = (suffix) => `app-table-${tableKey}-${suffix}`;

  // ─── Estado ─────────────────────────────────────────────────
  const [selected, setSelected] = useState(() => new Set());
  const [onlySelected, setOnlySelected] = useState(null); // Set<id> | null
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => {
    if (pageSizeProp === 'none') return Infinity;
    const saved = readStorage(storageKey('page-size'), pageSizeProp ?? 10);
    return Number.isFinite(saved) ? saved : 10;
  });
  const [sort, setSort] = useState({ column: null, direction: null });
  const [filters, setFilters] = useState({});
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [widths, setWidths] = useState(() => readStorage(storageKey('column-widths'), {}));
  const [visibleKeys, setVisibleKeys] = useState(() => {
    const defaults = columns
      .filter((c) => c.isVisible !== false || c.options?.canBeRemoved === false)
      .map((c) => c.key);
    const saved = readStorage(storageKey('visible-columns'), defaults);
    return new Set(Array.isArray(saved) ? saved : defaults);
  });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const widthsRef = useRef(widths);
  widthsRef.current = widths;
  const skipSortRef = useRef(false);

  // Si cambian los datos: se descartan selecciones inexistentes y la vista "solo seleccionados"
  useEffect(() => {
    const ids = new Set(data.map((r) => r.id));
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
    setOnlySelected(null);
  }, [data]);

  // ─── Datos derivados ────────────────────────────────────────
  const visibleColumns = useMemo(
    () => columns.filter((c) => c.options?.canBeRemoved === false || visibleKeys.has(c.key)),
    [columns, visibleKeys],
  );

  const filtered = useMemo(() => {
    const rows = filterRows(data, columns, filters);
    return onlySelected ? rows.filter((r) => onlySelected.has(r.id)) : rows;
  }, [data, columns, filters, onlySelected]);

  const sorted = useMemo(() => sortRows(filtered, columns, sort), [filtered, columns, sort]);

  const paged = Number.isFinite(pageSize);
  const totalPages = paged ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => (paged ? sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize) : sorted),
    [sorted, paged, currentPage, pageSize],
  );

  const groupColumn = sort.column && sort.direction
    ? columns.find((c) => c.key === sort.column && c.grouping)
    : null;

  const groupInfo = useMemo(() => {
    if (!groupColumn) return null;
    const keyOf = new Map();
    const rowsByKey = new Map();
    for (const item of sorted) {
      const value = resolveCellValue(groupColumn, item);
      const key = groupColumn.grouping.getGroupKey?.(value, groupColumn, sorted, data) || String(value);
      keyOf.set(item.id, key);
      const arr = rowsByKey.get(key);
      if (arr) arr.push(item);
      else rowsByKey.set(key, [item]);
    }
    return { keyOf, rowsByKey };
  }, [groupColumn, sorted, data]);

  const activeFilters = Object.keys(filters).length + (onlySelected ? 1 : 0);
  const allChecked = sorted.length > 0 && sorted.every((r) => selected.has(r.id));

  // ─── Handlers ───────────────────────────────────────────────
  const handleFilterChange = useCallback((key, searchText, values) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (searchText.length === 0 && values.size === 0) delete next[key];
      else next[key] = { searchText, selectedValues: values };
      return next;
    });
    setPage(1);
  }, []);

  const toggleSort = (col) => {
    if (skipSortRef.current || !col.sorter) return;
    setPage(1);
    setSort((s) => {
      if (s.column !== col.key) return { column: col.key, direction: 'asc' };
      const direction = s.direction === 'asc' ? 'desc' : s.direction === 'desc' ? null : 'asc';
      return { column: col.key, direction };
    });
  };

  const toggleRow = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = (checked) => setSelected(checked ? new Set(sorted.map((r) => r.id)) : new Set());

  const toggleColumn = (key) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      writeStorage(storageKey('visible-columns'), [...next]);
      return next;
    });
  };

  const changePageSize = (size) => {
    setPageSize(size);
    setPage(1);
    writeStorage(storageKey('page-size'), size);
  };

  const toggleGroup = (key) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleMenuAction = (key) => {
    const ids = sorted.map((r) => r.id);
    if (key === TABLE_ACTIONS.SELECT_ALL) setSelected(new Set(ids));
    else if (key === TABLE_ACTIONS.CLEAR_ALL) setSelected(new Set());
    else if (key === TABLE_ACTIONS.INVERT_SELECTION) setSelected(new Set(ids.filter((id) => !selected.has(id))));
    else if (key === TABLE_ACTIONS.SHOW_ONLY_SELECTED) {
      setOnlySelected(onlySelected ? null : new Set(selected));
      setPage(1);
    } else onAction?.(key);
  };

  const runAction = (action) => {
    if (action.onClick) action.onClick(selected);
    else onAction?.(action.key);
  };

  const handleEdit = () => {
    const [id] = [...selected];
    const item = data.find((r) => r.id === id);
    if (item) onEdit?.(item);
  };

  const runDelete = async () => {
    setDeleting(true);
    try {
      await onDelete?.([...selected]);
      setSelected(new Set());
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };
  const requestDelete = () => (confirmDelete ? setDeleteOpen(true) : runDelete());

  // ─── Atajos de teclado ──────────────────────────────────────
  const handleKeyDown = (e) => {
    if (loading || deleteOpen || deleting || e.repeat) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.target.closest('button, a, textarea, select, input:not([type="checkbox"])')) return;
    let action;
    if (e.key === 'Insert') action = onCreate;
    else if (e.key === 'Delete' && selected.size > 0) action = onDelete && requestDelete;
    else if (e.key === 'Enter' && selected.size === 1) action = onEdit && handleEdit;

    if (!action) return;
    e.preventDefault();
    action();
  };

  // ─── Redimensionado de columnas ─────────────────────────────
  const startResize = (e) => {
    e.preventDefault();
    e.stopPropagation();
    let cell = e.currentTarget.closest('th');
    const next = cell.nextElementSibling;
    // Si la siguiente es la última columna, se redimensiona esa (en sentido inverso)
    const invert = !!(next && !next.nextElementSibling);
    if (invert) cell = next;
    const st = { key: cell.dataset.key, startX: e.pageX, startWidth: cell.offsetWidth, invert };
    let raf = 0;

    const move = (ev) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const diff = ev.pageX - st.startX;
        const w = st.startWidth + (st.invert ? -diff : diff);
        if (w > 50) setWidths((p) => ({ ...p, [st.key]: w }));
      });
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      document.body.classList.remove('select-none', 'cursor-col-resize');
      skipSortRef.current = true; // evita que el click final ordene la columna
      setTimeout(() => { skipSortRef.current = false; }, 0);
      writeStorage(storageKey('column-widths'), widthsRef.current);
    };
    document.body.classList.add('select-none', 'cursor-col-resize');
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // ─── Render ─────────────────────────────────────────────────
  const buttonActions = actions.filter((a) => (a.show ?? 'button') !== 'menu');
  const menuActions = actions.filter((a) => (a.show ?? 'button') === 'menu' || a.show === 'both');
  const colSpan = visibleColumns.length + (hideRowSelection ? 0 : 1);
  const divider = <div className="mx-1 h-5 w-px shrink-0 bg-border" />;
  const hasCrud = !hideCrudButtons && (onRefresh || onCreate || onEdit || onDelete);

  const statusText = (
    <>
      {sorted.length} elemento/s
      {activeFilters > 0 && ` (${sorted.length}/${data.length} filtrados)`}
      {selected.size > 0 && ` (${selected.size} seleccionado/s)`}
      <br />
      Página {currentPage}/{totalPages}
    </>
  );

  const bodyRows = [];
  if (loading) {
    const count = Math.max(pageRows.length, 5);
    for (let i = 0; i < count; i++) {
      bodyRows.push(
        <tr key={`sk-${i}`} className="border-b">
          {Array.from({ length: colSpan }, (_, j) => (
            <td key={j} className={tdClass}><div className="h-5 animate-pulse rounded bg-muted" /></td>
          ))}
        </tr>,
      );
    }
  } else if (pageRows.length === 0) {
    bodyRows.push(
      <tr key="empty">
        <td colSpan={colSpan}>
          <EmptyState>Sin registros</EmptyState>
        </td>
      </tr>,
    );
  } else {
    let lastKey = null;
    let idx = 0;
    for (const row of pageRows) {
      let groupKey = null;
      if (groupInfo) {
        groupKey = groupInfo.keyOf.get(row.id);
        if (groupKey !== lastKey) {
          lastKey = groupKey;
          idx = 0;
          const { text, className: cls } = resolveGroupCaption(
            groupColumn, resolveCellValue(groupColumn, row), groupKey,
            groupInfo.rowsByKey.get(groupKey) ?? EMPTY, sorted, data,
          );
          const isCollapsed = collapsed.has(groupKey);
          bodyRows.push(
            <tr key={`g-${groupKey}`}>
              <td colSpan={colSpan} className={cls}>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost" size="icon" className="size-6"
                    aria-expanded={!isCollapsed}
                    aria-label={isCollapsed ? 'Expandir grupo' : 'Contraer grupo'}
                    onClick={() => toggleGroup(groupKey)}
                  >
                    {isCollapsed ? <Plus className="size-3" /> : <Minus className="size-3" />}
                  </Button>
                  <div className="flex-1">{text}</div>
                </div>
              </td>
            </tr>,
          );
        }
        if (collapsed.has(groupKey)) continue;
      }

      const isSelected = selected.has(row.id);
      const striped = idx++ % 2 === 1;
      bodyRows.push(
        <tr
          key={row.id}
          onClick={onRowClick ? () => onRowClick(row.id) : undefined}
          className={cn(
            'border-b transition-colors hover:bg-muted',
            onRowClick && 'cursor-pointer',
            isSelected ? 'bg-primary/10' : striped && 'bg-muted/40',
          )}
        >
          {!hideRowSelection && (
            <td className={cn(tdClass, 'w-10')} onClick={(e) => e.stopPropagation()}>
              <Checkbox
                checked={isSelected}
                onChange={() => toggleRow(row.id)}
                aria-label="Seleccionar fila"
                className="cursor-pointer"
              />
            </td>
          )}
          {visibleColumns.map((col) => (
            <td key={col.key} className={cn(tdClass, 'text-sm', col.className)}>
              {col.cellRender ? col.cellRender(row, col) : String(resolveCellValue(col, row) ?? '')}
            </td>
          ))}
        </tr>,
      );
    }
  }

  return (
    <div
      className={cn('space-y-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {!hideToolbar && (
        <div className="w-full overflow-x-auto">
          <div className="flex w-full min-w-max items-center gap-1 rounded-lg border bg-muted/40 px-1 py-1">
            {!hideStatusbar && (
              <span className="hidden flex-1 whitespace-nowrap px-2 text-left text-sm text-muted-foreground md:block">
                {statusText}
              </span>
            )}

            {!hideButtons && (
              <div className="ml-auto flex items-center gap-1">
                {/* CRUD */}
                {!hideCrudButtons && onRefresh && (
                  <Button variant="ghost" size="icon" title="Refrescar" aria-label="Refrescar" onClick={onRefresh}>
                    <Icon name="refresh" />
                  </Button>
                )}
                {!hideCrudButtons && onCreate && (
                  <Button variant="ghost" size="icon" title="Nuevo" aria-label="Nuevo" onClick={onCreate}>
                    <Icon name="plus" />
                  </Button>
                )}
                {!hideCrudButtons && onDelete && (
                  <Button
                    variant="ghost" size="icon" title="Eliminar" aria-label="Eliminar"
                    disabled={selected.size === 0} onClick={requestDelete}
                  >
                    <Icon name="trash" />
                  </Button>
                )}
                {!hideCrudButtons && onEdit && (
                  <Button
                    variant="ghost" size="icon" title="Editar" aria-label="Editar"
                    disabled={selected.size !== 1} onClick={handleEdit}
                  >
                    <Icon name="edit" />
                  </Button>
                )}
                {hasCrud && divider}

                {/* Acciones personalizadas */}
                {buttonActions.map((a) => (
                  <Button
                    key={a.key}
                    variant="ghost"
                    size={a.icon ? 'icon' : 'sm'}
                    title={a.label}
                    aria-label={a.label}
                    disabled={a.enabledWhen ? !a.enabledWhen(selected) : false}
                    onClick={() => runAction(a)}
                  >
                    {a.icon ? <ActionIcon icon={a.icon} /> : a.label}
                  </Button>
                ))}
                {buttonActions.length > 0 && divider}

                {/* Paginación */}
                {!hidePagination && (
                  <>
                    <Button variant="ghost" size="icon" aria-label="Primera página" disabled={currentPage === 1} onClick={() => setPage(1)}>
                      <ChevronsLeft className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Página anterior" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                      <ChevronLeft className="size-4" />
                    </Button>
                    <PageInput page={currentPage} total={totalPages} onChange={setPage} />
                    <Button variant="ghost" size="icon" aria-label="Página siguiente" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
                      <ChevronRight className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Última página" disabled={currentPage === totalPages} onClick={() => setPage(totalPages)}>
                      <ChevronsRight className="size-4" />
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* Menú */}
            {!hideMenuButton && (
              <>
                {divider}
                <Popover
                  className="w-72"
                  trigger={({ toggle }) => (
                    <Button variant="ghost" size="icon" title="Más opciones" aria-label="Más opciones" onClick={toggle}>
                      <Menu className="size-4" />
                    </Button>
                  )}
                >
                  {({ close }) => {
                    const run = (fn) => () => { fn(); close(); };
                    return (
                      <div>
                        {menuActions.length > 0 && <p className={menuTitle}>Acciones</p>}
                        {menuActions.map((a) => (
                          <button
                            key={a.key} type="button" className={menuItem}
                            disabled={a.enabledWhen ? !a.enabledWhen(selected) : false}
                            onClick={run(() => runAction(a))}
                          >
                            <ActionIcon icon={a.icon} />
                            <span>{a.label}</span>
                          </button>
                        ))}

                        {!hideMenuSelection && (
                          <>
                            <p className={menuTitle}>Selección</p>
                            <button type="button" className={menuItem}
                              disabled={sorted.length === 0 || allChecked}
                              onClick={run(() => handleMenuAction(TABLE_ACTIONS.SELECT_ALL))}>
                              <CheckSquare className="size-4 shrink-0" /><span>Seleccionar todos</span>
                            </button>
                            <button type="button" className={menuItem}
                              disabled={selected.size === 0}
                              onClick={run(() => handleMenuAction(TABLE_ACTIONS.CLEAR_ALL))}>
                              <Square className="size-4 shrink-0" /><span>Limpiar selección</span>
                            </button>
                            <button type="button" className={menuItem}
                              disabled={selected.size === 0 || allChecked}
                              onClick={run(() => handleMenuAction(TABLE_ACTIONS.INVERT_SELECTION))}>
                              <Shuffle className="size-4 shrink-0" /><span>Invertir selección</span>
                            </button>
                            <button type="button" className={menuItem}
                              disabled={!onlySelected && (selected.size === 0 || selected.size === data.length)}
                              onClick={run(() => handleMenuAction(TABLE_ACTIONS.SHOW_ONLY_SELECTED))}>
                              <Filter className="size-4 shrink-0" />
                              <span>{onlySelected ? 'Mostrar todos' : 'Mostrar solo seleccionados'}</span>
                            </button>
                          </>
                        )}

                        {!hideMenuColumns && (
                          <>
                            <p className={menuTitle}>Columnas</p>
                            <div className="max-h-40 overflow-auto rounded-lg border p-1">
                              {columns.map((col) => (
                                <label key={col.key} className="flex cursor-pointer select-none items-center gap-2 rounded px-2 py-1 hover:bg-muted">
                                  <Checkbox
                                    checked={visibleColumns.includes(col)}
                                    disabled={col.options?.canBeRemoved === false}
                                    onChange={() => toggleColumn(col.key)}
                                  />
                                  <span className="text-sm">{col.title}</span>
                                </label>
                              ))}
                            </div>
                          </>
                        )}

                        {!hideMenuPagination && (
                          <>
                            <p className={menuTitle}>Filas por página</p>
                            <div className="flex gap-1 px-1 pb-1">
                              {PAGE_SIZES.map((size) => (
                                <Button
                                  key={size} variant="ghost" size="sm"
                                  className={cn('flex-1 px-2', pageSize === size && 'bg-muted')}
                                  onClick={run(() => changePageSize(size))}
                                >
                                  {size}
                                </Button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  }}
                </Popover>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tabla */}
      <div className="overflow-x-auto overflow-y-clip rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted/60">
            <tr>
              {!hideRowSelection && (
                <th className={cn(thClass, 'w-10 border-b')}>
                  <Checkbox
                    checked={allChecked}
                    onChange={(e) => toggleAll(e.target.checked)}
                    aria-label="Seleccionar todos"
                    className="cursor-pointer"
                  />
                </th>
              )}
              {visibleColumns.map((col, i) => {
                const width = widths[col.key] ?? col.width;
                const isSorted = sort.column === col.key && sort.direction;
                return (
                  <th
                    key={col.key}
                    data-key={col.key}
                    aria-sort={isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    style={width ? { width } : undefined}
                    onClick={() => toggleSort(col)}
                    className={cn(
                      thClass, 'relative border-b border-l py-0', // normal-case: el título no va en mayúsculas
                      'normal-case tracking-normal text-sm text-foreground',
                      col.sorter && 'cursor-pointer hover:bg-muted',
                      col.className,
                    )}
                  >
                    <div className="flex items-center">
                      <span className="flex-1 py-2 text-left">{col.title}</span>
                      {isSorted && (sort.direction === 'asc'
                        ? <ChevronUp className="ml-1 size-3 shrink-0" />
                        : <ChevronDown className="ml-1 size-3 shrink-0" />)}
                      {col.options?.shouldShowFilterButton !== false && (
                        <ColumnFilterButton
                          column={col}
                          data={data}
                          filter={filters[col.key]}
                          onChange={handleFilterChange}
                        />
                      )}
                      {resizeColumns && i < visibleColumns.length - 1 && (
                        <div
                          onMouseDown={startResize}
                          onClick={(e) => e.stopPropagation()}
                          style={{ height: 10000 }}
                          className="absolute right-0 top-0 z-10 w-1 cursor-col-resize transition-colors hover:border-r-2 hover:border-primary/40 hover:bg-primary/20"
                        />
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>{bodyRows}</tbody>
        </table>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar"
          message={`¿Eliminar ${selected.size} elemento/s seleccionado/s? Esta acción no se puede deshacer.`}
          busy={deleting}
          onConfirm={runDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
    </div>
  );
}

export default DataTable;
