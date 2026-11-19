import { useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { formatNumber } from "../../inventory/services/inventoryService";
import { classifyPriorityStatus } from "../services/dashboardService";
import type { PrioritySupplyItem, PrioritySupplyStatus } from "../types";

export interface PriorityInsumosCardProps {
  items: PrioritySupplyItem[];
}

const FILTER_TABS: Array<{
  key: "Todos" | PrioritySupplyStatus;
  label: string;
}> = [
  { key: "Todos", label: "Todos" },
  { key: "Crítico", label: "Crítico (Rojo)" },
  { key: "En Riesgo", label: "En Riesgo (Ámbar)" },
  { key: "Estable", label: "Estable (Verde)" },
];

export function PriorityInsumosCard({ items }: PriorityInsumosCardProps) {
  const [statusFilter, setStatusFilter] = useState<
    "Todos" | PrioritySupplyStatus
  >("Todos");

  const normalizedItems = items.map((item) => ({
    ...item,
    estado: classifyPriorityStatus(item.stock_actual, item.stock_minimo),
  }));

  const filteredItems =
    statusFilter === "Todos"
      ? normalizedItems
      : normalizedItems.filter((item) => item.estado === statusFilter);

  return (
    <section className="dashboard-priority-card bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="dashboard-card-header">
        <div>
          <h2 className="detail-title text-[#17233D]">Estado de Materiales</h2>
          <small className="muted text-[#75819A]">
            Priorice los materiales en estado Crítico o En Riesgo.
          </small>
        </div>

        <Link to="/app/inventory" className="btn-secondary link-btn">
          Ver inventario →
        </Link>
      </div>

      <div className="inventory-category-pills priority-filter-bar">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={
              statusFilter === tab.key
                ? "category-pill active"
                : "category-pill"
            }
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <div className="availability-empty">
          No hay ningún material en el estado "{statusFilter}" en este momento.
        </div>
      ) : (
        <div className="priority-list">
          {filteredItems.map((item) => {
            const coveragePercent =
              item.stock_minimo > 0
                ? Math.min(
                    100,
                    Math.round((item.stock_actual / item.stock_minimo) * 100),
                  )
                : 100;

            return (
              <div key={item.id} className="priority-item-row">
                <div className="priority-item-info">
                  <div className="priority-item-title-line">
                    <span className="detail-code font-mono tabular-nums">
                      {item.codigo}
                    </span>
                    <strong className="text-[#17233D]">{item.nombre}</strong>
                  </div>
                  <small className="muted text-[#75819A]">
                    {item.categoria} ·{" "}
                    <span className="font-mono tabular-nums text-[#17233D]">
                      {formatNumber(item.stock_actual)} /{" "}
                      {formatNumber(item.stock_minimo)} {item.unidad}
                    </span>{" "}
                    ({coveragePercent}%)
                  </small>
                </div>

                <div className="priority-item-actions">
                  <StatusBadge status={item.estado} />
                  <Link
                    to={`/app/movements?insumo_id=${item.id}`}
                    className="row-action-btn link-btn"
                  >
                    ⇄ Movimiento
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
