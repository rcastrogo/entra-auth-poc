import React, { useMemo, useState } from 'react';
import { Button, Input, td, th } from '@/components/ui/ui';

/**
* Generic sortable + searchable + paginated table.
* Props:
*  - columns: [{ key, header, render?, align?, sortable? }]
*  - rows: object[]
*  - pageSize?: number
*  - searchable?: boolean
*  - onRowClick?: (row) => void
*  - emptyMessage?: string
*/
export default function DataTable({
  columns = [],
  rows = [],
  pageSize = 8,
  searchable = true,
  onRowClick,
  emptyMessage = 'Sin datos',
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!query) return rows;
    const q = query.toLowerCase();
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [rows, query]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.dir === 'asc' ? av - bv : bv - av;
      }
      return sort.dir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {searchable && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Buscar en la tabla"
            className="min-w-35 flex-1"
            placeholder="Buscar…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
          />
        </div>
      )}

      {pageRows.length === 0 ? (
        <div className={"flex flex-col items-center p-6 text-[13px] text-muted-foreground"}>{emptyMessage}</div>
      ) : (
        <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={{ textAlign: c.align || 'left' }}
                  className={`${th} ${c.sortable !== false ? 'cursor-pointer select-none hover:text-card-foreground' : ''}`}
                  onClick={() => c.sortable !== false && toggleSort(c.key)}
                >
                  {c.header}
                  {sort.key === c.key && (
                    <span className="ml-1 text-[10px] opacity-50">
                      {sort.dir === 'asc' ? '▲' : '▼'}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr
                key={i}
                className={`border-b last:border-0 hover:bg-muted/60 ${onRowClick ? 'cursor-pointer' : ''}`}
                onClick={() => onRowClick && onRowClick(row)}
              >
                {columns.map((c) => (
                  <td key={c.key} className={`${td} tabular-nums`} style={{ textAlign: c.align || 'left' }}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          {sorted.length === 0
            ? '0 resultados'
            : `${safePage * pageSize + 1}–${Math.min((safePage + 1) * pageSize, sorted.length)} de ${sorted.length}`}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" onClick={() => setPage(0)} disabled={safePage === 0}>«</Button>
          <Button variant="outline" size="icon" onClick={() => setPage(safePage - 1)} disabled={safePage === 0}>‹</Button>
          <Button variant="outline" size="icon" onClick={() => setPage(safePage + 1)} disabled={safePage >= totalPages - 1}>›</Button>
          <Button variant="outline" size="icon" onClick={() => setPage(totalPages - 1)} disabled={safePage >= totalPages - 1}>»</Button>
        </div>
      </div>
    </div>
  );
}
