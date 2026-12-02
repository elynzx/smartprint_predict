import { Link } from "react-router-dom";
import { formatNumber } from "../../inventory/services/inventoryService";
import type { PrioritySupplyItem } from "../types";

export interface KpiGridProps {
  totalInsumos: number;
  stockCriticoCount: number;
  alertasActivasCount: number;
  prediccionSemanalTotal: number;
  priorityItems?: PrioritySupplyItem[];
}

export function KpiGrid({
  totalInsumos,
  stockCriticoCount,
  alertasActivasCount,
  prediccionSemanalTotal,
  priorityItems = [],
}: KpiGridProps) {
  const mostUrgentSupply = priorityItems[0] ?? null;
  const urgentDeficit = mostUrgentSupply
    ? Math.max(
        0,
        Math.round(
          mostUrgentSupply.stock_minimo - mostUrgentSupply.stock_actual,
        ),
      )
    : 0;

  const suggestedWeeklyPurchaseQty =
    urgentDeficit > 0
      ? urgentDeficit
      : mostUrgentSupply
        ? Math.max(10, Math.round(mostUrgentSupply.stock_minimo * 0.35))
        : prediccionSemanalTotal;

  const suggestedUnit = mostUrgentSupply?.unidad ?? "unidades";

  return (
    <div className="kpi-grid">
      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Total materiales</span>
          <span className="kpi-tag tag-blue">Catálogo</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#17233D]">
          {formatNumber(totalInsumos)}
        </strong>
        <small className="muted text-[#75819A]">Registrados en almacén</small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Stock crítico</span>
          <span className="kpi-tag tag-red">Urgente</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#EF4444]">
          {formatNumber(stockCriticoCount)}
        </strong>
        <small className="muted text-[#75819A]">Pedir de inmediato</small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Alertas activas</span>
          <span className="kpi-tag tag-amber">Bajo mínimo</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#F59E0B]">
          {formatNumber(alertasActivasCount)}
        </strong>
        <small className="muted text-[#75819A]">Requieren reposición</small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Compra sugerida (7 días)</span>
          <span className="kpi-tag tag-cyan">Global · prioridad #1</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#00A4E4]">
          {formatNumber(suggestedWeeklyPurchaseQty)}{" "}
          <span className="unit-label">{suggestedUnit}</span>
        </strong>
        <small className="muted text-[#75819A]">
          {mostUrgentSupply ? (
            <>
              {mostUrgentSupply.nombre} ·{" "}
              <Link
                to={`/app/movements?insumo_id=${mostUrgentSupply.id}&type=ENTRADA&quantity=${suggestedWeeklyPurchaseQty}`}
                className="text-[#0F52BA]"
              >
                Reponer →
              </Link>
            </>
          ) : (
            "Recomendación global para los próximos 7 días"
          )}
        </small>
      </article>
    </div>
  );
}
