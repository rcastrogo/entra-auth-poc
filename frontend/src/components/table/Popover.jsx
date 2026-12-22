import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

/**
 * Popover sencillo renderizado en un portal con posición fija, para que no lo
 * recorte el `overflow` de la tabla.
 *
 * <Popover trigger={({ toggle, open }) => <Button onClick={toggle}>…</Button>}>
 *   {({ close }) => <div>contenido</div>}
 * </Popover>
 */
export function Popover({ trigger, children, className, onOpen }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = (e) => {
    e?.stopPropagation();
    if (!open) onOpen?.();
    setOpen(!open);
  };

  // Posiciona el panel bajo el botón (o encima si no cabe), alineado a la derecha.
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const t = triggerRef.current.getBoundingClientRect();
    const p = panelRef.current.getBoundingClientRect();
    const margin = 8;
    const left = Math.min(Math.max(margin, t.right - p.width), window.innerWidth - p.width - margin);
    let top = t.bottom + 4;
    if (top + p.height > window.innerHeight - margin) top = Math.max(margin, t.top - p.height - 4);
    setPos({ top, left });

    setTimeout(() => {
      panelRef.current.querySelectorAll('input, button, select, textarea')[0]?.focus();      
    }, 100);

  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return;
      close();
    };
    const onKey = (e) => e.key === 'Escape' && close();
    const onScroll = (e) => { if (!panelRef.current?.contains(e.target)) close(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open, close]);

  return (
    <>
      <span ref={triggerRef} className="inline-flex">{trigger({ toggle, open })}</span>
      {open && createPortal(
        <div
          ref={panelRef}
          // Los eventos de un portal burbujean por el árbol de React (p. ej. hasta el <th> que ordena)
          onClick={(e) => e.stopPropagation()}
          style={pos ?? { top: 0, left: 0, visibility: 'hidden' }}
          className={cn('fixed z-50 rounded-lg border bg-background/95 p-2 text-card-foreground shadow-xl', className)}
        >
          {typeof children === 'function' ? children({ close }) : children}
        </div>,
        document.body,
      )}
    </>
  );
}
