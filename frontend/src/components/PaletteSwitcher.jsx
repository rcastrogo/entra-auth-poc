import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { PALETTES, useTheme } from '../theme/theme.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import AuthToggle from './AuthToggle';
import { cn } from '../lib/utils';

export default function PaletteSwitcher() {
  const { palette, setPalette } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const activeOption = PALETTES.find((p) => p.id === palette) || PALETTES[0];
  const activeColor = activeOption.color;

  const handleSelectColor = (paletteId) => {
    setPalette(paletteId);
    setOpen(false);
  };

  // Gestión de clics fuera y tecla Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="flex items-center gap-2">
      <ThemeToggle />
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Color seleccionado: ${activeOption.label}. Abrir selector`}
          title={`Paleta: ${activeOption.label}`}
          className={cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border',
            'bg-card text-card-foreground transition-colors hover:bg-muted',
            'focus-visible:outline-2 focus-visible:outline-ring pr-2 pl-1.5'
          )}
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: activeColor }}
            className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/25"
          />

          <ChevronDown
            className={cn(
              'size-4 transition-transform duration-150',
              open ? 'rotate-180' : ''
            )}
          />
        </button>

        {open && (
          <div
            role="menu"
            aria-label="Seleccionar paleta de colores"
            className={cn(
              'absolute top-full right-0 z-50 mt-2',
              'flex items-center gap-2 rounded-full',
              'border border-border bg-card px-3 py-2.5 shadow-lg'
            )}
          >
            {PALETTES.map((option) => {
              const isSelected = option.id === palette;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => handleSelectColor(option.id)}
                  style={{ backgroundColor: option.color }}
                  className={cn(
                    'h-6 w-6 cursor-pointer rounded-full border-2 transition duration-150',
                    'hover:scale-110 border-card',
                    isSelected && 'scale-110 ring-2 ring-primary'
                  )}
                />
              );
            })}
          </div>
        )}
      </div>
      <AuthToggle />
    </div>
  );
}
