import { PALETTES, useTheme } from '@/theme/theme.jsx';
import { cn } from '@/lib/utils.js';

export default function PaletteDots({ itemRole = 'radio', onSelect }) {
  const { palette, setPalette } = useTheme();

  return PALETTES.map((option) => {
    const isSelected = option.id === palette;
    return (
      <button
        key={option.id}
        type="button"
        role={itemRole}
        aria-checked={isSelected}
        aria-label={option.label}
        title={option.label}
        onClick={() => { setPalette(option.id); onSelect?.(); }}
        style={{ backgroundColor: option.color }}
        className={cn(
          'size-6 cursor-pointer rounded-full border-2 border-card transition hover:scale-110',
          isSelected && 'scale-110 ring-2 ring-primary',
        )}
      />
    );
  });
}