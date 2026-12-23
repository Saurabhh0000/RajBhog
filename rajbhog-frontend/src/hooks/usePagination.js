import { useMemo, useState } from "react";

export const PAGE_SIZE_OPTIONS = [6, 12, 24, 50];

/**
 * Reusable pagination hook across Admin, Customer, and Delivery Boy views.
 * Defaults to 6 items per page — Pagination bar renders only when totalItems > 6.
 */
export function usePagination(items = [], defaultPageSize = 6) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = Array.isArray(items) ? items.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const paginatedItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  const changePageSize = (nextSize) => {
    setPageSize(Number(nextSize) || 6);
    setPage(1);
  };

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize: changePageSize,
    totalItems,
    totalPages,
    paginatedItems,
    showPagination: totalItems > 6,
  };
}
