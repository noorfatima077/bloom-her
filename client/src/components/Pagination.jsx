import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, noun = 'items', onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;

  return (
    <div className="flex items-center justify-between mt-6">
      <p className="text-sm text-muted">
        Page {page} of {totalPages} · {total} {noun}
      </p>
      <div className="flex gap-3">
        <button
          className="btn-soft px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          className="btn-soft px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}