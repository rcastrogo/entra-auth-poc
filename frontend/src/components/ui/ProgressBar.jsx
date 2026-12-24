import React from 'react';

const VARIANTS = {
  accent: 'bg-linear-to-r from-chart-1 to-chart-2',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
};

/**
* Props: value (0..max), max?, label?, formatValue?, variant?
*/
export default function ProgressBar({
  value = 0,
  max = 100,
  label = '',
  formatValue = (v) => `${v.toFixed(0)}%`,
  variant = 'accent',
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-muted-foreground">{label}</span>
          <span className="font-semibold tabular-nums text-card-foreground">{formatValue(value)}</span>
        </div>
      )}
      <div className="relative h-2 overflow-hidden rounded bg-muted">
        <div
          className={`h-full rounded transition-[width] duration-300 ${VARIANTS[variant] || VARIANTS.accent}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
