import React from 'react';
import * as t from './tokens';
import { useWidth } from './useWidth';

/**
* Reusable SVG line chart styled with Tailwind.
* Points follow the input order; data is not sorted or aggregated.
* Falsy entries are ignored. Numeric values are converted with Number();
* negative and non-finite values are displayed as zero.
* Empty or non-array data displays "Sin datos". Wide charts scroll horizontally.
*
* @param {Object} props
* @param {Array<Object | null | undefined>} [props.data=[]] - Point objects with an optional
*   label and a numeric or numeric-string field selected by valueKey. Labels longer
*   than 10 characters are shortened on the axis; SVG titles retain the full label.
* @param {string} [props.valueKey='value'] - Field containing each point's numeric value.
* @param {string} [props.color='var(--status-success)'] - Valid CSS color for the line, points and area.
* @param {(item: Object, originalIndex: number) => void} [props.onSelect] - Called on point
*   click, Enter or Space with the original object and its index in data. When provided,
*   points become keyboard-focusable buttons.
* @returns {React.ReactElement} The line chart or its empty state.
*/
export default function CLineChart({ data = [], valueKey = 'value', color = 'var(--status-success)', onSelect }) {
  const [ref, available] = useWidth(600);
  const entries = (Array.isArray(data) ? data : []).map((item, originalIndex) => ({ item, originalIndex })).filter((entry) => entry.item);
  const items = entries.map((entry) => entry.item);
  if (!items.length) return <div className={t.empty}>Sin datos</div>;
  const values = items.map((item) => {
    const value = Number(item[valueKey]);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  });
  const width = Math.max(available, items.length * 48 + 70);
  const height = 220;
  const pad = 35;
  const max = Math.max(1, ...values);
  const points = items.map((item, index) => ({
    item,
    value: values[index],
    x: items.length === 1 ? width / 2 : pad + index / (items.length - 1) * (width - pad * 2),
    y: height - pad - values[index] / max * (height - pad * 2),
  }));
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const area = `${path} L ${points[points.length - 1].x} ${height - pad} L ${points[0].x} ${height - pad} Z`;

  return (
    <div ref={ref} className={t.scrollArea}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block overflow-visible" role={onSelect ? 'group' : 'img'} aria-label="Grafico de lineas">
          {[0, 1, 2, 3, 4].map((index) => {
            const position = pad + index * ((height - pad * 2) / 4);
            return <line key={index} x1={pad} x2={width - pad} y1={position} y2={position} className={t.gridLine} />;
          })}
          <path d={area} fill={color} opacity=".10" />
          <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((point, index) => {
            const label = String(point.item.label ?? '');
            return (
              <g key={`${label}-${index}`}>
                <circle
                  cx={point.x} cy={point.y} r="4" fill={color}
                  role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined}
                  aria-label={`${label}: ${point.value}`}
                  onClick={onSelect ? () => onSelect(point.item, entries[index].originalIndex) : undefined}
                  onKeyDown={onSelect ? (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(point.item, entries[index].originalIndex);
                    }
                  } : undefined}
                >
                  <title>{`${label}: ${point.value}`}</title>
                </circle>
                <text x={point.x} y={height - 12} textAnchor="middle" className={t.axisLabel}>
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