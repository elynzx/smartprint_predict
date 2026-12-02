import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  isLoading?: boolean;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  isLoading = false,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startRecord = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRecord =
    totalItems === 0 ? 0 : Math.min(totalItems, safePage * pageSize);

  const pageNumbers: number[] = [];
  const maxVisibleButtons = 5;
  let startPage = Math.max(1, safePage - Math.floor(maxVisibleButtons / 2));
  const endPage = Math.min(totalPages, startPage + maxVisibleButtons - 1);
  if (endPage - startPage + 1 < maxVisibleButtons) {
    startPage = Math.max(1, endPage - maxVisibleButtons + 1);
  }
  for (let p = startPage; p <= endPage; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div
      className="table-pagination-bar"
      role="navigation"
      aria-label="Paginación de registros"
    >
      <span className="pagination-summary text-[#64748B]">
        Mostrando{" "}
        <strong className="tabular-nums text-[#17233D]">
          {startRecord}-{endRecord}
        </strong>{" "}
        de <strong className="tabular-nums text-[#17233D]">{totalItems}</strong>{" "}
        registros
      </span>

      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={safePage <= 1 || isLoading}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span>Anterior</span>
        </button>

        {pageNumbers.map((pageNum) => {
          const isActive = pageNum === safePage;
          return (
            <button
              key={pageNum}
              type="button"
              className={
                isActive
                  ? "pagination-page-btn active bg-[#0F52BA] text-white"
                  : "pagination-page-btn"
              }
              aria-current={isActive ? "page" : undefined}
              disabled={isLoading}
              onClick={() => onPageChange(pageNum)}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          className="pagination-btn"
          disabled={safePage >= totalPages || isLoading}
          onClick={() => onPageChange(safePage + 1)}
        >
          <span>Siguiente</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
