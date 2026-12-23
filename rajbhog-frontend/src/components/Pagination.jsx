import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import AdminSelect from "./AdminSelect";
import { PAGE_SIZE_OPTIONS } from "../hooks/usePagination";
import "../styles/Pagination.css";

function getPageNumbers(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

/**
 * Shared Modern Pagination bar for Admin, Customer, and Delivery Partner roles.
 * Strictly renders ONLY when `totalItems > 6`.
 */
export default function Pagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  label = "items",
}) {
  if (!totalItems || totalItems <= 6) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);
  const numbers = getPageNumbers(page, totalPages);

  const sizeOptions = PAGE_SIZE_OPTIONS.map((n) => ({
    value: n,
    label: `${n} / page`,
  }));

  return (
    <nav className="rpg-bar" aria-label="Pagination">
      <div className="rpg-left">
        <span className="rpg-summary">
          <span className="rpg-range-pill">
            {start}–{end}
          </span>
          <span>
            of <strong>{totalItems}</strong> {label}
          </span>
        </span>

        {typeof onPageSizeChange === "function" && (
          <div className="rpg-size">
            <AdminSelect
              value={pageSize}
              options={sizeOptions}
              compact
              dropUp
              minWidth={108}
              ariaLabel="Items per page"
              onChange={(val) => onPageSizeChange(Number(val))}
            />
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="rpg-controls">
          <div className="rpg-track">
            <button
              type="button"
              className="rpg-btn rpg-btn--icon"
              disabled={page <= 1}
              onClick={() => onPageChange(1)}
              aria-label="First page"
              title="First page"
            >
              <ChevronsLeft size={14} />
            </button>

            <button
              type="button"
              className="rpg-btn rpg-btn--nav"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>

            <div className="rpg-pages">
              {numbers.map((num, idx) =>
                num === "..." ? (
                  <span key={`gap-${idx}`} className="rpg-ellipsis" aria-hidden="true">
                    ···
                  </span>
                ) : (
                  <button
                    key={num}
                    type="button"
                    className={`rpg-btn rpg-btn--num ${
                      page === num ? "is-active" : ""
                    }`}
                    onClick={() => onPageChange(num)}
                    aria-current={page === num ? "page" : undefined}
                  >
                    {num}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              className="rpg-btn rpg-btn--nav"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>

            <button
              type="button"
              className="rpg-btn rpg-btn--icon"
              disabled={page >= totalPages}
              onClick={() => onPageChange(totalPages)}
              aria-label="Last page"
              title="Last page"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
