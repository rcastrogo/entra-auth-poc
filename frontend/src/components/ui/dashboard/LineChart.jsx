import React, { useState } from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Multi-series responsive SVG line chart.
* Props:
*  - data: [{ label, values: { [seriesKey]: number } }]
*  - series: [{ key, color, label }]
*  - formatValue?: (v) => string
*  - height?: number
*/
export default function LineChart({ data, series, formatValue = (v) => v, height = 220 }) {
  const [ref, width] = useWidth(500);
  const [hover, setHover] = useState(null);

  if (!data || data.length === 0 || !series || series.length === 0) {
    return <div className={t.empty}>Sin datos</div>;
  }

  const padding = { top: 12, right: 20, bottom: 34, left: 48 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const allValues = data.flatMap((d) => series.map((s) => d.values[s.key] || 0));
  const maxValue = Math.max(...allValues, 1);
  const niceMax = niceCeil(maxValue);

  const xStep = data.length > 1 ? innerW / (data.length - 1) : 0;
  const scaleX = (i) => padding.left + i * xStep;
  const scaleY = (v) => padding.top + innerH - (v / niceMax) * innerH;

  const yTicks = 4;
  const tickValues = Array.from({ length: yTicks + 1 }, (_, i) => (niceMax / yTicks) * i);

  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(innerW / 48))));

  return (
    <div ref={ref} className={t.chartWrapper}>
      <svg viewBox={`0 0 ${width} ${height}`} height={height} role="img" className={t.chartSvg}>
        {/* Grid */}
        {tickValues.map((tv, i) => {
          const y = scaleY(tv);
          return (
            <g key={i}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                className={t.gridLine}
              />
              <text x={padding.left - 8} y={y + 3} textAnchor="end" className={t.axisLabel}>
                {formatValue(tv)}
              </text>
            </g>
          );
        })}

        {/* X labels */}
        {data.map((d, i) => {
          if (i % labelEvery !== 0 && i !== data.length - 1) return null;
          return (
            <text
              key={i}
              x={scaleX(i)}
              y={height - 12}
              textAnchor="middle"
              className={t.axisLabel}
            >
              {d.label}
            </text>
          );
        })}

        {/* Lines */}
        {series.map((s) => {
          const points = data.map((d, i) => `${scaleX(i)},${scaleY(d.values[s.key] || 0)}`);
          const path = `M ${points.join(' L ')}`;
          return (
            <g key={s.key}>
              <path d={path} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {data.map((d, i) => (
                <circle
                  key={i}
                  cx={scaleX(i)}
                  cy={scaleY(d.values[s.key] || 0)}
                  r={3}
                  fill={s.color}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() =>
                    setHover({ x: scaleX(i), y: scaleY(d.values[s.key] || 0), label: d.label, series: s, value: d.values[s.key] || 0 })
                  }
                  onMouseLeave={() => setHover(null)}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {hover && (
        <div
          className={t.tooltip}
          style={{
            left: hover.x,
            top: hover.y,
          }}
        >
          {hover.label} · {hover.series.label}:{' '}
          <span className={t.tooltipValue}>{formatValue(hover.value)}</span>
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

function niceCeil(v) {
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}
