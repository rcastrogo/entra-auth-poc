import React from 'react';

/**
* Tiny inline trend line (no axes).
* Props: data: number[], color?, height?
*/
export default function Sparkline({ data = [], color = 'var(--chart-1)', height = 32 }) {
  if (!data.length) return null;
  const width = 100;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const step = data.length > 1 ? width / (data.length - 1) : 0;
  const points = data.map((v, i) => {
    const x = i * step;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return [x, y];
  });
  const path = `M ${points.map(([x, y]) => `${x},${y}`).join(' L ')}`;
  const area = `${path} L ${width},${height} L 0,${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block h-8 w-full overflow-visible">
      <path d={area} fill={color} className="opacity-[0.18]" />
      <path d={path} stroke={color} fill="none" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
