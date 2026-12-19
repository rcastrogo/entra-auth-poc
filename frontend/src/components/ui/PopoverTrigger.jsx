import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { FloatingPortal } from './FloatingPortal';

/**
 * PopoverTrigger · popover anclado a un elemento, abierto por click, por hover o por ambos.
 *
 * Props:
 *  - content    ReactNode | ({ close }) => ReactNode   contenido del popover
 *  - trigger    'click' (defecto) | 'hover' | 'both'
 *                 click: click abre/cierra.
 *                 hover: abre al entrar y cierra (con retardo) al salir del trigger y del popover.
 *                 both:  hover abre; un click lo "fija" (no se cierra al salir) y otro click lo cierra.
 *  - placement  ver FloatingPortal ('' | 'bottom-end' | 'top-end' | 'right-start' | 'left-start')
 *  - offset     separación en px respecto al ancla (4)
 *  - closeDelay ms de gracia al salir en modo hover, para poder cruzar al popover (150)
 *  - disabled   desactiva el popover
 *  - className  clases extra del panel
 *
 * Uso:
 *   <PopoverTrigger content={<p>Hola</p>}>
 *     <Button variant="outline">Info</Button>
 *   </PopoverTrigger>
 *
 * Importante: el hijo debe ser UN único elemento (Button, <button>, <a>…).
 * No se añade ningún contenedor con caja: el wrapper usa `display: contents`
 * y el ancla es el propio hijo, así que el layout del botón no cambia.
 */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function PopoverTrigger({
  content,
  children,
  trigger = 'click',
  placement = '',
  offset = 4,
  closeDelay = 150,
  disabled = false,
  className,
}) {
  // mode: null = cerrado | 'hover' = abierto por hover (efímero) | 'click' = abierto/fijado por click
  const [mode, setMode] = useState(null);
  const [anchor, setAnchor] = useState(null);

  const wrapperRef = useRef(null);
  const panelRef = useRef(null);
  const timerRef = useRef(null);
  const modeRef = useRef(null);
  modeRef.current = mode;

  const useClick = trigger === 'click' || trigger === 'both';
  const useHover = trigger === 'hover' || trigger === 'both';
  const open = mode !== null && !disabled;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const show = useCallback((next) => {
    // El ancla es el propio hijo (el wrapper no tiene caja).
    setAnchor(wrapperRef.current?.firstElementChild ?? null);
    setMode(next);
  }, []);

  const close = useCallback((restoreFocus = false) => {
    clearTimer();
    const wasClick = modeRef.current === 'click';
    setMode(null);
    if (restoreFocus && wasClick) wrapperRef.current?.firstElementChild?.focus?.();
  }, []);

  const scheduleClose = () => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      // Solo se cierra si sigue en hover; si se fijó con click, se mantiene.
      setMode((m) => (m === 'hover' ? null : m));
    }, closeDelay);
  };

  // Limpieza del temporizador al desmontar
  useEffect(() => clearTimer, []);

  // Si se desactiva estando abierto, se cierra
  useEffect(() => {
    if (disabled) close();
  }, [disabled, close]);

  // Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  // Accesibilidad del ancla
  useEffect(() => {
    if (!anchor) return;
    anchor.setAttribute('aria-haspopup', 'dialog');
    anchor.setAttribute('aria-expanded', String(open));
    return () => {
      anchor.removeAttribute('aria-haspopup');
      anchor.removeAttribute('aria-expanded');
    };
  }, [anchor, open]);

  // Foco dentro del popover solo cuando se abre/fija por click (en hover no se roba el foco)
  useEffect(() => {
    if (mode !== 'click') return;
    const el = panelRef.current;
    (el?.querySelector(FOCUSABLE) ?? el)?.focus();
  }, [mode]);

  /* ---------- Handlers del trigger ---------- */
  const onTriggerClick = () => {
    if (disabled || !useClick) return;
    clearTimer();
    if (mode === 'click') close(true);
    else show('click'); // cerrado → abre; abierto por hover → lo fija
  };

  const onTriggerEnter = () => {
    if (disabled || !useHover) return;
    clearTimer();
    if (modeRef.current === null) show('hover');
  };

  const onTriggerLeave = () => {
    if (useHover && modeRef.current === 'hover') scheduleClose();
  };

  /* ---------- Handlers del panel ---------- */
  const onPanelKeyDown = (e) => {
    e.stopPropagation();
    if (e.key !== 'Tab' || mode !== 'click') return; // focus trap solo si está fijado

    const el = panelRef.current;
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
    <>
      <span
        ref={wrapperRef}
        className="contents"
        onClick={onTriggerClick}
        onMouseEnter={onTriggerEnter}
        onMouseLeave={onTriggerLeave}
      >
        {children}
      </span>

      {open && anchor && (
        <FloatingPortal
          anchor={anchor}
          placement={placement}
          offset={offset}
          onDismiss={() => close()}
          innerRef={panelRef}
          role="dialog"
          tabIndex={-1}
          onKeyDown={onPanelKeyDown}
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={useHover ? clearTimer : undefined}
          onMouseLeave={useHover ? onTriggerLeave : undefined}
          className={cn(
            'min-w-56 max-w-sm rounded-xl border bg-background/90 p-4 text-card-foreground shadow-xl outline-none',
            className,
          )}
        >
          {typeof content === 'function' ? content({ close: () => close(true) }) : content}
        </FloatingPortal>
      )}
    </>
  );
}
