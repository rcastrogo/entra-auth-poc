import React from 'react';
import * as t from './tokens';
import { Card } from '@/components/ui/ui';
import { cn } from '@/lib/utils';

/**
* Reusable dashboard panel styled with Tailwind.
* Renders a semantic section with an h3 title, an optional subtitle and a content body.
* The subtitle is shown only when truthy. Additional classes are applied to the section
* alongside the shared panel class, allowing placement with the grid span helpers.
* This is a presentational container; it does not fetch data or manage loading states.
*
* @param {Object} props
* @param {string} props.title - Panel heading, always rendered inside an h3 element.
* @param {React.ReactNode} [props.subtitle] - Supporting inline content rendered in a paragraph.
* @param {React.ReactNode} [props.children] - Panel body, such as charts, tables or state placeholders.
* @param {string} [props.className=''] - Additional CSS classes for the outer section.
* @returns {React.ReactElement} The panel with its header and content body.
*/
export default function Panel({ title, subtitle, headerChildren, children, className = '' }) {
  return (
    <Card className={cn('flex min-w-0 flex-col p-5', className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 wrap-anywhere">
          <h3 className="text-[15px] font-semibold text-card-foreground">{title}</h3>
          {subtitle && <p className={t.subtitle}>{subtitle}</p>}
          {headerChildren &&
            <div className="flex gap-2">
              {headerChildren}
            </div>
          }          
        </div>

      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3">{children}</div>
    </Card>
  );
}