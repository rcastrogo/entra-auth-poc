import React, { useState } from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Simple responsive SVG bar chart.
* Props:
*  - data: [{ label, value, color? }]
*  - formatValue?: (v) => string
*  - color?: string
*  - height?: number
*/
export default function BarChart({ data, formatValue = (v) => v, color = 'var(--chart-1)', height = 220 }) {
  const [ref, width] = useWidth(500);
  const [tooltip, setTooltip] = useState(null);

  if (!data || data.length === 0) {
    return <div className={t.empty}>Sin datos</div>;
  }

  const padding = { top: 12, right: 20, bottom: 34, left: 44 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const niceMax = niceCeil(maxValue);
  const barSlot = innerW / data.length;
  const barWidth = Math.max(4, barSlot * 0.6);

  const yTicks = 4;
  const tickValues = Array.from({ length: yTicks + 1 }, (_, i) => (niceMax / yTicks) * i);

  return (
    <div ref={ref} className={t.chartWrapper}>
      <svg viewBox={`0 0 ${width} ${height}`} height={height} role="img" className={t.chartSvg}>
        {/* Grid + Y labels */}
        {tickValues.map((tv, i) => {
          const y = padding.top + innerH - (tv / niceMax) * innerH;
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

        {/* Bars */}
        {data.map((d, i) => {
          const barH = (d.value / niceMax) * innerH;
          const x = padding.left + i * barSlot + (barSlot - barWidth) / 2;
          const y = padding.top + innerH - barH;
          const fill = d.color || color;
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barH, 1)}
                rx={3}
                fill={fill}
                className={t.bar}
                onMouseEnter={(e) =>
                  setTooltip({
                    x: x + barWidth / 2,
                    y,
                    label: d.label,
                    value: formatValue(d.value),
                  })
                }
                onMouseLeave={() => setTooltip(null)}
              />
              <text
                x={padding.left + i * barSlot + barSlot / 2}
                y={height - 12}
                textAnchor="middle"
                className={t.axisLabel}
              >
                {truncate(d.label, 10)}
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
          {tooltip.label}: <span className={t.tooltipValue}>{tooltip.value}</span>
        </div>
      )}
    </div>
  );
}

function niceCeil(v) {
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}

function truncate(str, n) {
  return str.length > n ? str.slice(0, n - 1) + '…' : str;
}
