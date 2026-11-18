import { StatusBadge } from "../../../components/ui/StatusBadge";
import {
  formatNumber,
  formatSupplyCode,
  getSupplyStatus,
} from "../../inventory/services/inventoryService";
import type { SupplyItem } from "../../inventory/types";
import type { MovementType } from "../types";

export interface MovementPreviewCardProps {
  supply: SupplyItem | null;
  movementType: MovementType;
  quantity: number;
  isPositiveQuantity: boolean;
  estimatedStock: number;
  isInvalidSalida: boolean;
}

export function MovementPreviewCard({
  supply,
  movementType,
  quantity,
  isPositiveQuantity,
  estimatedStock,
  isInvalidSalida,
}: MovementPreviewCardProps) {
  if (!supply) {
    return (
      <aside className="movement-preview-column bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="detail-empty">
          Seleccione un material para ver cómo quedará el stock.
        </div>
      </aside>
    );
  }

  const currentStatus = getSupplyStatus(
    supply.stock_actual,
    supply.stock_minimo,
  );
  const projectedStatus = isInvalidSalida
    ? "Crítico"
    : getSupplyStatus(Math.max(0, estimatedStock), supply.stock_minimo);

  const deltaAmount = isPositiveQuantity ? quantity : 0;

  const isProjectedCritical =
    isInvalidSalida || projectedStatus === "Crítico";
  const isProjectedWarning =
    !isInvalidSalida && projectedStatus === "En Riesgo";

  const projectedColorClass = isProjectedCritical
    ? "text-[#EF4444]"
    : isProjectedWarning
      ? "text-[#F59E0B]"
      : "text-[#10B981]";

  const diagnosticBoxClass = isProjectedCritical
    ? "preview-diagnostic-box diagnostic-danger bg-[#FFF0F0] text-[#EF4444] border border-[#FECACA]"
    : isProjectedWarning
      ? "preview-diagnostic-box diagnostic-warning bg-[#FFF8E7] text-[#F59E0B] border border-[#FDE68A]"
      : "preview-diagnostic-box diagnostic-safe bg-[#E9FBF5] text-[#10B981] border border-[#A7F3D0]";

  const diagnosticTitle = isInvalidSalida
    ? "Cantidad mayor al stock"
    : projectedStatus === "Crítico"
      ? "Atención: Quedará en estado Crítico"
      : projectedStatus === "En Riesgo"
        ? "Aviso: Quedará por debajo del mínimo"
        : "Nivel de stock saludable";

  const diagnosticDescription = isInvalidSalida
    ? "Ingrese una cantidad menor o igual al stock disponible."
    : projectedStatus === "Crítico"
      ? `Quedarán ${formatNumber(estimatedStock)} ${supply.unidad} (muy por debajo del mínimo de ${formatNumber(supply.stock_minimo)} ${supply.unidad}).`
      : projectedStatus === "En Riesgo"
        ? `Quedarán ${formatNumber(estimatedStock)} ${supply.unidad} (el mínimo recomendado es ${formatNumber(supply.stock_minimo)} ${supply.unidad}).`
        : `Quedarán ${formatNumber(estimatedStock)} ${supply.unidad} disponibles (supera el mínimo de ${formatNumber(supply.stock_minimo)} ${supply.unidad}).`;

  return (
    <aside className="movement-preview-column bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="detail-card-header">
        <div>
          <span className="detail-code font-mono tabular-nums">
            {formatSupplyCode(supply.id)}
          </span>
          <h2 className="detail-title text-[#17233D]">{supply.nombre}</h2>
          <small className="muted text-[#75819A]">
            {supply.categoria} · Mínimo recomendado:{" "}
            <span className="font-mono tabular-nums">
              {formatNumber(supply.stock_minimo)} {supply.unidad}
            </span>
          </small>
        </div>
        <StatusBadge status={currentStatus} />
      </div>

      <div className="preview-flow-card">
        <span className="metric-label">Vista previa del saldo</span>
        <div className="preview-flow-numbers font-mono tabular-nums">
          <div className="flow-step">
            <small>Hay ahora</small>
            <strong className="text-[#17233D]">
              {formatNumber(supply.stock_actual)}
            </strong>
          </div>

          <span
            className={`flow-arrow ${projectedColorClass}`}
            aria-hidden="true"
          >
            ➔
          </span>

          <div className="flow-step">
            <small>Quedará en</small>
            <strong className={projectedColorClass}>
              {formatNumber(estimatedStock)}
            </strong>
          </div>
        </div>

        <p className="flow-summary-line font-mono tabular-nums">
          {formatNumber(supply.stock_actual)} ➔ {formatNumber(estimatedStock)}{" "}
          {supply.unidad} ({movementType === "ENTRADA" ? "+" : "-"}
          {formatNumber(deltaAmount)} {supply.unidad})
        </p>
      </div>

      <div className={diagnosticBoxClass}>
        <div className="diagnostic-header">
          <strong>{diagnosticTitle}</strong>
          <StatusBadge status={projectedStatus} />
        </div>
        <p>{diagnosticDescription}</p>
      </div>
    </aside>
  );
}
