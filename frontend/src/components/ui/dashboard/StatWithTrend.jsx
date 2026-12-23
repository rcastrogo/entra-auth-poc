import React from 'react';
import * as t from './tokens';
import Sparkline from './Sparkline';

/**
* KPI + sparkline trend, compact for panels.
* Props: label, value, data: number[], color?, delta?
*/
export default function StatWithTrend({ label, value, data = [], color = 'var(--chart-1)', delta }) {
  const deltaColor = delta >= 0 ? 'text-success-text' : 'text-danger-text';
  return (
    <div className={`${t.card} flex flex-col gap-2`}>
      <div className="flex items-start justify-between gap-2">
        <span className={t.kpiLabel}>{label}</span>
        {delta != null && (
          <span className={`text-[11px] font-semibold ${deltaColor}`}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <span className="text-xl font-bold leading-[1.1] tabular-nums">{value}</span>
      <Sparkline data={data} color={color} height={28} />
    </div>
  );
}
