// Clases compartidas por los componentes del dashboard.
export const grid = 'grid grid-cols-12 auto-rows-[minmax(100px,auto)] gap-5';
export const colSpan = {
  3: 'col-span-12 sm:col-span-6 xl:col-span-3',
  4: 'col-span-12 md:col-span-6 xl:col-span-4',
  6: 'col-span-12 xl:col-span-6',
  8: 'col-span-12 xl:col-span-8',
  12: 'col-span-12',
};

export const card = 'rounded-xl border bg-muted/50 p-3.5 text-card-foreground';
export const kpi = `${card} flex flex-col gap-1.5 transition hover:-translate-y-0.5 hover:border-primary motion-reduce:transform-none`;
export const kpiLabel = 'text-[11px] font-semibold uppercase tracking-wide text-muted-foreground';
export const subtitle = 'mt-1 text-sm text-muted-foreground';
export const pill = 'inline-block rounded-md border bg-muted px-2 py-[3px] text-[11px] font-semibold text-muted-foreground';

export const empty = 'flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-muted-foreground';
export const chartWrapper = 'relative w-full min-w-0';
export const chartSvg = 'block w-full overflow-visible';
export const scrollArea = 'w-full min-w-0 overflow-x-auto [scrollbar-width:thin]';
export const axisLabel = 'fill-muted-foreground text-[11px]';
export const gridLine = 'stroke-muted-foreground/25 [stroke-dasharray:3_4]';
export const bar = 'cursor-pointer transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-ring';
export const tooltip =
  'pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[110%] whitespace-nowrap rounded-lg border bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-lg';
export const tooltipValue = 'font-bold text-primary-text';

export const legend = 'mt-3 flex flex-wrap gap-3';
export const legendItem = 'flex items-center gap-1.5 text-xs text-muted-foreground';
export const swatch = 'size-2.5 shrink-0 rounded-[3px]';

export const donutContainer = 'flex flex-wrap items-center justify-center gap-6';
export const donutSvg = 'size-40 shrink-0';
export const donutValue = 'fill-card-foreground text-xl font-bold';
export const donutLabel = 'fill-muted-foreground text-[10px] uppercase tracking-wide';
