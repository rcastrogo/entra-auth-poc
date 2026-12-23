import React from 'react';

const MAP = {
  success: 'bg-success/15 text-success-text',
  warning: 'bg-warning/15 text-warning-text',
  danger: 'bg-destructive/15 text-danger-text',
  info: 'bg-primary/15 text-primary-text',
  neutral: 'bg-muted text-muted-foreground',
};

/**
* Props: status: 'success'|'warning'|'danger'|'info'|'neutral', children?
*/
export default function StatusBadge({ status = 'neutral', children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-[9px] py-[3px] text-[11px] font-semibold leading-[1.2] ${MAP[status] || MAP.neutral}`}>
      <span className="size-1.5 shrink-0 rounded-full bg-current" />
      {children || status}
    </span>
  );
}
