import React from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Value distribution histogram.
* Props: values: number[], bins?, color?, formatValue?
*/
export default function Histogram({ values = [], bins = 12, color = 'var(--chart-2)', formatValue = (v) => v }) {
  const [ref, width] = useWidth(500);
  if (!values.length) return <div className={t.empty}>Sin datos</div>;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const bucketSize = range / bins;

  const counts = Array(bins).fill(0);
  values.forEach((v) => {
    let idx = Math.floor((v - min) / bucketSize);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  });

  const height = 180;
  const padding = { top: 12, right: 20, bottom: 30, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const maxCount = Math.max(...counts, 1);
  const barW = innerW / bins;

  return (
    <div ref={ref} className={t.chartWrapper}>
      <svg viewBox={`0 0 ${width} ${height}`} height={height} role="img" className={t.chartSvg}>
        <line x1={padding.left} x2={width - padding.right} y1={height - padding.bottom} y2={height - padding.bottom} className="stroke-border" />
        {counts.map((c, i) => {
          const h = (c / maxCount) * innerH;
          const x = padding.left + i * barW;
          const y = padding.top + innerH - h;
          return (
            <g key={i}>
              <rect
                x={x + 1}
                y={y}
                width={barW - 2}
                height={Math.max(h, 1)}
                rx={2}
                fill={color}
                opacity={0.85}
              >
                <title>{formatValue(min + i * bucketSize)} – {formatValue(min + (i + 1) * bucketSize)}: {c}</title>
              </rect>
              {i % Math.ceil(bins / Math.max(1, Math.floor(innerW / 56))) === 0 && (
                <text x={x + barW / 2} y={height - 10} textAnchor="middle" className={t.axisLabel}>
                  {formatValue(min + i * bucketSize)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
