import { useEffect, useState } from 'react';

// Ancho real del contenedor, para dibujar los SVG a escala 1:1 (texto sin deformar).
export function useWidth(initial = 500) {
  const [node, setNode] = useState(null);
  const [width, setWidth] = useState(initial);

  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next) setWidth(next);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width];
}
