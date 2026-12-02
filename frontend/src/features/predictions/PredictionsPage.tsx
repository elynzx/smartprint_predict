import { Link } from "react-router-dom";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  formatNumber,
  formatSupplyCode,
} from "../inventory/services/inventoryService";
import { PredictionAiCard } from "./components/PredictionAiCard";
import { PredictionChart } from "./components/PredictionChart";
import { PredictionMetrics } from "./components/PredictionMetrics";
import {
  INSUFFICIENT_CONSUMPTION_MESSAGE,
  usePredictions,
} from "./hooks/usePredictions";
import type { PredictionHorizon } from "./types";

const HORIZON_OPTIONS: { value: PredictionHorizon; label: string }[] = [
  { value: 30, label: "Para 1 mes (30 días)" },
  { value: 60, label: "Para 2 meses (60 días)" },
  { value: 90, label: "Para 3 meses (90 días)" },
];

export function PredictionsPage() {
  const {
    supplies,
    selectedSupply,
    horizon,
    prediction,
    loading,
    error,
    hasInsufficientData,
    toastMessage,
    setSelectedSupplyId,
    setHorizon,
    notifyToast,
  } = usePredictions();

  return (
    <div className="inventory-view">
      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <span className="toast-dot" />
          <span>{toastMessage}</span>
        </div>
      )}

      <header className="inventory-header">
        <div>
          <h1 className="text-[#17233D]">Planificación de Compras</h1>
          <p className="muted text-[#75819A]">
            Calcule cuánto material necesitará comprar según el consumo real del
            taller.
          </p>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="toolbar-group toolbar-group-grow">
          <label
            htmlFor="prediction-supply-select"
            className="toolbar-label"
            style={{ margin: 0 }}
          >
            Seleccionar material a revisar
          </label>
          <select
            id="prediction-supply-select"
            className="movimiento-select prediction-supply-select"
            value={selectedSupply?.id ?? ""}
            onChange={(event) =>
              setSelectedSupplyId(Number(event.target.value))
            }
          >
            {supplies.map((supply) => (
              <option key={supply.id} value={supply.id}>
                {formatSupplyCode(supply.id)} — {supply.nombre} (Existencia:{" "}
                {formatNumber(supply.stock_actual)} {supply.unidad})
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Calcular compra para el período</span>
          <div
            className="inventory-category-pills"
            role="group"
            aria-label="Elegir para cuánto tiempo calcular la compra"
          >
            {HORIZON_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={horizon === option.value}
                className={
                  horizon === option.value
                    ? "category-pill active"
                    : "category-pill"
                }
                onClick={() => setHorizon(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Calculando cuánto material se necesitará comprar, por favor espere..." />
      ) : hasInsufficientData || !selectedSupply || !prediction ? (
        <section
          className="prediction-insufficient-card bg-[#FFF8E7] border border-[#FDE68A] rounded-[12px]"
          role="status"
        >
          <div className="insufficient-card-badge bg-[#E9F1FF] text-[#0F52BA]">
            AVISO AMIGABLE DEL SISTEMA
          </div>
          <h2 className="detail-title text-[#17233D]">
            {selectedSupply
              ? `${selectedSupply.nombre} (${formatSupplyCode(selectedSupply.id)})`
              : "Material aún sin uso registrado"}
          </h2>
          <p className="insufficient-card-text text-[#17233D]">
            {INSUFFICIENT_CONSUMPTION_MESSAGE}
          </p>
          {error && error !== INSUFFICIENT_CONSUMPTION_MESSAGE && (
            <small className="muted text-[#75819A]">
              Nota del sistema: {error}
            </small>
          )}
          {selectedSupply && (
            <div className="insufficient-card-actions">
              <Link
                to={`/app/movements?insumo_id=${selectedSupply.id}`}
                className="btn-primary bg-[#0F52BA] link-btn"
              >
                Ir a anotar una salida de almacén →
              </Link>
            </div>
          )}
        </section>
      ) : (
        <>
          <PredictionMetrics
            prediction={prediction}
            unit={selectedSupply.unidad}
            horizon={horizon}
            currentStock={selectedSupply.stock_actual}
          />

          <div className="prediction-workspace-grid">
            <PredictionChart
              prediction={prediction}
              unit={selectedSupply.unidad}
              horizon={horizon}
              error={error}
            />

            <PredictionAiCard
              supply={selectedSupply}
              prediction={prediction}
              horizon={horizon}
              onCreatePurchaseOrder={(supply, suggestedQty) => {
                notifyToast(
                  `Lista la sugerencia de compra para "${supply.nombre}" (${suggestedQty} ${supply.unidad}).`,
                );
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
