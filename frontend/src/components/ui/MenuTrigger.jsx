import { Fragment, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Icon} from './ui';
import { FloatingPortal } from './FloatingPortal';

/**
 * MenuItem:
 *  {
 *    id, label, icon?,          // icon: nombre registrado en ICONS de ui.jsx
 *    separator?,                // línea separadora ENCIMA del ítem
 *    disabled?,
 *    action?: () => void,       // se ejecuta al seleccionar y cierra el menú
 *    children?: MenuItem[],     // submenú a la derecha
 *    popover?: ReactNode | ({ close }) => ReactNode,   // contenido libre a la derecha
 *  }
 *
 * Uso:
 *   <MenuTrigger items={items}>
 *     <Button variant="outline">Configuración</Button>
 *   </MenuTrigger>
 *
 * El hijo debe ser un elemento focusable (Button, <button>, <a>).
 */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ITEM = '[role="menuitem"]:not([aria-disabled="true"])';
const MENU_KEYS = ['Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Escape'];

const stop = (e) => e.stopPropagation(); // los eventos de un portal burbujean al padre en React

/* ---------- Popover ---------- */
function Popover({
  anchor,
  placement = 'right-start',
  offset = 4,
  className,
  onDismiss,
  onClose,
  children,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    (el?.querySelector(FOCUSABLE) ?? el)?.focus();
  }, []);

  const onKeyDown = (e) => {
    e.stopPropagation(); // el menú padre no debe interpretar flechas dentro del popover
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;

    // Focus trap
    const el = ref.current;
    const list = [...el.querySelectorAll(FOCUSABLE)];
    if (!list.length) {
      e.preventDefault();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === el)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

return (
    <FloatingPortal
      anchor={anchor}
      placement={placement}
      offset={offset}
      onDismiss={onDismiss}
      innerRef={ref}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onClick={stop}
      className={cn(
        'min-w-56 max-w-sm rounded-xl border bg-background/95 p-4 text-card-foreground shadow-xl outline-none',
        className,
      )}
    >
      {children}
    </FloatingPortal>
  );
}

/* ---------- Menú (recursivo) ---------- */
function Menu({ items, anchor, depth = 0, placement, offset, onDismiss, onClose, onCloseAll }) {
  const menuRef = useRef(null);
  const [child, setChild] = useState(null); // { item, el } del submenú/popover abierto

  useEffect(() => {
    menuRef.current?.querySelector(ITEM)?.focus();
  }, []);

  const closeChild = () => {
    child?.el.focus();
    setChild(null);
  };

  const onItemClick = (item, el) => {
    if (item.children?.length || item.popover) {
      setChild(child?.item === item ? null : { item, el });
      return;
    }
    item.action?.();
    onCloseAll();
  };

  const onKeyDown = (e) => {
    if (!MENU_KEYS.includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();

    const list = [...e.currentTarget.querySelectorAll(ITEM)].filter((el) => el.closest('[role="menu"]') === e.currentTarget);
    const current = document.activeElement;
    const idx = list.indexOf(current);
    const focus = (i) => list[(i + list.length) % list.length]?.focus();

    switch (e.key) {
      case 'Tab': onCloseAll(); break;
      case 'ArrowDown': focus(idx + 1); break;
      case 'ArrowUp': focus(idx < 0 ? list.length - 1 : idx - 1); break;
      case 'Home': focus(0); break;
      case 'End': focus(list.length - 1); break;
      case 'ArrowRight': {
        const item = items[Number(current?.dataset?.index)];
        if (idx >= 0 && (item?.children?.length || item?.popover)) setChild({ item, el: current });
        break;
      }
      case 'ArrowLeft': if (depth > 0) onClose(); break;
      case 'Escape': onClose(); break;
    }
  };

  const renderChild = () => {
    if (!child) return null;
    const { item, el } = child;
    const dismiss = () => setChild(null);

    if (item.children?.length) {
      return (
        <Menu
          items={item.children}
          anchor={el}
          depth={depth + 1}
          placement="right-start"
          offset={2}
          onDismiss={dismiss}
          onClose={closeChild}
          onCloseAll={onCloseAll}
        />
      );
    }
    const content = typeof item.popover === 'function' ? item.popover({ close: onCloseAll }) : item.popover;
    return (
      <Popover anchor={el} onDismiss={dismiss} onClose={closeChild}>
        {content}
      </Popover>
    );
  };

  return (
    <FloatingPortal
      anchor={anchor}
      placement={placement}
      offset={offset}
      onDismiss={onDismiss}
      innerRef={menuRef}
      role="menu"
      onKeyDown={onKeyDown}
      onClick={stop}
      className="min-w-44 rounded-lg border bg-background/90 p-1 text-card-foreground shadow-xl space-y-0.5"
    >
      {items.map((item, i) => {
        const hasChild = !!(item.children?.length || item.popover);
        return (
          <Fragment key={item.id ?? i}>
            {item.separator && <div role="separator" className="my-1 border-t" />}
            <button
              type="button"
              role="menuitem"
              data-index={i}
              disabled={item.disabled}
              aria-disabled={item.disabled || undefined}
              aria-haspopup={hasChild || undefined}
              aria-expanded={hasChild ? child?.item === item : undefined}
              onClick={(e) => onItemClick(item, e.currentTarget)}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm',
                'hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
                'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                'text-ellipsis overflow-hidden whitespace-nowrap',
                item.selected && 'bg-muted'
              )}
            >
              {item.icon && typeof item.icon === 'string' ? <Icon name={item.icon} /> : item.icon }
              <span className="flex-1">{item.label}</span>
              {item.children?.length ? (
                <Icon name="chevron-right" className="opacity-50" />
              ) : item.popover ? (
                <Icon name="more-horizontal" className="opacity-50" />
              ) : null}
            </button>
          </Fragment>
        );
      })}
      {renderChild()}
    </FloatingPortal>
  );
}

/* ---------- Trigger ---------- */
export function MenuTrigger({ items = [], children, placement, className }) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState(null);

  const close = () => {
    setOpen(false);
    anchor?.querySelector(FOCUSABLE)?.focus();
  };

  return (
    <>
      <span
        ref={setAnchor}
        className={cn('inline-flex', className)}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
          } else if (e.key === 'Escape' && open) {
            e.preventDefault();
            close(); // cierra el menú y devuelve el foco al botón
          }
        }}
      >
        {children}
      </span>
      {open && (
        <Menu
          items={items}
          anchor={anchor}
          placement={placement}
          onDismiss={() => setOpen(false)}
          onClose={close}
          onCloseAll={close}
        />
      )}
    </>
  );
}
