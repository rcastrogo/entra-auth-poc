import React from 'react';
import * as t from './tokens';

const colors = {
  blue: 'var(--primary-text)',
  green: 'var(--status-success-text)',
  purple: 'var(--primary-text)',
  yellow: 'var(--status-warning-text)',
  red: 'var(--status-danger-text)',
  cyan: 'color-mix(in oklch, #22d3ee 55%, var(--foreground))',
  orange: 'color-mix(in oklch, #fb923c 65%, var(--foreground))',
};


/**
* Reusable KPI card styled with Tailwind.
*
* @param {Object} props
* @param {string} props.label - Metric label displayed in the card header.
* @param {string | number} props.value - Display value; formatting is supplied by the caller.
* @param {React.ReactNode} [props.subtitle] - Supporting content shown below the value when truthy.
* @param {React.ReactNode} [props.icon] - Decorative header icon, hidden from assistive technology.
* @param {string} [props.color='blue'] - Value color: blue, green, purple, yellow, red, cyan,
*   orange, or any valid CSS color (including a CSS variable).
* @returns {React.ReactElement} The KPI card.
*/
export default function CKPI({ label, value, subtitle, icon, color = 'blue' }) {
  return (
    <div className={t.kpi}>
      <div className="flex items-start justify-between gap-2">
        <span className={t.kpiLabel}>{label}</span>
        {icon != null && <span aria-hidden="true">{icon}</span>}
      </div>
      <div className="text-[22px] font-bold leading-[1.1] tabular-nums wrap-anywhere" style={{ color: colors[color] || color }}>
        {value}
      </div>
      {subtitle && <div className={t.subtitle}>{subtitle}</div>}
    </div>
  );
}