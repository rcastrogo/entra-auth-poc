import React from 'react';

export default function Skeleton({ width = '100%', height = 16, radius = 6, style }) {
  return (
    <div
      className="animate-shimmer bg-linear-90 from-muted via-border to-muted motion-reduce:animate-none bg-[length:200%_100%]"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}
