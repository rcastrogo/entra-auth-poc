import { useEffect, useMemo, useRef, useState } from 'react';
import { Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Input } from '@/components/ui/ui';
import { Popover } from './Popover';
import { getColumnUniqueValues, toFilterKey } from './table.model';
import { debounce } from './table.utils';

/**
 * Filtro de una columna: caja de texto (contiene) + valores únicos seleccionables.
 * `onChange(columnKey, searchText, Set<string>)` debe ser estable (useCallback).
 */
export function ColumnFilterButton({ column, data, filter, onChange }) {
  const [searchText, setSearchText] = useState(filter?.searchText ?? '');
  const [selected, setSelected] = useState(() => new Set(filter?.selectedValues ?? []));
  const [values, setValues] = useState([]);

  const showTextBox = column.options?.shouldShowTextBox !== false;
  const showValueList = column.options?.shouldShowValueList !== false;
  const active = selected.size > 0 || searchText.length > 0;

  // Estado más reciente para el debounce (evita cierres con valores obsoletos)
  const latest = useRef({ searchText, selected });
  latest.current = { searchText, selected };

  const notifyDebounced = useMemo(
    () => debounce(() => onChange(column.key, latest.current.searchText, latest.current.selected), 300),
    [onChange, column.key],
  );
  useEffect(() => () => notifyDebounced.cancel(), [notifyDebounced]);

  const handleSearch = (text) => {
    setSearchText(text);
    latest.current = { ...latest.current, searchText: text };
    notifyDebounced();
  };

  const toggleValue = (name) => {
    const next = new Set(selected);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setSelected(next);
    notifyDebounced.cancel();
    onChange(column.key, latest.current.searchText, next);
  };

  const clear = () => {
    setSearchText('');
    setSelected(new Set());
    notifyDebounced.cancel();
    onChange(column.key, '', new Set());
  };

  const loadValues = () => {
    if (!showValueList) return;
    setValues(getColumnUniqueValues(column, data).map((v) => toFilterKey(v)));
  };

  return (
    <Popover
      className="w-64"
      onOpen={loadValues}
      trigger={({ toggle }) => (
        <Button
          variant="ghost"
          size="icon"
          className="relative size-6"
          onClick={toggle}
          aria-label={`Filtrar ${column.title}`}
        >
          <Filter className="size-3.5" aria-hidden="true" />
          {active && <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-amber-400" />}
        </Button>
      )}
    >
      <div className="space-y-2">
        <p className="border-b pb-2 text-center text-xs font-semibold text-muted-foreground">
          Filtrar: {column.title}
        </p>

        {showTextBox && (
          <Input
            type="text"
            placeholder="Buscar…"
            value={searchText}
            onChange={(e) => handleSearch(e.target.value)}
          />
        )}

        {showValueList && (
          <div>
            <p className="py-1 text-center text-xs text-muted-foreground">Valores únicos ({values.length})</p>
            <div className="max-h-40 overflow-auto rounded-md border p-1">
              {values.length === 0 ? (
                <p className="px-2 py-1 text-xs text-muted-foreground">No hay valores únicos</p>
              ) : (
                values.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleValue(name)}
                    className={cn(
                      'block w-full truncate px-2 py-1 mt-px text-left text-xs transition-colors hover:bg-muted rounded-sm',
                      'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
                      selected.has(name) && 'bg-primary/15 text-primary',
                    )}
                  >
                    {name === '' ? '(vacío)' : name}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {active && (
          <Button variant="outline" size="sm" className="w-full" onClick={clear}>
            Limpiar filtro
          </Button>
        )}
      </div>
    </Popover>
  );
}
