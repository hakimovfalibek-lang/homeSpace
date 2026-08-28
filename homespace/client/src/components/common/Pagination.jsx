import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/format.js";

function windowedPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const lo = Math.max(2, current - 1);
  const hi = Math.min(total - 1, current + 1);
  if (lo > 2) pages.push("…");
  for (let p = lo; p <= hi; p++) pages.push(p);
  if (hi < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export default function Pagination({ pagination, onChange, className }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;

  const navBtn =
    "grid size-9 place-items-center rounded-xl border border-line bg-white text-ink transition hover:border-ink/25 disabled:opacity-40 disabled:pointer-events-none";

  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-center gap-1.5", className)}>
      <button type="button" className={navBtn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {windowedPages(page, pages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-mist">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "size-9 rounded-xl text-sm font-semibold transition",
              p === page ? "bg-navy-900 text-white shadow-sm" : "text-ink hover:bg-ink/5"
            )}
          >
            {p}
          </button>
        )
      )}
      <button type="button" className={navBtn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
