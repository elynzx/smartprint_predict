import { formatNumber } from "../../inventory/services/inventoryService";
import type { PredictionHorizon, PredictionResponse } from "../types";

export interface PredictionMetricsProps {
  prediction: PredictionResponse;
  unit: string;
  horizon: PredictionHorizon;
  currentStock?: number;
}

export function PredictionMetrics({
  prediction,
  unit,
  horizon,
}: PredictionMetricsProps) {
  const monthlyConsumption = Math.round(prediction.tasa_consumo_diaria * 30);
  const rawEstimated =
    prediction.consumo_estimado ?? prediction.consumo_estimado_30d ?? 0;
  const estimatedConsumption = Math.round(rawEstimated);

  const coverageDisplay =
    prediction.dias_cobertura !== null
      ? `${prediction.dias_cobertura} días`
      : "Sin salidas";

  const isHigh = prediction.prioridad === "Alta";
  const isMedium = prediction.prioridad === "Media";

  const priorityTagClass = isHigh
    ? "kpi-tag tag-red"
    : isMedium
      ? "kpi-tag tag-amber"
      : "kpi-tag tag-green";

  const priorityValueClass = isHigh
    ? "kpi-value font-mono tabular-nums text-[#EF4444]"
    : isMedium
      ? "kpi-value font-mono tabular-nums text-[#F59E0B]"
      : "kpi-value font-mono tabular-nums text-[#10B981]";

  const urgencyWord = isHigh
    ? "Comprar hoy"
    : isMedium
      ? "Esta semana"
      : "Sin urgencia";

  return (
    <div className="kpi-grid">
      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Uso mensual</span>
          <span className="kpi-tag tag-blue">Promedio</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#17233D]">
          {formatNumber(monthlyConsumption)}{" "}
          <span className="unit-label">{unit}</span>
        </strong>
        <small className="muted text-[#75819A]">
          ~{prediction.tasa_consumo_diaria.toFixed(1)} {unit} por día
        </small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Uso en {horizon} días</span>
          <span className="kpi-tag tag-cyan">Estimado</span>
        </div>
        <strong className="kpi-value font-mono tabular-nums text-[#00A4E4]">
          {formatNumber(estimatedConsumption)}{" "}
          <span className="unit-label">{unit}</span>
        </strong>
        <small className="muted text-[#75819A]">
          Necesario para {horizon} días
        </small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Alcanza para</span>
          <span className={priorityTagClass}>
            Prioridad {prediction.prioridad}
          </span>
        </div>
        <strong className={priorityValueClass}>{coverageDisplay}</strong>
        <small className="muted text-[#75819A]">Con el stock actual</small>
      </article>

      <article className="kpi-card bg-white border border-[#E8EDF5] rounded-[12px]">
        <div className="kpi-card-top">
          <span className="metric-label">Decisión</span>
          <span className={priorityTagClass}>Sugerencia</span>
        </div>
        <strong className={priorityValueClass}>{urgencyWord}</strong>
        <small className="muted text-[#75819A]">
          {isHigh
            ? "Reponer de inmediato"
            : isMedium
              ? "Programar pedido"
              : "Stock suficiente"}
        </small>
      </article>
    </div>
  );
}
