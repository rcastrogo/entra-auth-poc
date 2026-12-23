import React from 'react';

/**
* Props: value, onChange, options?: [{ value, label }]
*/
export default function ValueSelector({
  value,
  onChange,
  options = [
    { value: '1h', label: '1h' },
    { value: '24h', label: '24h' },
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: 'all', label: 'All' },
  ],
}) {
  return (
    <div className="inline-flex gap-0.5 rounded-lg border border-border p-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`cursor-pointer rounded-md px-3 py-[5px] text-xs font-medium transition-all ${
            value === o.value ? 'bg-primary-solid text-primary-foreground' : 'text-muted-foreground hover:text-card-foreground'
          }`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
