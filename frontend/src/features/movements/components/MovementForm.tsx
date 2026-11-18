import { FormEvent } from "react";
import {
  formatNumber,
  formatSupplyCode,
} from "../../inventory/services/inventoryService";
import type { SupplyItem } from "../../inventory/types";
import type { MovementType } from "../types";

export interface MovementFormProps {
  supplies: SupplyItem[];
  selectedSupply: SupplyItem | null;
  movementType: MovementType;
  quantityInput: string;
  reason: string;
  referenceDocument: string;
  supplier: string;
  observations: string;
  isInvalidSalida: boolean;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  warningMessage: string;
  errorMessage: string;
  onMovementTypeChange: (type: MovementType) => void;
  onSelectSupply: (supplyId: number) => void;
  onQuantityChange: (value: string) => void;
  onReasonChange: (value: string) => void;
  onReferenceDocumentChange: (value: string) => void;
  onSupplierChange: (value: string) => void;
  onObservationsChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onReset: () => void;
}

export function MovementForm({
  supplies,
  selectedSupply,
  movementType,
  quantityInput,
  reason,
  referenceDocument,
  supplier,
  observations,
  isInvalidSalida,
  isSubmitDisabled,
  isSubmitting,
  warningMessage,
  errorMessage,
  onMovementTypeChange,
  onSelectSupply,
  onQuantityChange,
  onReasonChange,
  onReferenceDocumentChange,
  onSupplierChange,
  onObservationsChange,
  onSubmit,
  onReset,
}: MovementFormProps) {
  const unitLabel = selectedSupply?.unidad ?? "unidades";

  return (
    <section className="movement-form-column bg-white border border-[#E8EDF5] rounded-[12px]">
      <div
        className="movimiento-tabs"
        role="tablist"
        aria-label="Selector de tipo de movimiento"
      >
        <button
          type="button"
          role="tab"
          aria-selected={movementType === "ENTRADA"}
          className={
            movementType === "ENTRADA"
              ? "movimiento-tab active-entrada"
              : "movimiento-tab"
          }
          onClick={() => onMovementTypeChange("ENTRADA")}
        >
          <span className="status-dot dot-good" />
          Entrada (Compra)
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={movementType === "SALIDA"}
          className={
            movementType === "SALIDA"
              ? "movimiento-tab active-salida"
              : "movimiento-tab"
          }
          onClick={() => onMovementTypeChange("SALIDA")}
        >
          <span className="status-dot dot-warning" />
          Salida (Uso en taller)
        </button>
      </div>

      <form className="movement-form-body" onSubmit={onSubmit}>
        <div className="modal-row-2">
          <label>
            Material
            <select
              className="movimiento-select"
              value={selectedSupply?.id ?? ""}
              onChange={(event) => onSelectSupply(Number(event.target.value))}
              required
            >
              {supplies.map((supply) => (
                <option key={supply.id} value={supply.id}>
                  {formatSupplyCode(supply.id)} — {supply.nombre} (
                  {formatNumber(supply.stock_actual)} {supply.unidad})
                </option>
              ))}
            </select>
          </label>

          <label>
            Cantidad ({unitLabel})
            <input
              type="number"
              min="0.01"
              step="any"
              placeholder="Ej. 50"
              className={
                isInvalidSalida
                  ? "font-mono tabular-nums input-error border-[#EF4444] bg-[#FFF0F0] text-[#EF4444]"
                  : "font-mono tabular-nums"
              }
              value={quantityInput}
              onChange={(event) => onQuantityChange(event.target.value)}
              aria-invalid={isInvalidSalida}
              required
            />
          </label>
        </div>

        {isInvalidSalida && (
          <div
            className="error bg-[#FFF0F0] text-[#EF4444] border border-[#FECACA]"
            role="alert"
          >
            <strong>Stock insuficiente:</strong> {warningMessage} (Disponible:{" "}
            <span className="font-mono tabular-nums">
              {formatNumber(selectedSupply?.stock_actual ?? 0)} {unitLabel}
            </span>
            ).
          </div>
        )}

        <div className="modal-row-2">
          <label>
            Guía u Orden (Opcional)
            <input
              type="text"
              placeholder={
                movementType === "ENTRADA" ? "Ej. OC-045" : "Ej. OT-4820"
              }
              value={referenceDocument}
              onChange={(event) =>
                onReferenceDocumentChange(event.target.value)
              }
            />
          </label>

          <label>
            {movementType === "ENTRADA" ? "Proveedor" : "Destino"}
            <input
              type="text"
              placeholder={
                movementType === "ENTRADA"
                  ? "Ej. Papelera Andina S.A."
                  : "Taller de Producción"
              }
              value={
                movementType === "ENTRADA"
                  ? supplier
                  : supplier || "Taller de Producción"
              }
              onChange={(event) => onSupplierChange(event.target.value)}
              disabled={movementType === "SALIDA"}
            />
          </label>
        </div>

        <label>
          Motivo
          <input
            type="text"
            placeholder="Ej. Impresión de afiches"
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            required
          />
        </label>

        <label>
          Nota adicional (Opcional)
          <input
            type="text"
            placeholder="Opcional..."
            value={observations}
            onChange={(event) => onObservationsChange(event.target.value)}
          />
        </label>

        {errorMessage && (
          <div
            className="error bg-[#FFF0F0] text-[#EF4444] border border-[#FECACA]"
            role="alert"
          >
            {errorMessage}
          </div>
        )}

        <div className="movement-form-actions">
          <button type="button" className="btn-secondary" onClick={onReset}>
            Limpiar
          </button>
          <button
            type="submit"
            className="btn-primary bg-[#0F52BA]"
            disabled={isSubmitDisabled}
          >
            {isSubmitting ? "Guardando..." : "Registrar movimiento"}
          </button>
        </div>
      </form>
    </section>
  );
}
