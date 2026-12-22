import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  Plus,
  Trash2,
  Pencil,
  Search,
  Play,
  Eye,
  X,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  LoaderCircle,
  Check,
  Key,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ==============================================================
// Iconos
// ==============================================================

const ICONS = {
  refresh: RefreshCw,
  plus: Plus,
  trash: Trash2,
  edit: Pencil,
  search: Search,
  play: Play,
  eye: Eye,
  x: X,
  link: ExternalLink,
  clear: Trash2,
  expand: ChevronDown,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'more-horizontal': MoreHorizontal,
  check: Check,
  key: Key,
  none: 'none'
};

export function Icon({ name, className }) {
  const LucideIcon = ICONS[name];
  if (!LucideIcon) return null;
  if (LucideIcon === 'none') return <div className={cn('size-4', className)} />;
  return <LucideIcon className={cn('size-4 shrink-0', className)} aria-hidden="true" />;
}

export function Spinner({mode = '', className }) {
  if(mode === 'pulse') {
    return (
      <span className="relative grid size-6 shrink-0 place-items-center my-2">
        <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping [animation-duration:2.5s]" />
        <span className="relative grid size-6 place-items-center rounded-full bg-primary/80 text-background">
          <LoaderCircle className="size-4 motion-safe:animate-spin" fill="none" aria-hidden="true" />
        </span>
      </span>      
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={cn('size-4 animate-spin', className)} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Botón ---------- */
const variants = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-dark',
  outline: 'border bg-background/90 text-card-foreground hover:bg-muted',
  ghost: 'hover:bg-muted',
  destructive: 'bg-destructive text-white hover:opacity-90',
};
const sizes = { sm: 'h-8 px-3 text-sm', md: 'h-9 px-4 text-sm', icon: 'size-8' };

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:pointer-events-none disabled:opacity-50',
        sizes[size], variants[variant], className,
      )}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

/* ---------- Contenedores ---------- */
export function Card({ className, ...props }) {
  return <section className={cn('rounded-2xl border bg-card p-6 text-card-foreground shadow-sm max-sm:p-4', className)} {...props} />;
}

export function SectionHeader({ title, description, actions }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const badgeVariants = {
  default: 'bg-muted text-muted-foreground',
  success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  primary: 'bg-primary/15 text-primary',
};
export function Badge({ variant = 'default', className, ...props }) {
  return <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', badgeVariants[variant], className)} {...props} />;
}

export function EmptyState({ children }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>;
}

export function LoadingState({ label = 'Cargando...', className = '' }) {
  return (
    <div  className={
      cn(
        "flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground", 
        className
      )}>
      <Spinner mode="pulse" />
      <span>{label}</span>    
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <span>{error.message || String(error)}</span>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}

/* ---------- Formularios ---------- */
export const inputClass = `
  w-full rounded-md border bg-background px-3 py-2 text-sm text-card-foreground outline-none 
  transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 
  focus-visible:ring-ring disabled:opacity-60 resize-none
`;

export const Input = ({ className, ...props }) => <input className={cn(inputClass, className)} autoComplete="off" {...props} />;
export const Textarea = ({ className, ...props }) => <textarea className={cn(inputClass, className)} {...props} />;
export const Select = ({ className, ...props }) => <select className={cn(inputClass, 'pr-8', className)} {...props} />;

export function Field({ label, hint, htmlFor, inline = false, className = 'w-full', children }) {
  if (inline) {
    return (
      <div className="space-y-1.5">
        <label htmlFor={htmlFor} className={cn("flex items-center gap-2 text-sm font-medium", className)}>
          {children}
          <div className="flex-1">{label}</div>
        </label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Checkbox({ switch: asSwitch = false, className, ...props }) {
  if (!asSwitch) {
    return <input type="checkbox" className={cn('size-4 rounded border accent-primary', className)} {...props} />;
  }

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <input
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-block h-5 w-9 rounded-full border bg-muted transition-colors',
          'peer-checked:border-transparent peer-checked:bg-primary',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
          'peer-disabled:opacity-50',
          // pulgar
          'after:absolute after:left-0.5 after:top-1/2 after:size-4 after:-translate-y-1/2 after:rounded-full',
          'after:bg-muted-foreground after:shadow after:transition-transform',
          'peer-checked:after:translate-x-4 peer-checked:after:bg-primary-foreground',
        )}
      />
    </span>
  );
}

export function Switch({ checked, onChange, label, ...props }) {
  return (
    <Checkbox
      switch
      checked={checked}
      onChange={(e) => onChange?.(e.target.checked)}
      aria-label={label}
      {...props}
    />
  );
}

/* ---------- Tablas ---------- */
export const th = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground';
export const td = 'px-3 py-2.5 align-middle';
export const td_center = 'px-3 py-2.5 align-middle text-center';

/* ---------- Modal / Drawer ---------- */
function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

const modalSizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title}
        className={cn('relative flex max-h-[90vh] w-full flex-col rounded-2xl border bg-background/90 text-card-foreground shadow-xl', modalSizes[size])}>
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar"><Icon name="x" /></Button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Eliminar', busy, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm"
      footer={<>
        <Button variant="outline" onClick={onCancel} disabled={busy}>Cancelar</Button>
        <Button variant="destructive" onClick={onConfirm} loading={busy}>{confirmLabel}</Button>
      </>}>
      <p className="text-sm text-muted-foreground">{message}</p>
    </Modal>
  );
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((message, type) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
  }), [push]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-60 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" role="status">
        {toasts.map((t) => (
          <div key={t.id} className={cn(
            'pointer-events-auto rounded-lg border bg-background px-4 py-3 text-sm text-card-foreground shadow-lg',
            t.type === 'error' ? 'border-destructive/50' : 'border-emerald-500/50',
          )}>
            <span className={cn('mr-2 inline-block size-2 rounded-full', t.type === 'error' ? 'bg-destructive' : 'bg-emerald-500')} />
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ---------- Utilidades ---------- */
export const fmtDate = (v) => (v ? new Date(v).toLocaleString('es-ES') : '—');