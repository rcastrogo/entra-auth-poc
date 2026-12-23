import React, { useState } from 'react';
import * as t from './tokens';

/**
* Responsive SVG donut with center label + legend.
* Props:
*  - data: [{ label, value, color }]
*  - total: number (optional; defaults to sum)
*  - centerLabel?: string
*  - formatValue?: (v) => string
*/
export default function DonutChart({ data, total, centerLabel = 'Total', formatValue = (v) => v }) {
  const [hover, setHover] = useState(null);

  if (!data || data.length === 0) {
    return <div className={t.empty}>Sin datos</div>;
  }

  const sum = (total ?? data.reduce((acc, d) => acc + d.value, 0)) || 1;
  const size = 160;
  const radius = 60;
  const stroke = 22;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const slices = data.map((d) => {
    const fraction = d.value / sum;
    const dash = fraction * circumference;
    const slice = {
      ...d,
      dash,
      gap: circumference - dash,
      offset,
      fraction,
    };
    offset += dash;
    return slice;
  });

  return (
    <div className={t.donutContainer}>
      <svg viewBox={`0 0 ${size} ${size}`} className={t.donutSvg} role="img">
        <circle cx={cx} cy={cy} r={radius} fill="none" className="stroke-muted" strokeWidth={stroke} />
        {slices.map((s, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth={hover === i ? stroke + 4 : stroke}
            strokeDasharray={`${s.dash} ${s.gap}`}
            strokeDashoffset={-s.offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
        <text x={cx} y={cy - 4} textAnchor="middle" className={t.donutValue}>
          {hover !== null ? formatValue(slices[hover].value) : formatValue(sum)}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className={t.donutLabel}>
          {hover !== null ? slices[hover].label : centerLabel}
        </text>
      </svg>

      <div className="mt-3 flex flex-col flex-wrap gap-2">
        {slices.map((s, i) => (
          <div
            key={i}
            className={`${t.legendItem} cursor-pointer`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className={t.swatch} style={{ background: s.color }} />
            <span className="flex-1">{s.label}</span>
            <span className="ml-2 font-semibold text-card-foreground">
              {(s.fraction * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
