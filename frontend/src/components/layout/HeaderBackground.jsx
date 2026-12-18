import { useEffect, useState } from 'react';
import { useTheme } from '@/theme/theme';

function buildWavePath(phase, width = 1200, baseY = 60, amp = 18) {
  const points = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const x = (width / steps) * i;
    const y =
      baseY +
      Math.sin(i * 0.45 + phase) * amp +
      Math.cos(i * 0.2 - phase * 0.6) * (amp * 0.4);
    points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}

export default function HeaderBackground() {
  const { showBackground, mode } = useTheme();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!showBackground) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frameId;
    const start = performance.now();

    const tick = (now) => {
      const elapsedSec = (now - start) / 1500;
      setPhase(elapsedSec * 0.8);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [showBackground]);

  if (!showBackground) return null;

  const strokeOpacity = mode === 'dark' ? 0.35 : 0.28;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="block h-full w-full text-primary"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <path
          d={buildWavePath(phase, 1200, 60, 38)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={strokeOpacity}
          strokeWidth="1"
        />
        <path
          d={buildWavePath(phase + 90, 1200, 72, 14)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={strokeOpacity * 0.75}
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}