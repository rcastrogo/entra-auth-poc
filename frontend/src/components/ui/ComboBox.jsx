import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/ui';
import { cn } from '@/lib/utils';

const MAX_WIDTH = 360; // ajusta a tu gusto

function placeList(anchor, list) {
  const r = anchor.getBoundingClientRect();
  const viewport = document.documentElement.clientWidth;
  const below = window.innerHeight - r.bottom - 8;
  const up = below < 260 && r.top - 8 > below;
  Object.assign(list.style, {
    right: 'auto',
    width: 'max-content',
    minWidth: `${r.width}px`,
    maxWidth: `${Math.min(MAX_WIDTH, viewport - 16)}px`,
    top: up ? 'auto' : `${r.bottom + 4}px`,
    bottom: up ? `${window.innerHeight - r.top + 4}px` : 'auto',
    maxHeight: `${Math.min(260, up ? r.top - 8 : below)}px`,
  });
  // con el ancho ya calculado, evita que se salga por la derecha
  list.style.left = `${Math.max(8, Math.min(r.left, viewport - list.offsetWidth - 8))}px`;
}

/**
 * ComboBox · selector para listas largas.
 * options: [{ value, label, data? }] · resolve(data) personaliza cada opción.
 * Controlado con `value`, o no controlado con `defaultValue`.
 */
export default function ComboBox({
  options = [], resolve, name, value, defaultValue = '', onChange,
  placeholder = 'Seleccionar…', disabled, id, className,
}) {
  const listId = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const [inner, setInner] = useState(defaultValue);
  const [active, setActive] = useState(-1); // opción resaltada; -1 = cerrado

  const open = active >= 0;
  const current = value ?? inner;
  const selectedIndex = options.findIndex((o) => String(o.value) === String(current));
  const selected = options[selectedIndex];

  const show = () => setActive(Math.max(0, selectedIndex));
  const close = () => setActive(-1);

  const select = (option) => {
    close();
    if (option === selected) return;
    setInner(option.value);
    onChange?.(option.value);
  };

  // popover = capa superior: el diálogo no recorta la lista
  useLayoutEffect(() => {
    if (!open) return;
    listRef.current.showPopover?.();
    placeList(rootRef.current, listRef.current);
  }, [open]);

  useLayoutEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  // La lista es fija: si la página se mueve, se cierra
  useEffect(() => {
    if (!open) return;
    const onMove = (e) => e.target !== listRef.current && close();
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);

  const onKeyDown = (e) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }

    const list = listRef.current;
    const page = Math.floor(list.clientHeight / (list.firstElementChild?.offsetHeight || 32)) - 1;
    const moves = {
      ArrowDown: active + 1, ArrowUp: active - 1,
      PageDown: active + page, PageUp: active - page,
      Home: 0, End: options.length - 1,
    };

    if (e.key in moves) setActive(Math.max(0, Math.min(options.length - 1, moves[e.key])));
    else if (e.key === 'Enter' || e.key === ' ') options[active] && select(options[active]);
    else if (e.key === 'Escape') close();
    else return;

    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <span 
      ref={rootRef} 
      className={cn('inline-block', className)} 
      data-combo-open={open || undefined}>
      {name && <input type="hidden" name={name} value={current} />}
      <Button
        id={id}
        variant="outline"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        className="w-full justify-between"
        onClick={(e) => {
          e.currentTarget.focus(); // Safari no enfoca los botones al hacer clic
          open ? close() : show();
        }}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
        onBlur={close} // clic fuera y Tab
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown className="size-4 shrink-0" />
      </Button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          popover="manual"
          onMouseDown={(e) => e.preventDefault()} // el foco se queda en el botón
          className="fixed m-0 overflow-y-auto overflow-x-hidden rounded-md border bg-background/90 p-1 text-card-foreground shadow-lg"
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selectedIndex}
              onMouseMove={() => setActive(i)}
              onClick={() => select(o)}
              className={cn('flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm', i === active && 'bg-muted')}
            >
              <span className="min-w-0 flex-1 truncate">
                {(resolve && o.data && resolve(o.data)) || o.label}
              </span>
              {i === selectedIndex && <Check className="size-4 shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
