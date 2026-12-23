import React from 'react';
import * as t from './tokens';

export default function EmptyState({ title = 'Sin datos', description, action }) {
  return (
    <div className={t.empty}>
      <div className="mb-2 text-2xl opacity-40">◌</div>
      <div className="mb-1 font-semibold text-card-foreground">{title}</div>
      {description && <div className="text-xs">{description}</div>}
      {action}
    </div>
  );
}
