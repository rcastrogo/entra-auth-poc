import React from 'react';

/**
* Semicircular gauge (0..max).
* Props: value, max?, label?, unit?, thresholds? [{ at, color }]
*/
export default function GaugeChart({
  value = 0,
  max = 100,
  label = '',
  unit = '',
  thresholds = [
    { at: 0.7, color: 'var(--status-success)' },
    { at: 0.85, color: 'var(--status-warning)' },
    { at: 1, color: 'var(--status-danger)' },
  ],
}) {
  const fraction = Math.max(0, Math.min(1, value / max));
  const angle = fraction * 180;
  const r = 60;
  const cx = 80;
  const cy = 80;

  const polar = (deg) => {
    const rad = ((deg - 180) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  const [sx, sy] = polar(0);
  const [ex, ey] = polar(180);
  const [vx, vy] = polar(angle);

  const largeArc = angle > 180 ? 1 : 0;

  const color = thresholds.reduce((c, t) => (fraction >= t.at ? t.color : c), thresholds[0].color);

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <svg viewBox="0 0 160 100" className="h-auto w-full max-w-45">
        {/* Track */}
        <path
          d={`M ${sx} ${sy} A ${r} ${r} 0 0 1 ${ex} ${ey}`}
          fill="none"
          className="stroke-muted"
          strokeWidth={14}
          strokeLinecap="round"
        />
        {/* Value arc */}
        <path
          d={`M ${sx} ${sy} A ${r} ${r} 0 ${largeArc} 1 ${vx} ${vy}`}
          fill="none"
          stroke={color}
          strokeWidth={14}
          strokeLinecap="round"
          style={{ transition: 'stroke 0.3s' }}
        />
        <text x={cx} y={cy - 6} textAnchor="middle" className="fill-card-foreground text-xl font-bold tabular-nums">
          {value.toFixed(value < 10 ? 2 : 0)}{unit}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" className="fill-muted-foreground text-[10px] uppercase tracking-[0.05em]">
          {label}
        </text>
      </svg>
      <div className="text-center text-xs text-muted-foreground">of {max}{unit}</div>
    </div>
  );
}
