import { Select, Switch } from '@/components/ui/ui';
import { UI_SETTINGS_META } from '@/settings/uiSettings';
import { useUiSetting } from '@/settings/uiSettingsStore';
import { cn } from '@/lib/utils';

const colorInputClass = 'h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5';


// Control genérico para una preferencia, a partir de UI_SETTINGS_META.
export function UiSettingControl({ path, label, className }) {
  const meta = UI_SETTINGS_META[path];
  const [value, setValue] = useUiSetting(path);
  if (!meta) throw new Error(`[uiSettings] Sin metadatos para "${path}"`);

  const id = `ui-setting-${path.replace(/\./g, '-')}`;
  const text = label ?? meta.label;

  switch (meta.type) {
    case 'switch':
      return (
        <div className={cn('flex min-w-0 items-center justify-between gap-4', className)}>
          <span className="min-w-0 truncate">{text}</span>
          <Switch label={text} checked={value} onChange={setValue} />
        </div>
      );

    case 'range':
      return (
        <div className={cn('min-w-0', className)}>
          <div className="mb-2 flex min-w-0 items-center justify-between gap-4">
            <label htmlFor={id} className="min-w-0 truncate">{text}</label>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {meta.format ? meta.format(value) : value}
            </span>
          </div>
          <input
            id={id}
            type="range"
            min={meta.min}
            max={meta.max}
            step={meta.step}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-primary"
          />
        </div>
      );

    case 'select':
      return (
        <div className={cn('flex min-w-0 flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-4', className)}>
          <label htmlFor={id} className="min-w-0 truncate">{text}</label>
          <Select id={id} value={value} onChange={(e) => setValue(e.target.value)} className="w-auto max-w-full">
            {meta.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
      );

    case 'color':
      return (
        <div className={cn('flex min-w-0 items-center justify-between gap-4', className)}>
          <label htmlFor={id} className="min-w-0 truncate">{text}</label>
          <input
            id={id}
            type="color"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={cn('shrink-0', colorInputClass)}
          />
        </div>
      );

    case 'colors':
      return (
        <div className={cn('flex min-w-0 flex-wrap items-center justify-between gap-2', className)}>
          <span id={id} className="min-w-0">{text}</span>
          <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
            {value.map((color, i) => (
              <input
                key={i}
                type="color"
                aria-label={`${text} ${i + 1}`}
                value={color}
                onChange={(e) => setValue(value.map((c, j) => (j === i ? e.target.value : c)))}
                className={cn('shrink-0', colorInputClass)}
              />
            ))}
          </div>
        </div>
      );

    default:
      throw new Error(`[uiSettings] Tipo de control desconocido: "${meta.type}"`);
  }
}
