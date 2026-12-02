import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pagination } from "../../../components/ui/Pagination";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { formatNumber } from "../../inventory/services/inventoryService";
import { classifyPriorityStatus } from "../services/dashboardService";
import type { PrioritySupplyItem, PrioritySupplyStatus } from "../types";

const DASHBOARD_PAGE_SIZE = 5;

export interface PriorityInsumosCardProps {
  items: PrioritySupplyItem[];
  selectedSupplyId: number | null;
  onSelectSupply: (supply: PrioritySupplyItem) => void;
}

const FILTER_TABS: Array<{
  key: "Todos" | PrioritySupplyStatus;
  label: string;
}> = [
  { key: "Todos", label: "Todos" },
  { key: "Crítico", label: "Crítico" },
  { key: "En Riesgo", label: "En Riesgo" },
  { key: "Estable", label: "Estable" },
];

export function PriorityInsumosCard({
  items,
  selectedSupplyId,
  onSelectSupply,
}: PriorityInsumosCardProps) {
  const [statusFilter, setStatusFilter] = useState<
    "Todos" | PrioritySupplyStatus
  >("Todos");
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, items.length]);

  const normalizedItems = items.map((item) => ({
    ...item,
    estado: classifyPriorityStatus(item.stock_actual, item.stock_minimo),
  }));

  const countByStatus: Record<"Todos" | PrioritySupplyStatus, number> = {
    Todos: normalizedItems.length,
    Crítico: normalizedItems.filter((i) => i.estado === "Crítico").length,
    "En Riesgo": normalizedItems.filter((i) => i.estado === "En Riesgo").length,
    Estable: normalizedItems.filter((i) => i.estado === "Estable").length,
  };

  const filteredItems =
    statusFilter === "Todos"
      ? normalizedItems
      : normalizedItems.filter((item) => item.estado === statusFilter);

  const startIdx = (page - 1) * DASHBOARD_PAGE_SIZE;
  const paginatedItems = filteredItems.slice(
    startIdx,
    startIdx + DASHBOARD_PAGE_SIZE,
  );

  return (
    <section className="dashboard-priority-card bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="dashboard-card-header">
        <div>
          <h2 className="detail-title text-[#17233D]">Estado de Materiales</h2>
          <small className="muted text-[#64748B]">
            Haga clic en un material para ver su consumo y recomendación de
            compra a la derecha.
          </small>
        </div>
      </div>

      <div className="toolbar-group">
        <span className="toolbar-label">Filtrar por estado</span>
        <div
          className="inventory-category-pills"
          role="group"
          aria-label="Filtrar materiales por estado"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={statusFilter === tab.key}
              className={
                statusFilter === tab.key
                  ? "category-pill active"
                  : "category-pill"
              }
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.key === "Crítico" && (
                <i className="status-dot dot-critical" />
              )}
              {tab.key === "En Riesgo" && (
                <i className="status-dot dot-warning" />
              )}
              {tab.key === "Estable" && <i className="status-dot dot-good" />}
              <span>{tab.label}</span>
              <span className="filter-pill-count">
                {countByStatus[tab.key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="priority-list-body">
        {filteredItems.length === 0 ? (
          <div className="availability-empty">
            No hay materiales en estado "{statusFilter}" en este momento.
          </div>
        ) : (
          <div className="priority-list">
            {paginatedItems.map((item) => {
              const coveragePercent =
                item.stock_minimo > 0
                  ? Math.min(
                      100,
                      Math.round((item.stock_actual / item.stock_minimo) * 100),
                    )
                  : 100;

              const barFillClass =
                item.estado === "Crítico"
                  ? "fill-critical"
                  : item.estado === "En Riesgo"
                    ? "fill-warning"
                    : "fill-good";

              const needsRestock = item.estado !== "Estable";
              const isSelected = selectedSupplyId === item.id;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  onClick={() => onSelectSupply(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectSupply(item);
                    }
                  }}
                  className={
                    isSelected
                      ? "priority-item-row selected"
                      : "priority-item-row"
                  }
                >
                  <div className="priority-item-info">
                    <strong className="priority-item-name text-[#17233D]">
                      {item.nombre}
                    </strong>
                    <span className="priority-item-category">
                      {item.categoria}
                    </span>
                  </div>

                  <div className="priority-stock-col">
                    <div className="priority-stock-numbers">
                      <strong className="tabular-nums text-[#17233D]">
                        {formatNumber(item.stock_actual)}
                      </strong>
                      <span className="tabular-nums">
                        {" "}
                        / {formatNumber(item.stock_minimo)} {item.unidad}
                      </span>
                    </div>
                    <div
                      className="priority-mini-track"
                      aria-label={`Nivel de stock: ${coveragePercent}%`}
                    >
                      <div
                        className={`priority-mini-fill ${barFillClass}`}
                        style={{ width: `${coveragePercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="priority-item-actions">
                    <StatusBadge status={item.estado} />
                    <Link
                      to={
                        needsRestock
                          ? `/app/movements?insumo_id=${item.id}&type=ENTRADA`
                          : `/app/movements?insumo_id=${item.id}`
                      }
                      className="row-action-btn link-btn"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <ArrowLeftRight size={14} aria-hidden="true" />
                      <span>{needsRestock ? "Reponer" : "Mover"}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {filteredItems.length > 0 && (
        <div className="priority-card-footer">
          <Pagination
            page={page}
            pageSize={DASHBOARD_PAGE_SIZE}
            totalItems={filteredItems.length}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
