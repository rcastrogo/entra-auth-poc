import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Calcula y aplica left/top (position: fixed) del panel respecto al ancla.
 *
 * placement: '' | '<lado>' | '<lado>-<alineación>'
 *  - lado:        'top' | 'bottom' | 'left' | 'right'
 *  - alineación:  'start' | 'end'
 *
 * Lados verticales (top / bottom):
 *  - ''  (por defecto)  equivale a 'bottom': debajo del ancla; si no cabe, encima.
 *                       Alineado a la izquierda o, si desborda, a la derecha.
 *  - 'bottom' / 'top'   debajo / encima del ancla; se invierte si no cabe.
 *  - '-start'           alineado al borde izquierdo del ancla.
 *  - '-end'             alineado al borde derecho del ancla.
 *  - Sin alineación     izquierda, o derecha si desborda el viewport.
 *  - Ejemplos: 'bottom-end' (debajo, a la derecha), 'top-end' (encima, a la derecha).
 *
 * Lados horizontales (left / right), pensados para submenús y popovers laterales:
 *  - 'right' / 'left'   a la derecha / izquierda del ancla; se invierte si no cabe.
 *  - '-start'           alineado con el borde superior del ancla.
 *  - '-end'             alineado con el borde inferior del ancla.
 *  - Ejemplos: 'right-start' (a la derecha, arriba), 'left-end' (a la izquierda, abajo).
 *
 * En todos los casos el panel se mantiene dentro del viewport.
 */
function applyPosition(anchor, el, placement, offset) {
  const [dir = 'bottom', align] = placement ? placement.split('-') : [];
  const horizontal = dir === 'left' || dir === 'right';
  if (!horizontal) el.style.minWidth = `${anchor.offsetWidth}px`;

  const rect = anchor.getBoundingClientRect();
  const pW = el.offsetWidth;
  const pH = el.offsetHeight;
  const vW = window.innerWidth;
  const vH = window.innerHeight;

  let left;
  let top;

  if (horizontal) {
    const fitsRight = vW - rect.right >= pW + offset;
    const fitsLeft = rect.left >= pW + offset;
    const useRight = dir === 'right' ? fitsRight || !fitsLeft : !(fitsLeft || !fitsRight);

    left = useRight ? rect.right + offset : rect.left - pW - offset;
    left = Math.min(Math.max(left, offset), Math.max(offset, vW - pW - offset));

    top = align === 'end' ? rect.bottom - pH : rect.top;
    top = Math.min(top, vH - pH - offset);
    top = Math.max(top, offset);
  } else {
    const fitsBelow = vH - rect.bottom >= pH + offset;
    const fitsAbove = rect.top >= pH + offset;
    const useAbove = dir === 'top' ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove;

    // Sin alineación explícita: izquierda, o derecha si desborda
    const alignEnd = align === 'end' || (!align && rect.left + pW > vW && rect.right > pW);

    left = alignEnd ? rect.right - pW : rect.left;
    left = Math.min(Math.max(left, offset), Math.max(offset, vW - pW - offset));
    top = useAbove ? rect.top - pH - offset : rect.bottom + offset;
  }

  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}
/**
 * FloatingPortal · panel renderizado en document.body y anclado a un elemento.
 *
 * - `anchor`: elemento DOM (no ref) respecto al que se posiciona.
 * - `onDismiss`: se llama al hacer clic fuera del panel y del ancla.
 *   Los clics dentro de portales hijos (submenús) cuentan como "dentro",
 *   porque React propaga los eventos por el árbol de React, no por el del DOM.
 * - `innerRef`: ref opcional al elemento del panel.
 * El resto de props (className, role, onKeyDown…) van al elemento del panel.
 */
export function FloatingPortal({
  anchor,
  placement = '',
  offset = 4,
  onDismiss,
  innerRef,
  style,
  children,
  ...props
}) {
  const ownRef = useRef(null);
  const ref = innerRef ?? ownRef;
  const insideRef = useRef(false);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  // Posición: se calcula antes de pintar y se recalcula con scroll, resize y cambios de tamaño.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!anchor || !el) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      applyPosition(anchor, el, placement, offset);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    const ro = new ResizeObserver(schedule);
    ro.observe(anchor);
    ro.observe(el);
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', schedule, { capture: true, passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, true);
    };
  }, [anchor, placement, offset, ref]);

  // Clic fuera: el panel marca "dentro" en la fase de captura (también para portales hijos)
  // y el listener del document decide si cerrar.
  useEffect(() => {
    const onPointerDown = (e) => {
      if (insideRef.current) {
        insideRef.current = false;
        return;
      }
      if (anchor?.contains(e.target)) return;
      dismissRef.current?.();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [anchor]);

  if (!anchor) return null;

  return createPortal(
    <div
      ref={ref}
      onPointerDownCapture={() => { insideRef.current = true; }}
      style={{ position: 'fixed', zIndex: 9999, margin: 0, ...style }}
      {...props}
    >
      {children}
    </div>,
    document.body,
  );
}
