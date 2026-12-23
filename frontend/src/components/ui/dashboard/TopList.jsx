import React from 'react';
import * as t from './tokens';

/**
* Ranked list with inline bars.
* Props: items: [{ label, value, color? }], formatValue?
*/
export default function TopList({ items = [], formatValue = (v) => v }) {
  if (!items.length) return <div className={t.empty}>Sin datos</div>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((it, i) => {
        const color = it.color || 'var(--chart-1)';
        return (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex justify-between gap-2 text-[13px]">
              <span className="truncate text-muted-foreground" title={it.label}>{it.label}</span>
              <span className="shrink-0 font-semibold tabular-nums text-card-foreground">{formatValue(it.value)}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-sm bg-muted">
              <div
                className="h-full rounded-sm transition-[width] duration-300"
                style={{ width: `${(it.value / max) * 100}%`, background: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
