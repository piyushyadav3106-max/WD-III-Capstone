import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ meta, page, onPage }) {
  useEffect(() => {
    if (meta?.totalPages > 0 && page > meta.totalPages) onPage(meta.totalPages);
  }, [meta?.totalPages, page, onPage]);

  if (!meta?.total || meta.totalPages <= 1) return null;
  const pages = Array.from({ length: meta.totalPages }, (_, index) => index + 1)
    .filter((number) => number === 1 || number === meta.totalPages || Math.abs(number - page) <= 1);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3" aria-label="Pagination">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink">{((meta.page || page) - 1) * meta.limit + 1}</span>–
        <span className="font-semibold text-ink">{Math.min((meta.page || page) * meta.limit, meta.total)}</span> of
        <span className="font-semibold text-ink"> {meta.total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className="btn-ghost h-8 w-8 p-0" disabled={!meta.hasPrev} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={17} /></button>
        {pages.map((number, index) => (
          <span key={number} className="flex items-center">
            {index > 0 && number - pages[index - 1] > 1 && <span className="px-1 text-muted">…</span>}
            <button
              type="button"
              onClick={() => onPage(number)}
              className={`h-8 min-w-8 rounded-md px-2 text-xs font-semibold transition ${number === page ? 'bg-brand-700 text-white' : 'text-muted hover:bg-soft hover:text-ink'}`}
            >{number}</button>
          </span>
        ))}
        <button type="button" className="btn-ghost h-8 w-8 p-0" disabled={!meta.hasNext} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={17} /></button>
      </div>
    </nav>
  );
}
