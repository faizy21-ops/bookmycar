import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pager({ page, pages, total, onChange }) {
  return (
    <div className="pager">
      <span className="muted small">{total} records</span>
      <div>
        <button className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <span className="small muted">Page <b>{page}</b> of {pages}</span>
        <button className="icon-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}
