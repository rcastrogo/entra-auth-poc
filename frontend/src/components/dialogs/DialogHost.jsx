import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Check, CircleHelp, CircleX, Info, TriangleAlert } from 'lucide-react';
import { Button, Icon, Spinner } from '@/components/ui/ui';
import { cn } from '../../lib/utils';
import { dialogService, getSnapshot, literals, subscribe } from '../../services/dialog.service';

const BASE_Z_INDEX = 6000;

const SIZES = {
  sm: 'w-[400px] max-w-[85vw] max-h-[90vh]',
  md: 'w-[600px] max-w-[75vw] max-h-[90vh]',
  lg: 'w-[75vw] max-h-[75vh]',
  xl: 'w-[90vw] max-h-[90vh]',
  fullscreen: 'fixed inset-0 h-screen w-screen max-w-none rounded-none',
  none: 'max-w-[90vw] max-h-[90vh]',
  image: 'w-[80vw] !p-1',
};

const ICONS = {
  info: Info,
  check: Check,
  warning: TriangleAlert,
  'circle-x': CircleX,
  question: CircleHelp,
};

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const css = `
@keyframes sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); }}
@keyframes dlg-zoom { from { opacity: 0; transform: scale(.95); } }
@keyframes dlg-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.dlg-zoom { animation: dlg-zoom .18s ease-out; }
.dlg-progress { transform-origin: left; animation: dlg-progress 2.5s linear infinite; }
@media (prefers-reduced-motion: reduce) { .dlg-zoom { animation: none; } }
`;

function Dialog({ entry, isTop, zIndex }) {
  const { options, instance } = entry;
  const {
    title, subTitle, message, asHtml, icon, loading, size = 'md',
    showFooter, showConfirmButton, disableClose,
    literals: labels = literals.closeAccept,
    mode = '', // loading mode,
    confirmButtonVariant = 'primary'
  } = options;
  const wrapperRef = useRef(null);
  const boxRef = useRef(null);
  const IconCmp = ICONS[icon];
  const lastFocus = useRef(null);

  // Solo el diálogo superior y no ocupado admite interacción y foco
  const blocked = !isTop || entry.busy;
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (blocked && wrapper.contains(document.activeElement)) lastFocus.current = document.activeElement;
    wrapper.inert = blocked;
    if (!blocked && lastFocus.current) {
      lastFocus.current.focus();
      lastFocus.current = null;
    }
  }, [blocked]);

  useEffect(() => {
    const box = boxRef.current;
    entry.element = wrapperRef.current;
    if (!box.contains(document.activeElement)) {
      (box.querySelector('[data-autofocus], input, select, textarea') ?? box).focus();
    }
    if (!entry.opened) {
      entry.opened = true;
      queueMicrotask(() => options.onAfterOpen?.(instance));
    }
    return () => entry.previousFocus?.focus?.();
  }, []);

  const trapFocus = (e) => {
    if (e.key !== 'Tab') return;
    const items = boxRef.current.querySelectorAll(FOCUSABLE);
    if (!items.length) return e.preventDefault();
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (e.shiftKey && (current === first || current === boxRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && current === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const content = asHtml ? <div dangerouslySetInnerHTML={{ __html: message }} /> : message;

  return (
    <div ref={wrapperRef} className="fixed inset-0 overflow-y-auto" style={{ zIndex }} onKeyDown={trapFocus}>
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => e.target === e.currentTarget && !disableClose && instance.close()}
      >
        <div
          ref={boxRef}
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Diálogo'}
          tabIndex={-1}
          className={cn(
            'dlg-zoom relative flex flex-col overflow-hidden rounded-lg border bg-background/90 p-2 text-card-foreground shadow-xl outline-none',
            SIZES[size],
          )}
        >
          {title && (
            <div className="mb-1 shrink-0 border-b">
              <div className="flex items-center gap-4 py-1">
                <h2 className="flex-1 pl-12 text-center text-lg font-semibold">{title}</h2>
                <Button variant="ghost" size="icon" onClick={instance.cancel} aria-label="Cerrar">
                  <Icon name="x" />
                </Button>
              </div>
              {subTitle && <p className="border-t py-1 pl-2 text-left">{subTitle}</p>}
            </div>
          )}

          <div className="flex min-h-0 flex-1 gap-4 p-2">
            {IconCmp && (
              <div className="shrink-0 self-start rounded-md border p-2">
                <IconCmp className="size-8" aria-hidden="true" />
              </div>
            )}
            <div className={cn('min-h-0 flex-1 overflow-auto', IconCmp ? 'self-center text-left' : 'text-center')}>
              {loading ? (
                <div className="flex flex-col items-center gap-2 px-4 py-2 text-primary/50">
                  {mode === 'pulse' && <Spinner className="size-5" mode="pulse" />}
                  {content}
                  {mode === '' && (
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                      <div
                        className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-[sweep_1.4s_ease-in-out_infinite]"
                      />
                    </div>
                  )}
                </div>
              ) : content}
            </div>
          </div>

          {showFooter && (
            <div className="mt-1 shrink-0 border-t pt-2">
              <div className="flex justify-center gap-2">
                <Button variant={showConfirmButton ? 'outline' : 'primary'} onClick={instance.cancel}>
                  {labels[0]}
                </Button>
                {showConfirmButton && (
                  <Button data-autofocus variant={confirmButtonVariant} onClick={instance.confirm}>{labels[1]}</Button>
                )}
              </div>
              <p role="alert" className="p-2 text-center text-sm text-destructive">{entry.feedback}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Montar una sola vez, en la raíz de la aplicación. */
export function DialogHost() {
  const { stack, loading } = useSyncExternalStore(subscribe, getSnapshot);
  const count = stack.length;
  const backdropZ = BASE_Z_INDEX + (count - 1) * 2;
  const busy = Boolean(stack.at(-1)?.busy);
  const hasDialogs = stack.length > 0;

  useEffect(() => {
    const onKeyDown = (e) => {
      const current = getSnapshot().stack.at(-1);
      if (!current) return;
      // Mientras está ocupado, el teclado no debe llegar a la página
      if (e.key === 'Tab' && current.busy) e.preventDefault();
      if (e.key !== 'Escape') return;
      if (e.target.closest?.('[data-combo-open="true"]')){
        return;
      }
      e.stopPropagation();
      // e.repeat: dejar la tecla pulsada no cierra toda la pila
      if (!e.repeat && current.instance.canClose()) dialogService.close();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  useEffect(() => {
    if (!hasDialogs) return;
    const root = document.documentElement;
    const prev = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const scrollbar = window.innerWidth - root.clientWidth;

    root.style.overflow = 'hidden';
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`;

    return () => {
      root.style.overflow = prev.overflow;
      root.style.paddingRight = prev.paddingRight;
    };
  }, [hasDialogs]);

  return (
    <>
      <style>{css}</style>
      {count > 0 && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" style={{ zIndex: backdropZ }} />
      )}
      {busy && (
        <div className="pointer-events-none fixed inset-0 grid place-items-center text-white" style={{ zIndex: backdropZ + 1 }} role="status" aria-label="Procesando">
          <Spinner mode="pulse" />
        </div>
      )}
      {stack.map((entry, i) => (
        <Dialog key={entry.id} entry={entry} isTop={i === count - 1} zIndex={
          entry.busy && i === count - 1 ? backdropZ - 1 : BASE_Z_INDEX + i * 2 + 1
        } />
      ))}
    </>
  );
}
