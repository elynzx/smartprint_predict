import { useEffect, useMemo, useState } from "react";
import { formatNumber } from "../../inventory/services/inventoryService";
import type { PredictionResponse } from "../../predictions/types";
import { buildEightWeekTrend } from "../services/dashboardService";
import type { PrioritySupplyItem, WeeklyTrendPoint } from "../types";

export interface MainTrendChartProps {
  data?: WeeklyTrendPoint[];
  weeklyPredictionTotal: number;
  referenceSupply?: PrioritySupplyItem | null;
  prediction?: PredictionResponse | null;
  isLoadingPrediction?: boolean;
}

export function MainTrendChart({
  data,
  weeklyPredictionTotal,
  referenceSupply,
  prediction,
  isLoadingPrediction = false,
}: MainTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    setHoveredIndex(null);
  }, [referenceSupply?.id]);

  const points = useMemo<WeeklyTrendPoint[]>(() => {
    if (
      prediction &&
      prediction.tasa_consumo_diaria > 0 &&
      (prediction.historico_chart_data.length > 0 ||
        prediction.estimacion_chart_data.length > 0)
    ) {
      const merged = new Map<
        string,
        { week: string; real: number | null; projected: number | null }
      >();

      for (const item of prediction.historico_chart_data) {
        merged.set(item.label, {
          week: item.label,
          real: item.historico,
          projected: item.estimacion,
        });
      }
      for (const item of prediction.estimacion_chart_data) {
        const existing = merged.get(item.label);
        if (existing) {
          existing.projected = item.estimacion;
        } else {
          merged.set(item.label, {
            week: item.label,
            real: item.historico,
            projected: item.estimacion,
          });
        }
      }

      const list = Array.from(merged.values());
      if (list.length > 0) {
        return list.map((entry) => ({
          week: entry.week,
          realConsumption: entry.real,
          projectedConsumption: entry.projected ?? entry.real ?? 0,
        }));
      }
    }

    if (referenceSupply) {
      const weeklyBase = Math.max(
        4,
        Math.round(Math.max(referenceSupply.stock_minimo, 12) * 0.28),
      );
      return buildEightWeekTrend(weeklyBase);
    }

    return data && data.length > 0
      ? data
      : buildEightWeekTrend(weeklyPredictionTotal);
  }, [prediction, referenceSupply, data, weeklyPredictionTotal]);

  const allValues = points.flatMap((point) =>
    point.realConsumption !== null
      ? [point.realConsumption, point.projectedConsumption]
      : [point.projectedConsumption],
  );
  const maxValue = Math.max(...allValues, 5) * 1.18;
  const minValue = Math.max(0, Math.min(...allValues) * 0.72);
  const range = Math.max(1, maxValue - minValue);

  const chartWidth = 760;
  const chartHeight = 185;
  const padLeft = 44;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 32;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;

  function toX(index: number): number {
    if (points.length <= 1) return padLeft;
    return padLeft + (index / (points.length - 1)) * innerWidth;
  }

  function toY(value: number): number {
    return padTop + innerHeight - ((value - minValue) / range) * innerHeight;
  }

  const realCoordinates = points
    .map((point, index) =>
      point.realConsumption !== null
        ? { x: toX(index), y: toY(point.realConsumption), index, point }
        : null,
    )
    .filter(
      (
        entry,
      ): entry is {
        x: number;
        y: number;
        index: number;
        point: WeeklyTrendPoint;
      } => entry !== null,
    );

  const projectedCoordinates = points.map((point, index) => ({
    x: toX(index),
    y: toY(point.projectedConsumption),
    index,
    point,
  }));

  const realPolyline = realCoordinates
    .map((coord) => `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`)
    .join(" ");

  const projectedPolyline = projectedCoordinates
    .map((coord) => `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    realCoordinates.length > 1
      ? `M ${realCoordinates[0].x},${padTop + innerHeight} ` +
        realCoordinates.map((c) => `L ${c.x},${c.y}`).join(" ") +
        ` L ${realCoordinates[realCoordinates.length - 1].x},${padTop + innerHeight} Z`
      : "";

  const activePoint =
    hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  const hasThirtyDayProjection = Boolean(
    referenceSupply &&
      prediction &&
      prediction.insumo_id === referenceSupply.id &&
      prediction.tasa_consumo_diaria > 0 &&
      prediction.consumo_estimado_30d > 0 &&
      (prediction.historico_chart_data.length > 0 ||
        prediction.estimacion_chart_data.length > 0),
  );
  const unitLabel = referenceSupply?.unidad ?? "unidades";
  const supplyTitle = referenceSupply?.nombre ?? "Material seleccionado";

  return (
    <section className="dashboard-chart-card bg-white border border-[#E8EDF5] rounded-[12px]">
      <div className="dashboard-card-header">
        <div>
          <h2 className="detail-title text-[#17233D]">
            Consumo: {supplyTitle}
          </h2>
          <small className="muted text-[#75819A]">
            {isLoadingPrediction
              ? "Actualizando proyección..."
              : "Consumo histórico y estimado del material seleccionado."}
          </small>
        </div>

        <div className="prediction-chart-legend">
          <span>
            <i className="chart-line-real" /> Uso real
          </span>
          <span>
            <i className="chart-line-forecast" /> Consumo estimado
            {hasThirtyDayProjection ? " · 30 días" : ""}
          </span>
        </div>
      </div>

      <div className="recharts-wrapper">
        <svg
          className="main-trend-svg"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          aria-label="Gráfico de ritmo de uso semanal en el taller"
        >
          <defs>
            <linearGradient id="realAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F52BA" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0F52BA" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
            const y = padTop + step * innerHeight;
            const labelValue = Math.round(maxValue - step * range);
            return (
              <g key={step}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#E8EDF5"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#75819A"
                  fontSize="11"
                >
                  {labelValue}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#realAreaGradient)" />}

          <polyline
            fill="none"
            stroke="#00A4E4"
            strokeWidth="2.8"
            strokeDasharray="6 4"
            points={projectedPolyline}
          />

          {realPolyline && (
            <polyline
              fill="none"
              stroke="#0F52BA"
              strokeWidth="3"
              points={realPolyline}
            />
          )}

          {projectedCoordinates.map(({ x, y, index, point }) => (
            <g
              key={point.week}
              className="chart-point-group"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <title>
                {point.week}:{" "}
                {point.realConsumption !== null
                  ? `Consumo real ${formatNumber(point.realConsumption)} ${unitLabel}; `
                  : ""}
                Consumo estimado {formatNumber(point.projectedConsumption)}{" "}
                {unitLabel}
              </title>
              <circle
                cx={x}
                cy={y}
                r={hoveredIndex === index ? 6 : 4}
                fill="#00A4E4"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {point.realConsumption !== null && (
                <circle
                  cx={x}
                  cy={toY(point.realConsumption)}
                  r={hoveredIndex === index ? 6 : 4.5}
                  fill="#0F52BA"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              )}
              <text
                x={x}
                y={chartHeight - 12}
                textAnchor="middle"
                fill="#75819A"
                fontSize="11.5"
                fontWeight={hoveredIndex === index ? "700" : "500"}
              >
                {point.week}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {activePoint && (
        <div className="trend-summary-bar">
          <span>
            Período: <strong>{activePoint.week}</strong>
          </span>
          <span className="tabular-nums">
            Uso real:{" "}
            <strong className="text-[#0F52BA]">
              {activePoint.realConsumption !== null
                ? `${formatNumber(activePoint.realConsumption)} ${unitLabel}`
                : "Próximo período"}
            </strong>
          </span>
          <span className="tabular-nums">
            Consumo estimado:{" "}
            <strong className="text-[#00A4E4]">
              {formatNumber(activePoint.projectedConsumption)} {unitLabel}
            </strong>
          </span>
        </div>
      )}
    </section>
  );
}
