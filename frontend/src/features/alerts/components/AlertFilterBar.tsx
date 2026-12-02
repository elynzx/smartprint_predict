import type { AlertFilterOption } from "../types";

export interface AlertFilterBarProps {
  activeFilter: AlertFilterOption;
  totalCount: number;
  criticalCount: number;
  reviewCount: number;
  onSelectFilter: (filter: AlertFilterOption) => void;
}

export function AlertFilterBar({
  activeFilter,
  totalCount,
  criticalCount,
  reviewCount,
  onSelectFilter,
}: AlertFilterBarProps) {
  return (
    <div
      className="alerts-filter-bar"
      role="group"
      aria-label="Filtrar alertas por severidad"
    >
      <button
        type="button"
        aria-pressed={activeFilter === "all"}
        className={
          activeFilter === "all" ? "category-pill active" : "category-pill"
        }
        onClick={() => onSelectFilter("all")}
      >
        <span>Todas</span>
        <span className="filter-pill-count">{totalCount}</span>
      </button>

      <button
        type="button"
        aria-pressed={activeFilter === "critico"}
        className={
          activeFilter === "critico" ? "category-pill active" : "category-pill"
        }
        onClick={() => onSelectFilter("critico")}
      >
        <i className="status-dot dot-critical" />
        <span>Crítico (Rojo)</span>
        <span className="filter-pill-count">{criticalCount}</span>
      </button>

      <button
        type="button"
        aria-pressed={activeFilter === "revision"}
        className={
          activeFilter === "revision" ? "category-pill active" : "category-pill"
        }
        onClick={() => onSelectFilter("revision")}
      >
        <i className="status-dot dot-warning" />
        <span>En Riesgo (Ámbar)</span>
        <span className="filter-pill-count">{reviewCount}</span>
      </button>
    </div>
  );
}
