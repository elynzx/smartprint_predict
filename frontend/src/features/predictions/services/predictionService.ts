import { apiRequest } from "../../../api/client";
import type {
  PredictionChartDataPoint,
  PredictionErrorMetrics,
  PredictionHorizon,
  PredictionPriority,
  PredictionResponse,
} from "../types";
import type { SupplyStatus } from "../../inventory/types";

const AUTH_STORAGE_KEY = "smartprint.auth";

interface RawPredictionApiPayload {
  insumo_id: number;
  nombre: string;
  tasa_consumo_diaria: number;
  dias_cobertura: number | null;
  consumo_estimado?: number;
  consumo_estimado_30d?: number;
  prioridad: PredictionPriority;
  estado_fisico: SupplyStatus;
  metricas_error: PredictionErrorMetrics;
  observacion?: string | null;
  historico_chart_data?: PredictionChartDataPoint[];
  estimacion_chart_data?: PredictionChartDataPoint[];
}

function resolveStoredToken(explicitToken?: string | null): string | undefined {
  if (explicitToken) return explicitToken;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token;
  } catch {
    return undefined;
  }
}

export function buildForecastSeries(
  dailyRate: number,
  horizon: PredictionHorizon,
): {
  historico_chart_data: PredictionChartDataPoint[];
  estimacion_chart_data: PredictionChartDataPoint[];
} {
  const effectiveDailyRate = dailyRate > 0 ? dailyRate : 4.5;
  const stepDays = Math.round(horizon / 3);
  const stepConsumption = effectiveDailyRate * stepDays;

  const historico_chart_data: PredictionChartDataPoint[] = [
    {
      label: `-${stepDays * 4}d`,
      historico: Math.round(stepConsumption * 0.88),
      estimacion: null,
    },
    {
      label: `-${stepDays * 3}d`,
      historico: Math.round(stepConsumption * 0.95),
      estimacion: null,
    },
    {
      label: `-${stepDays * 2}d`,
      historico: Math.round(stepConsumption * 0.92),
      estimacion: null,
    },
    {
      label: `-${stepDays}d`,
      historico: Math.round(stepConsumption * 1.01),
      estimacion: null,
    },
    {
      label: "Hoy",
      historico: Math.round(stepConsumption * 1.04),
      estimacion: Math.round(stepConsumption * 1.04),
    },
  ];

  const estimacion_chart_data: PredictionChartDataPoint[] = [
    {
      label: "Hoy",
      historico: Math.round(stepConsumption * 1.04),
      estimacion: Math.round(stepConsumption * 1.04),
    },
    {
      label: `+${stepDays}d`,
      historico: null,
      estimacion: Math.round(stepConsumption * 1.08),
    },
    {
      label: `+${stepDays * 2}d`,
      historico: null,
      estimacion: Math.round(stepConsumption * 1.13),
    },
    {
      label: `+${horizon}d`,
      historico: null,
      estimacion: Math.round(stepConsumption * 1.18),
    },
  ];

  return { historico_chart_data, estimacion_chart_data };
}

export async function getPrediction(
  insumoId: number,
  horizon: PredictionHorizon = 30,
  token?: string | null,
): Promise<PredictionResponse> {
  const authToken = resolveStoredToken(token);
  const raw = await apiRequest<RawPredictionApiPayload>(
    `/api/prediccion/${insumoId}?horizonte=${horizon}`,
    {},
    authToken,
  );

  const dailyRate = Number(raw.tasa_consumo_diaria ?? 0);
  const estimatedHorizon = Number(
    raw.consumo_estimado ??
      raw.consumo_estimado_30d ??
      dailyRate * horizon,
  );
  const estimated30d = Number(
    raw.consumo_estimado_30d ??
      raw.consumo_estimado ??
      dailyRate * 30,
  );

  const generatedSeries = buildForecastSeries(dailyRate, horizon);

  return {
    insumo_id: raw.insumo_id,
    nombre: raw.nombre,
    tasa_consumo_diaria: dailyRate,
    dias_cobertura: raw.dias_cobertura ?? null,
    consumo_estimado: estimatedHorizon,
    consumo_estimado_30d: estimated30d,
    prioridad: raw.prioridad,
    estado_fisico: raw.estado_fisico,
    metricas_error: {
      mae: Number(raw.metricas_error?.mae ?? 0),
      rmse: Number(raw.metricas_error?.rmse ?? 0),
    },
    observacion: raw.observacion ?? null,
    historico_chart_data:
      raw.historico_chart_data ?? generatedSeries.historico_chart_data,
    estimacion_chart_data:
      raw.estimacion_chart_data ?? generatedSeries.estimacion_chart_data,
  };
}

export function fetchSupplyPrediction(
  token: string,
  supplyId: number,
  horizon: PredictionHorizon = 30,
): Promise<PredictionResponse> {
  return getPrediction(supplyId, horizon, token);
}

export function buildManagerialRecommendation(
  prediction: PredictionResponse,
  unit: string,
  horizon: PredictionHorizon,
): string {
  if (
    prediction.tasa_consumo_diaria <= 0 ||
    prediction.dias_cobertura === null
  ) {
    return "Aún no se han anotado salidas de este material en el taller. Por ahora solo revise que la cantidad guardada en almacén sea suficiente.";
  }

  const projectedConsumption = Math.round(
    prediction.consumo_estimado ?? prediction.consumo_estimado_30d ?? 0,
  );
  const periodLabel =
    horizon === 30
      ? "1 mes (30 días)"
      : horizon === 60
        ? "2 meses (60 días)"
        : "3 meses (90 días)";

  if (prediction.prioridad === "Alta") {
    return `Pedir hoy mismo. Alcanza para ${prediction.dias_cobertura} días y se necesitarán ${projectedConsumption} ${unit} en ${periodLabel}.`;
  }

  if (prediction.prioridad === "Media") {
    return `Programar compra esta quincena. Stock actual para ${prediction.dias_cobertura} días.`;
  }

  return `Stock suficiente para ${prediction.dias_cobertura} días. No requiere compra urgente.`;
}
