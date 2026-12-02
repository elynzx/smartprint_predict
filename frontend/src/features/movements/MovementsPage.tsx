import {
  ArrowLeft,
  ClipboardEdit,
  History,
  Upload,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { formatNumber } from "../inventory/services/inventoryService";
import { ImportMovementsExcelModal } from "./components/ImportMovementsExcelModal";
import { MovementForm } from "./components/MovementForm";
import { MovementPreviewCard } from "./components/MovementPreviewCard";
import { MovementsPagination } from "./components/MovementsPagination";
import { useKardexMovement } from "./hooks/useKardexMovement";
import type { ImportMovementsExcelResponse, MovementType } from "./types";

type MovementsSubpage = "register" | "history";

function formatOperationDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const HISTORY_FILTERS: Array<{ value: "" | MovementType; label: string }> = [
  { value: "", label: "Todos" },
  { value: "ENTRADA", label: "Entradas (Compras)" },
  { value: "SALIDA", label: "Salidas (Taller)" },
];

export function MovementsPage() {
  const [searchParams] = useSearchParams();
  const {
    supplies,
    movements,
    page,
    limit,
    totalRecords,
    totalPages,
    isLoadingMovements,
    selectedSupply,
    movementType,
    quantityInput,
    parsedQuantity,
    isPositiveQuantity,
    reason,
    referenceDocument,
    supplier,
    observations,
    estimatedStock,
    isInvalidSalida,
    isSubmitDisabled,
    isLoadingSupplies,
    isSubmitting,
    errorMessage,
    toastMessage,
    warningMessage,
    setPage,
    historyTypeFilter,
    handleHistoryTypeFilterChange,
    setMovementType,
    setQuantityInput,
    setReason,
    setReferenceDocument,
    setSupplier,
    setObservations,
    handleSelectSupply,
    handleSubmitMovement,
    resetFormFields,
    showToast,
    reloadMovementsAndSupplies,
  } = useKardexMovement();

  const [activeSubpage, setActiveSubpage] = useState<MovementsSubpage>(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "history") return "history";
    return "register";
  });
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const hasPrefill =
      Boolean(searchParams.get("insumo_id")) ||
      Boolean(searchParams.get("type")) ||
      Boolean(searchParams.get("quantity"));
    if (hasPrefill) {
      setActiveSubpage("register");
    } else if (searchParams.get("tab") === "history") {
      setActiveSubpage("history");
    }
  }, [searchParams]);

  async function handleMovementsImported(result: ImportMovementsExcelResponse) {
    await reloadMovementsAndSupplies();
    setActiveSubpage("history");
    showToast(result.message);
  }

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
          <h1 className="text-[#17233D]">Entradas y Salidas</h1>
          <p className="muted text-[#64748B]">
            {activeSubpage === "register"
              ? "Anote ingresos de compras o salidas de material al taller."
              : "Revise el historial completo de movimientos registrados."}
          </p>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="toolbar-group">
          <span className="toolbar-label">Seleccionar vista</span>
          <nav
            className="subpage-tabs"
            role="tablist"
            aria-label="Secciones de movimientos"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSubpage === "register"}
              className={
                activeSubpage === "register"
                  ? "subpage-tab active"
                  : "subpage-tab"
              }
              onClick={() => setActiveSubpage("register")}
            >
              <ClipboardEdit size={17} aria-hidden="true" />
              <span>Registrar movimiento</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSubpage === "history"}
              className={
                activeSubpage === "history"
                  ? "subpage-tab active"
                  : "subpage-tab"
              }
              onClick={() => setActiveSubpage("history")}
            >
              <History size={17} aria-hidden="true" />
              <span>Historial de movimientos</span>
              <span className="subpage-tab-count tabular-nums">
                {totalRecords}
              </span>
            </button>
          </nav>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Acciones</span>
          <div className="toolbar-actions-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setIsImportModalOpen(true)}
            >
              <Upload size={16} aria-hidden="true" />
              <span>Importar Excel</span>
            </button>
            <Link to="/app/inventory" className="btn-secondary link-btn">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Volver al inventario</span>
            </Link>
          </div>
        </div>
      </div>

      {isLoadingSupplies ? (
        <LoadingSpinner label="Cargando catálogo de insumos y Kardex..." />
      ) : activeSubpage === "register" ? (
        <div className="movements-two-col-layout">
          <MovementForm
            supplies={supplies}
            selectedSupply={selectedSupply}
            movementType={movementType}
            quantityInput={quantityInput}
            reason={reason}
            referenceDocument={referenceDocument}
            supplier={supplier}
            observations={observations}
            isInvalidSalida={isInvalidSalida}
            isSubmitDisabled={isSubmitDisabled}
            isSubmitting={isSubmitting}
            warningMessage={warningMessage}
            errorMessage={errorMessage}
            onMovementTypeChange={setMovementType}
            onSelectSupply={handleSelectSupply}
            onQuantityChange={setQuantityInput}
            onReasonChange={setReason}
            onReferenceDocumentChange={setReferenceDocument}
            onSupplierChange={setSupplier}
            onObservationsChange={setObservations}
            onSubmit={handleSubmitMovement}
            onReset={resetFormFields}
          />

          <MovementPreviewCard
            supply={selectedSupply}
            movementType={movementType}
            quantity={parsedQuantity}
            isPositiveQuantity={isPositiveQuantity}
            estimatedStock={estimatedStock}
            isInvalidSalida={isInvalidSalida}
          />
        </div>
      ) : (
        <section className="inventory-table-panel bg-white border border-[#E8EDF5] rounded-[12px]">
          <div className="kardex-history-header">
            <div>
              <h2 className="detail-title text-[#17233D]">
                Historial de Movimientos
              </h2>
            </div>

            <div className="toolbar-group">
              <span className="toolbar-label">Filtrar por tipo</span>
              <div
                className="inventory-category-pills"
                role="group"
                aria-label="Filtrar movimientos por tipo"
              >
                {HISTORY_FILTERS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={historyTypeFilter === option.value}
                    className={
                      historyTypeFilter === option.value
                        ? "category-pill active"
                        : "category-pill"
                    }
                    onClick={() => handleHistoryTypeFilterChange(option.value)}
                  >
                    {option.value === "ENTRADA" && (
                      <i className="status-dot dot-good" />
                    )}
                    {option.value === "SALIDA" && (
                      <i className="status-dot dot-warning" />
                    )}
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isLoadingMovements ? (
            <LoadingSpinner label="Cargando movimientos..." />
          ) : movements.length === 0 ? (
            <div className="availability-empty">
              No existen movimientos registrados para este filtro.
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Insumo</th>
                      <th className="num-col">Cantidad</th>
                      <th>Referencia / Motivo</th>
                      <th>Operador</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((record) => {
                      const isEntry = record.tipo === "ENTRADA";
                      return (
                        <tr key={record.id} className="inventory-row">
                          <td className="tabular-nums text-[#64748B]">
                            {formatOperationDate(record.fecha_operacion)}
                          </td>
                          <td>
                            <span
                              className={
                                isEntry
                                  ? "status good bg-[#E9FBF5] text-[#10B981]"
                                  : "status warning bg-[#FFF8E7] text-[#F59E0B]"
                              }
                            >
                              <i
                                className={
                                  isEntry
                                    ? "status-dot dot-good"
                                    : "status-dot dot-warning"
                                }
                              />
                              {record.tipo}
                            </span>
                          </td>
                          <td>
                            <strong className="insumo-row-name text-[#17233D]">
                              {record.insumo_nombre}
                            </strong>
                          </td>
                          <td
                            className={
                              isEntry
                                ? "num-col tabular-nums text-[#10B981]"
                                : "num-col tabular-nums text-[#EF4444]"
                            }
                          >
                            <strong>
                              {isEntry ? "+" : "-"}
                              {formatNumber(record.cantidad)}
                            </strong>{" "}
                            <span className="unit-label">{record.unidad}</span>
                          </td>
                          <td>
                            {record.documento_referencia && (
                              <span className="detail-code tabular-nums">
                                {record.documento_referencia}
                              </span>
                            )}{" "}
                            <span>{record.motivo}</span>
                          </td>
                          <td className="text-[#64748B]">
                            {record.usuario_nombre}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <MovementsPagination
                page={page}
                limit={limit}
                total={totalRecords}
                totalPages={totalPages}
                isLoading={isLoadingMovements}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}

      <ImportMovementsExcelModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImported={handleMovementsImported}
      />
    </div>
  );
}
