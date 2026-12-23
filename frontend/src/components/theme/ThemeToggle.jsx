import { useTheme } from '@/theme/theme';
import { cn } from '@/lib/utils.js';
import { Sun, Moon, Zap, ZapOff } from 'lucide-react';

export default function ThemeToggle({ className }) {
  const { isDark, toggleMode } = useTheme();
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <button
      type="button"
      onClick={toggleMode}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
      className={cn(
        'relative grid size-9 place-items-center rounded-full border bg-card text-card-foreground ',
        'transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      <Sun className={cn(
        'absolute size-4 transition-all duration-300',
        !isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
      )} />
      <Moon className={cn(
        'absolute size-4 transition-all duration-300',
        isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
      )} />

    </button>
  );
}

export function FxToggle({ className }) {

  const { showBackground, setShowBackground, setShowHeaderBackground } = useTheme();
  const label = showBackground ? 'Desactivar efectos (FX)' : 'Activar efectos (FX)';

  return (
    <button
      type="button"
      onClick={() => {
        setShowBackground(!showBackground)
        setShowHeaderBackground(!showBackground)
      }}
      title={label}
      aria-label={label}
      aria-pressed={showBackground}
      className={cn(
        'relative grid place-items-center rounded-full border bg-card text-card-foreground',
        'transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
        showBackground && 'border-primary/40 text-primary bg-primary/10',
        className,
      )}
    >
      <Zap
        className={cn(
          'absolute size-4 transition-all duration-300',
          showBackground ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
      <ZapOff
        className={cn(
          'absolute size-4 transition-all duration-300',
          !showBackground ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
    </button>
  );
}