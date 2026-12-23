import React from 'react';
import * as t from './tokens';

const colors = ['var(--chart-1)', 'var(--status-success)', 'var(--chart-2)', 'var(--status-warning)', 'var(--status-danger)', '#22d3ee', '#fb923c'];

/**
* Reusable SVG donut chart with a legend, styled with Tailwind.
* Falsy entries are ignored. Values are converted with Number(); negative and
* non-finite values are displayed as zero. Empty or non-array data displays "Sin datos".
* The center shows the sum in compact es-ES notation with at most one decimal place.
* Legend percentages use one decimal place; a zero total displays 0.0% for every item.
* Segments retain the input order and expose their label and value through SVG titles.
*
* @param {Object} props
* @param {Array<{label: string, value: number | string, color?: string} | null | undefined>}
*   [props.data=[]] - Segment objects. Optional color accepts any valid CSS color;
*   omitted or empty colors use the shared seven-color palette cyclically.
* @param {string} [props.centerLabel='Invocaciones'] - Label below the total, also used
*   in the chart's accessible name.
* @param {(item: Object, originalIndex: number) => void} [props.onSelect] - Called when
*   a legend button is activated by click, Enter or Space, with the original object
*   and its index in data. Without this callback, legend entries are non-interactive.
* @returns {React.ReactElement} The donut chart with its legend or its empty state.
*/
export default function CDonutChart({ data = [], centerLabel = 'Invocaciones', onSelect }) {
  const items = (Array.isArray(data) ? data : []).map((item, originalIndex) => {
    if (!item) return null;
    const value = Number(item.value);
    return { ...item, originalItem: item, originalIndex, value: Number.isFinite(value) ? Math.max(0, value) : 0 };
  }).filter(Boolean);
  const total = items.reduce((result, item) => result + item.value, 0);
  const radius = 65;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  if (!items.length) return <div className={t.empty}>Sin datos</div>;

  return (
    <div className={t.donutContainer}>
      <svg viewBox="0 0 180 180" className={t.donutSvg} role="img" aria-label={`Distribucion: ${centerLabel}`}>
        <circle cx="90" cy="90" r={radius} fill="none" className="stroke-border" strokeWidth="18" />
        {items.map((item, index) => {
          const length = total ? item.value / total * circumference : 0;
          const currentOffset = offset;
          offset += length;
          return (
            <circle key={`${item.label}-${index}`} cx="90" cy="90" r={radius} fill="none"
              stroke={item.color || colors[index % colors.length]} strokeWidth="18"
              strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-currentOffset}
              transform="rotate(-90 90 90)"
            >
              <title>{`${item.label}: ${item.value}`}</title>
            </circle>
          );
        })}
        <text x="90" y="86" textAnchor="middle" className={t.donutValue}>
          {total.toLocaleString('es-ES', { notation: 'compact', maximumFractionDigits: 1 })}
        </text>
        <text x="90" y="105" textAnchor="middle" className={t.donutLabel}>
          {centerLabel}
        </text>
      </svg>
      <div className={`${t.legend} w-full min-w-0`}>
        {items.map((item, index) => {
          const content = (
            <>
              <span className={t.swatch} style={{ background: item.color || colors[index % colors.length] }} />
              <span className="wrap-anywhere">{item.label}</span>
              <strong>{total ? (item.value / total * 100).toFixed(1) : '0.0'}%</strong>
            </>
          );
          return onSelect ? (
            <button type="button" key={`${item.label}-${index}`} className={`${t.legendItem} max-w-full cursor-pointer`}
             
              onClick={() => onSelect(item.originalItem, item.originalIndex)} aria-label={`${item.label}: ${item.value}`}
            >{content}</button>
          ) : <div key={`${item.label}-${index}`} className={`${t.legendItem} max-w-full`}>{content}</div>;
        })}
      </div>
    </div>
  );
}