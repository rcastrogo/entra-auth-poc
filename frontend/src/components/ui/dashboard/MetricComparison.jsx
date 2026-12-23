import React from 'react';

/**
* Dual-bar current vs previous.
* Props: current, previous, formatValue?, currentLabel?, previousLabel?
*/
export default function MetricComparison({
  current = 0,
  previous = 0,
  formatValue = (v) => v.toFixed(2),
  currentLabel = 'Current',
  previousLabel = 'Previous',
}) {
  const max = Math.max(current, previous, 1);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 text-xs">
        <span className="min-w-13 text-[10px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">{currentLabel}</span>
        <div className="h-2 flex-1 overflow-hidden rounded bg-muted">
          <div
            className="h-full rounded"
            style={{ width: `${(current / max) * 100}%`, background: 'linear-gradient(90deg,var(--chart-1),var(--chart-2))' }}
          />
        </div>
        <span className="min-w-14 text-right font-semibold tabular-nums text-card-foreground">{formatValue(current)}</span>
      </div>
      <div className="flex items-center gap-2.5 text-xs">
        <span className="min-w-13 text-[10px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">{previousLabel}</span>
        <div className="h-2 flex-1 overflow-hidden rounded bg-muted">
          <div
            className="h-full rounded"
            style={{ width: `${(previous / max) * 100}%`, background: 'var(--muted-foreground)' }}
          />
        </div>
        <span className="min-w-14 text-right font-semibold tabular-nums text-card-foreground">{formatValue(previous)}</span>
      </div>
    </div>
  );
}
