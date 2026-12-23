import React, { useState } from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Stacked bars: category × time.
* Props:
*  - data: [{ label, values: { [key]: number } }]
*  - series: [{ key, color, label }]
*/
export default function StackedBarChart({ data = [], series = [] }) {
  const [ref, width] = useWidth(500);
  const [tooltip, setTooltip] = useState(null);
  if (!data.length || !series.length) return <div className={t.empty}>Sin datos</div>;

  const height = 220;
  const padding = { top: 12, right: 20, bottom: 34, left: 44 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const totals = data.map((d) => series.reduce((a, s) => a + (d.values[s.key] || 0), 0));
  const maxTotal = Math.max(...totals, 1);
  const barSlot = innerW / data.length;
  const barW = Math.max(6, barSlot * 0.65);

  return (
    <div ref={ref} className={t.chartWrapper}>
      <svg viewBox={`0 0 ${width} ${height}`} height={height} role="img" className={t.chartSvg}>
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
          const y = padding.top + innerH - f * innerH;
          return (
            <g key={i}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className={t.gridLine} />
              <text x={padding.left - 8} y={y + 3} textAnchor="end" className={t.axisLabel}>
                {Math.round(f * maxTotal)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          let yCursor = padding.top + innerH;
          const x = padding.left + i * barSlot + (barSlot - barW) / 2;
          return (
            <g key={i}>
              {series.map((s) => {
                const v = d.values[s.key] || 0;
                const h = (v / maxTotal) * innerH;
                yCursor -= h;
                const y = yCursor;
                return (
                  <rect
                    key={s.key}
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(h, 0)}
                    fill={s.color}
                    className={t.bar}
                    onMouseEnter={() =>
                      setTooltip({ x: x + barW / 2, y, label: d.label, series: s.label, value: v })
                    }
                    onMouseLeave={() => setTooltip(null)}
                  />
                );
              })}
              <text
                x={padding.left + i * barSlot + barSlot / 2}
                y={height - 12}
                textAnchor="middle"
                className={t.axisLabel}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {tooltip && (
        <div
          className={t.tooltip}
          style={{
            left: tooltip.x,
            top: tooltip.y,
          }}
        >
          {tooltip.label} · {tooltip.series}:{' '}
          <span className={t.tooltipValue}>{tooltip.value}</span>
        </div>
      )}

      <div className={t.legend}>
        {series.map((s) => (
          <div key={s.key} className={t.legendItem}>
            <span className={t.swatch} style={{ background: s.color }} />
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
}
