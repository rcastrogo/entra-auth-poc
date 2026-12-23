import React from 'react';
import * as t from './tokens';

/**
* Reusable KPI card.
* Props:
*  - label: string
*  - value: string | number
*  - unit?: string
*  - delta?: number (percentage; positive = up)
*  - deltaLabel?: string
*/
export default function KpiCard({ label, value, unit, delta, deltaLabel = 'vs prev.' }) {
  const hasDelta = typeof delta === 'number' && isFinite(delta);
  const deltaClass = !hasDelta
    ? 'text-muted-foreground'
    : delta > 0
      ? 'text-success-text'
      : delta < 0
        ? 'text-danger-text'
        : 'text-muted-foreground';

  return (
    <div className={t.kpi}>
      <span className={t.kpiLabel}>{label}</span>
      <span className="text-[22px] font-bold leading-[1.1] tabular-nums">
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-muted-foreground">{unit}</span>}
      </span>
      {hasDelta && (
        <span className={`flex items-center gap-1 text-xs font-semibold ${deltaClass}`}>
          {delta > 0 ? '▲' : delta < 0 ? '▼' : '●'} {Math.abs(delta).toFixed(1)}%
          <span className="font-normal text-muted-foreground">{deltaLabel}</span>
        </span>
      )}
    </div>
  );
}
