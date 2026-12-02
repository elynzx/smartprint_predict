import { useNavigate } from "react-router-dom";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import {
  formatNumber,
  getReferentialSupplier,
} from "../../inventory/services/inventoryService";
import type { SupplyItem } from "../../inventory/types";
import { buildManagerialRecommendation } from "../services/predictionService";
import type { PredictionHorizon, PredictionResponse } from "../types";

export interface PredictionAiCardProps {
  supply: SupplyItem;
  prediction: PredictionResponse;
  horizon: PredictionHorizon;
  onCreatePurchaseOrder: (supply: SupplyItem, suggestedQty: number) => void;
}

export function PredictionAiCard({
  supply,
  prediction,
  horizon,
  onCreatePurchaseOrder,
}: PredictionAiCardProps) {
  const navigate = useNavigate();

  const projectedDemand = Math.round(
    prediction.consumo_estimado ?? prediction.consumo_estimado_30d ?? 0,
  );
  const availableStock = supply.stock_actual;
  const rawDifference = availableStock - projectedDemand;
  const deficitAmount = Math.max(0, projectedDemand - availableStock);
  const hasDeficit = rawDifference < 0;

  const suggestedOrderQty =
    deficitAmount > 0
      ? Math.round(deficitAmount + supply.stock_minimo * 0.5)
      : Math.round(supply.stock_minimo);

  const recommendationText = buildManagerialRecommendation(
    prediction,
    supply.unidad,
    horizon,
  );

  const supplierName =
    supply.proveedor ??
    supply.proveedor_referencial ??
    getReferentialSupplier(supply.categoria);

  const isHighPriority = prediction.prioridad === "Alta";
  const isMediumPriority = prediction.prioridad === "Media";

  const dotSemaphoreClass = isHighPriority
    ? "status-dot dot-critical"
    : isMediumPriority
      ? "status-dot dot-warning"
      : "status-dot dot-good";

  const diagnosticBoxClass = isHighPriority
    ? "preview-diagnostic-box diagnostic-danger"
    : isMediumPriority
      ? "preview-diagnostic-box diagnostic-warning"
      : "preview-diagnostic-box diagnostic-safe";

  const diagnosticTitle = isHighPriority
    ? "Atención: Prioridad Alta"
    : isMediumPriority
      ? "Aviso: Programar compra"
      : "Nivel de stock saludable";

  const differenceTextColor = isHighPriority
    ? "tabular-nums text-[#EF4444]"
    : isMediumPriority
      ? "tabular-nums text-[#F59E0B]"
      : hasDeficit
        ? "tabular-nums text-[#F59E0B]"
        : "tabular-nums text-[#10B981]";

  return (
    <aside className="prediction-ai-card bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="ai-card-header">
        <div>
          <span className="ai-badge-pill">
            <i className={dotSemaphoreClass} /> GUÍA DE DECISIÓN
          </span>
          <h2 className="detail-title text-[#17233D]">
            ¿Cuánto conviene comprar?
          </h2>
        </div>
        <StatusBadge status={prediction.prioridad} />
      </div>

      <div className="ai-metrics-stack">
        <div className="ai-metric-row">
          <span>Tenemos hoy en almacén</span>
          <strong className="font-mono tabular-nums text-[#17233D]">
            {formatNumber(availableStock)} {supply.unidad}
          </strong>
        </div>

        <div className="ai-metric-row">
          <span>Se usará en {horizon} días</span>
          <strong className="font-mono tabular-nums text-[#17233D]">
            {formatNumber(projectedDemand)} {supply.unidad}
          </strong>
        </div>

        <div className="ai-metric-row ai-deficit-row">
          <span>Balance a {horizon} días</span>
          <strong className={differenceTextColor}>
            {hasDeficit
              ? `Faltarán ${formatNumber(deficitAmount)} ${supply.unidad}`
              : `Alcanza (+${formatNumber(rawDifference)} ${supply.unidad})`}
          </strong>
        </div>

        <div className="ai-metric-row">
          <span>Cantidad sugerida a pedir</span>
          <strong className="font-mono tabular-nums text-[#0F52BA]">
            {formatNumber(suggestedOrderQty)} {supply.unidad}
          </strong>
        </div>

        <div className="ai-metric-row">
          <span>Proveedor</span>
          <strong>{supplierName}</strong>
        </div>
      </div>

      <div className={diagnosticBoxClass}>
        <div className="diagnostic-header">
          <strong>{diagnosticTitle}</strong>
          <StatusBadge status={prediction.prioridad} />
        </div>
        <p>{recommendationText}</p>
      </div>

      <div className="ai-card-actions">
        <button
          type="button"
          className="btn-primary w-full bg-[#0F52BA]"
          onClick={() => {
            onCreatePurchaseOrder(supply, suggestedOrderQty);
            navigate(
              `/app/movements?insumo_id=${supply.id}&type=ENTRADA&quantity=${suggestedOrderQty}`,
            );
          }}
        >
          Anotar compra ({formatNumber(suggestedOrderQty)} {supply.unidad}) →
        </button>
      </div>
    </aside>
  );
}
