import React from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Reusable SVG bar chart styled with Tailwind.
* Bars follow the input order; data is not sorted or aggregated.
* Falsy entries are ignored. Numeric values are converted with Number();
* negative and non-finite values are displayed as zero.
* Empty or non-array data displays "Sin datos". Wide charts scroll horizontally.
* The vertical scale uses the largest value or 1, whichever is greater.
*
* @param {Object} props
* @param {Array<Object | null | undefined>} [props.data=[]] - Bar objects with an optional
*   label, optional CSS color and a numeric or numeric-string field selected by valueKey.
*   Labels longer than 10 characters are shortened on the axis; SVG titles retain
*   the full label. A truthy item.color overrides the chart's default color.
* @param {string} [props.valueKey='value'] - Field containing each bar's numeric value.
* @param {string} [props.color='var(--chart-1)'] - Valid CSS color used when a bar has no color.
* @param {(item: Object, originalIndex: number) => void} [props.onSelect] - Called on bar
*   click, Enter or Space with the original object and its index in data. When provided,
*   bars become keyboard-focusable buttons.
* @returns {React.ReactElement} The bar chart or its empty state.
*/
export default function CBarChart({ data = [], valueKey = 'value', color = 'var(--chart-1)', onSelect }) {
  const [ref, available] = useWidth(600);
  const items = (Array.isArray(data) ? data : []).map((item, originalIndex) => {
    if (!item) return null;
    const value = Number(item[valueKey]);
    return { ...item, originalItem: item, originalIndex, value: Number.isFinite(value) ? Math.max(0, value) : 0 };
  }).filter(Boolean);
  if (!items.length) return <div className={t.empty}>Sin datos</div>;

  const width = Math.max(available, items.length * 48 + 70);
  const height = 220;
  const max = Math.max(1, ...items.map((item) => item.value));
  const chartHeight = 170;
  const slotWidth = (width - 60) / items.length;
  const barWidth = slotWidth * 0.75;

  return (
    <div ref={ref} className={t.scrollArea}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block overflow-visible" role={onSelect ? 'group' : 'img'} aria-label="Grafico de barras">
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const position = 15 + chartHeight * fraction;
            return (
              <g key={fraction}>
                <line x1="45" x2={width - 15} y1={position} y2={position} className={t.gridLine} />
                <text x="37" y={position + 4} textAnchor="end" className={t.axisLabel}>
                  {(max * (1 - fraction)).toLocaleString('es-ES', { maximumSignificantDigits: 3 })}
                </text>
              </g>
            );
          })}
          {items.map((item, index) => {
            const barHeight = item.value / max * chartHeight;
            const position = 45 + index * slotWidth + (slotWidth - barWidth) / 2;
            const label = String(item.label ?? '');
            return (
              <g key={`${label}-${index}`}>
                <rect
                  x={position} y={185 - barHeight} width={barWidth} height={barHeight} rx="4"
                  fill={item.color || color} className={t.bar}
                  role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined}
                  aria-label={`${label}: ${item.value}`}
                  onClick={onSelect ? () => onSelect(item.originalItem, item.originalIndex) : undefined}
                  onKeyDown={onSelect ? (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(item.originalItem, item.originalIndex);
                    }
                  } : undefined}
                >
                  <title>{`${label}: ${item.value}`}</title>
                </rect>
                <text x={position + barWidth / 2} y="208" textAnchor="middle" className={t.axisLabel}>
                  <title>{label}</title>
                  {label.length > 10 ? `${label.slice(0, 9)}...` : label}
                </text>
              </g>
            );
          })}
        </svg>
    </div>
  );
}