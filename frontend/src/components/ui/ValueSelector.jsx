import { useId } from 'react';

const DEFAULT_OPTIONS = [
  { value: '1h', label: '1h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: 'all', label: 'All' },
];

/**
 * Props:
 *  - name?: nombre del campo (lo usan getValues() de los diálogos y FormData)
 *  - value?: modo controlado, junto con onChange
 *  - defaultValue?: modo no controlado (por defecto, la primera opción)
 *  - onChange?: (value) => void
 *  - options?: [{ value, label }]
 *  - aria-label?: descripción del grupo
 */
export default function ValueSelector({
  name,
  value,
  defaultValue,
  onChange,
  options = DEFAULT_OPTIONS,
  'aria-label': ariaLabel,
}) {
  const fallbackName = useId(); // los radios necesitan un nombre común
  const isControlled = value !== undefined;
  const initialValue = defaultValue ?? options[0]?.value;

  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex gap-0.5 rounded-lg border border-border p-0.75">
      {options.map((o) => (
        <label key={o.value} className="relative cursor-pointer">
          <input
            type="radio"
            className="peer sr-only"
            name={name ?? fallbackName}
            value={o.value}
            {...(isControlled ? { checked: value === o.value } : { defaultChecked: initialValue === o.value })}
            onChange={() => onChange?.(o.value)}
          />
          <span className="block rounded-md px-3 py-1.25 text-xs font-medium text-muted-foreground transition-all hover:text-card-foreground peer-checked:bg-primary-solid peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-ring">
            {o.label}
          </span>
        </label>
      ))}
    </div>
  );
}