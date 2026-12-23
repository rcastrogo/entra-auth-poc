import React, { useState } from 'react';
import * as t from './tokens';

/**
* Day × hour activity heatmap.
* Props: data: Array<{ date: 'YYYY-MM-DD', hour: 0-23, value: number }>
*/
export default function Heatmap({ data = [] }) {
  const [tooltip, setTooltip] = useState(null);

  const days = [...new Set(data.map((d) => d.date))].sort();
  const max = Math.max(...data.map((d) => d.value), 1);

  const lookup = new Map(data.map((d) => [`${d.date}:${d.hour}`, d.value]));

  const colorFor = (v) => {
    if (!v) return 'var(--muted)';
    const t = v / max;
    // interpolate accent color with opacity
    return `color-mix(in oklch, var(--chart-1) ${Math.round(15 + t * 85)}%, var(--muted))`;
  };

  if (days.length === 0) {
    return <div className={t.empty}>Sin actividad</div>;
  }

  return (
    <div className="relative flex flex-col gap-2">
      <div className="flex justify-between text-[10px] uppercase tracking-[0.05em] text-muted-foreground">
        <span>00h</span><span>06h</span><span>12h</span><span>18h</span><span>23h</span>
      </div>
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}
      >
        {days.flatMap((day) =>
          Array.from({ length: 24 }, (_, h) => {
            const v = lookup.get(`${day}:${h}`) || 0;
            return (
              <div
                key={`${day}:${h}`}
                className="aspect-square cursor-pointer rounded-[3px] transition-transform hover:z-1 hover:scale-115 hover:outline hover:outline-foreground"
                style={{ background: colorFor(v) }}
                onMouseEnter={(e) => {
                  const rect = e.target.getBoundingClientRect();
                  const parent = e.currentTarget.parentElement.getBoundingClientRect();
                  setTooltip({
                    x: rect.left - parent.left + rect.width / 2,
                    y: rect.top - parent.top,
                    day, hour: h, value: v,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              />
            );
          })
        )}
      </div>
      <div className="mt-1 flex justify-between text-[10px] uppercase tracking-[0.05em] text-muted-foreground">
        <span>{days[0]}</span>
        <span>{days[days.length - 1]}</span>
      </div>

      {tooltip && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[120%] whitespace-nowrap rounded-md border border-border bg-muted px-2 py-1.5 text-[11px] shadow-lg" style={{ left: tooltip.x, top: tooltip.y }}>
          {tooltip.day} · {String(tooltip.hour).padStart(2, '0')}:00 —{' '}
          <b className="text-primary-text">{tooltip.value}</b> invocaciones
        </div>
      )}
    </div>
  );
}
