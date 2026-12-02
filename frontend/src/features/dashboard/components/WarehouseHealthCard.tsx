import { ArrowRight, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { formatNumber } from "../../inventory/services/inventoryService";
import type { PredictionResponse } from "../../predictions/types";
import { classifyPriorityStatus } from "../services/dashboardService";
import type { PrioritySupplyItem } from "../types";

export interface WarehouseHealthCardProps {
  items: PrioritySupplyItem[];
  selectedSupply: PrioritySupplyItem | null;
  prediction: PredictionResponse | null;
  isLoadingPrediction: boolean;
  canViewPredictions: boolean;
}

export function WarehouseHealthCard({
  items,
  selectedSupply,
  prediction,
  isLoadingPrediction,
  canViewPredictions,
}: WarehouseHealthCardProps) {
  const total = items.length;
  const normalized = items.map((item) => ({
    ...item,
    estado: classifyPriorityStatus(item.stock_actual, item.stock_minimo),
  }));

  const criticalCount = normalized.filter((i) => i.estado === "Crítico").length;
  const riskCount = normalized.filter((i) => i.estado === "En Riesgo").length;
  const stableCount = normalized.filter((i) => i.estado === "Estable").length;

  const criticalPct = total > 0 ? (criticalCount / total) * 100 : 0;
  const riskPct = total > 0 ? (riskCount / total) * 100 : 0;
  const stablePct = total > 0 ? (stableCount / total) * 100 : 0;

  const selectedStatus = selectedSupply
    ? classifyPriorityStatus(
        selectedSupply.stock_actual,
        selectedSupply.stock_minimo,
      )
    : "Estable";

  const minDeficit = selectedSupply
    ? Math.max(
        0,
        Math.round(selectedSupply.stock_minimo - selectedSupply.stock_actual),
      )
    : 0;

  const projected30d =
    prediction && prediction.consumo_estimado_30d > 0
      ? Math.round(prediction.consumo_estimado_30d)
      : 0;
  const hasThirtyDayProjection = projected30d > 0;

  const suggestedOrderQty = selectedSupply
    ? projected30d > 0
      ? Math.max(
          minDeficit,
          Math.max(
            0,
            Math.round(
              projected30d +
                selectedSupply.stock_minimo * 0.5 -
                selectedSupply.stock_actual,
            ),
          ),
        )
      : minDeficit
    : 0;

  const coverageDays =
    prediction && prediction.dias_cobertura !== null
      ? Math.round(prediction.dias_cobertura)
      : null;

  const decisionSummary = isLoadingPrediction
    ? "Actualizando proyección a 30 días."
    : selectedStatus === "Crítico"
      ? "Stock crítico · reposición prioritaria."
      : selectedStatus === "En Riesgo"
        ? "Stock en riesgo · programar reposición."
        : "Stock estable · sin compra inmediata.";

  const needsOrder = selectedStatus !== "Estable" && suggestedOrderQty > 0;

  return (
    <section className="dashboard-decision-card bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="health-overview-block">
        <div className="health-overview-header">
          <h2 className="detail-title text-[#17233D]">
            Panorama del Almacén
          </h2>
          <span className="health-total-label tabular-nums">
            {total} materiales
          </span>
        </div>

        <div
          className="health-stacked-bar"
          role="img"
          aria-label={`Salud del almacén: ${criticalCount} críticos, ${riskCount} en riesgo, ${stableCount} estables`}
        >
          {criticalPct > 0 && (
            <div
              className="health-bar-seg seg-critical"
              style={{ width: `${criticalPct}%` }}
            />
          )}
          {riskPct > 0 && (
            <div
              className="health-bar-seg seg-warning"
              style={{ width: `${riskPct}%` }}
            />
          )}
          {stablePct > 0 && (
            <div
              className="health-bar-seg seg-good"
              style={{ width: `${stablePct}%` }}
            />
          )}
        </div>

        <div className="health-legend-row">
          <span className="health-legend-item">
            <i className="status-dot dot-critical" />
            <strong className="tabular-nums">{criticalCount}</strong> Críticos
          </span>
          <span className="health-legend-item">
            <i className="status-dot dot-warning" />
            <strong className="tabular-nums">{riskCount}</strong> En Riesgo
          </span>
          <span className="health-legend-item">
            <i className="status-dot dot-good" />
            <strong className="tabular-nums">{stableCount}</strong> Estables
          </span>
        </div>
      </div>

      {selectedSupply && (
        <div className="selected-decision-block">
          <div className="selected-decision-top">
            <span className="toolbar-label">
              Decisión rápida · {selectedSupply.nombre}
            </span>
          </div>

          <div className="decision-metrics-row">
            <div className="decision-metric-chip">
              <span>Stock actual</span>
              <strong className="tabular-nums">
                {formatNumber(selectedSupply.stock_actual)}{" "}
                <small>{selectedSupply.unidad}</small>
              </strong>
            </div>

            <div className="decision-metric-chip">
              <span>Cobertura estimada</span>
              <strong className="tabular-nums">
                {isLoadingPrediction
                  ? "..."
                  : coverageDays !== null
                    ? `${coverageDays} días`
                    : selectedStatus}
              </strong>
            </div>

            <div className="decision-metric-chip">
              <span>
                {hasThirtyDayProjection
                  ? "Pedido sugerido · 30 días"
                  : "Reposición mínima"}
              </span>
              <strong className="tabular-nums">
                {needsOrder
                  ? `${formatNumber(suggestedOrderQty)} ${selectedSupply.unidad}`
                  : "No urgente"}
              </strong>
            </div>
          </div>

          <div
            className={
              selectedStatus === "Crítico"
                ? "preview-diagnostic-box diagnostic-danger"
                : selectedStatus === "En Riesgo"
                  ? "preview-diagnostic-box diagnostic-warning"
                  : "preview-diagnostic-box diagnostic-safe"
            }
          >
            <div className="diagnostic-header">
              <strong>
                {selectedStatus === "Crítico"
                  ? "Atención: Requiere compra urgente"
                  : selectedStatus === "En Riesgo"
                    ? "Aviso: Programar reposición"
                    : "Nivel de stock saludable"}
              </strong>
              <StatusBadge status={selectedStatus} />
            </div>
            <p>{decisionSummary}</p>
          </div>

          <div className="decision-actions-row">
            {needsOrder ? (
              <Link
                to={`/app/movements?insumo_id=${selectedSupply.id}&type=ENTRADA&quantity=${suggestedOrderQty}`}
                className="btn-primary bg-[#0F52BA] link-btn"
              >
                <ShoppingCart size={15} aria-hidden="true" />
                <span>
                  Registrar compra (
                  {hasThirtyDayProjection ? "30 días · " : "mínimo · "}
                  {formatNumber(suggestedOrderQty)} {selectedSupply.unidad})
                </span>
              </Link>
            ) : (
              <Link
                to={`/app/movements?insumo_id=${selectedSupply.id}`}
                className="btn-secondary link-btn"
              >
                <span>Registrar movimiento</span>
              </Link>
            )}

            {canViewPredictions && (
              <Link to="/app/predictions" className="btn-secondary link-btn">
                <span>Ver detalle</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
