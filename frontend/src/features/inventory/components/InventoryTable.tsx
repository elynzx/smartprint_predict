import { ArrowLeftRight, Pencil, Search } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { LoadingSpinner } from "../../../components/ui/LoadingSpinner";
import { Pagination } from "../../../components/ui/Pagination";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import {
  formatCurrency,
  formatNumber,
  formatSupplyCode,
  getReferentialSupplier,
  getSupplyStatus,
} from "../services/inventoryService";
import type { SupplyItem, SupplyStatus } from "../types";
import { InventoryRow } from "./InventoryRow";

const INVENTORY_PAGE_SIZE = 7;

export interface InventoryTableProps {
  supplies: SupplyItem[];
  selectedSupply: SupplyItem | null;
  categories: string[];
  searchQuery: string;
  categoryFilter: string;
  isLoading: boolean;
  canEdit: boolean;
  toolbarActions?: ReactNode;
  onSearchChange: (query: string) => void;
  onCategoryChange: (category: string) => void;
  onSelectSupply: (supply: SupplyItem) => void;
  onOpenEdit: (supply: SupplyItem) => void;
  onOpenMovement: (supply: SupplyItem) => void;
}

function getProgressBarClass(status: SupplyStatus): string {
  if (status === "Crítico") return "progress-fill fill-critical bg-[#EF4444]";
  if (status === "En Riesgo") return "progress-fill fill-warning bg-[#F59E0B]";
  return "progress-fill fill-good bg-[#10B981]";
}

export function InventoryTable({
  supplies,
  selectedSupply,
  categories,
  searchQuery,
  categoryFilter,
  isLoading,
  canEdit,
  toolbarActions,
  onSearchChange,
  onCategoryChange,
  onSelectSupply,
  onOpenEdit,
  onOpenMovement,
}: InventoryTableProps) {
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, categoryFilter, supplies.length]);

  const startIdx = (page - 1) * INVENTORY_PAGE_SIZE;
  const paginatedSupplies = supplies.slice(
    startIdx,
    startIdx + INVENTORY_PAGE_SIZE,
  );

  const detailStatus = selectedSupply
    ? getSupplyStatus(selectedSupply.stock_actual, selectedSupply.stock_minimo)
    : null;

  const availabilityPercentage = selectedSupply
    ? selectedSupply.stock_minimo > 0
      ? Math.round(
          (selectedSupply.stock_actual / selectedSupply.stock_minimo) * 100,
        )
      : 100
    : 0;

  const progressBarWidth = Math.max(0, Math.min(100, availabilityPercentage));
  const stockDeficit =
    selectedSupply && selectedSupply.stock_actual < selectedSupply.stock_minimo
      ? Math.max(0, selectedSupply.stock_minimo - selectedSupply.stock_actual)
      : 0;

  return (
    <>
      <div className="page-toolbar">
        <div className="toolbar-group inventory-search-group">
          <span className="toolbar-label">Buscar material</span>
          <div className="inventory-search-wrapper">
            <Search
              size={16}
              className="search-input-icon"
              aria-hidden="true"
            />
            <input
              type="search"
              className="availability-search-input with-left-icon"
              placeholder="Nombre o código..."
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              aria-label="Buscar material por nombre o código"
            />
          </div>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Filtrar por categoría</span>
          <div
            className="inventory-category-pills"
            role="group"
            aria-label="Filtrar por categoría"
          >
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={categoryFilter === category}
                className={
                  categoryFilter === category
                    ? "category-pill active"
                    : "category-pill"
                }
                onClick={() => onCategoryChange(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {toolbarActions && (
          <div className="toolbar-group">
            <span className="toolbar-label">Acciones</span>
            <div className="toolbar-actions-row">{toolbarActions}</div>
          </div>
        )}
      </div>

      <div className="inventory-layout grid grid-cols-4 gap-6">
        <div className="inventory-table-panel col-span-3 bg-white border border-[#E8EDF5] rounded-[12px]">
          {isLoading ? (
            <LoadingSpinner label="Cargando catálogo de insumos..." />
          ) : supplies.length === 0 ? (
            <div className="availability-empty">
              No se encontraron insumos con los criterios seleccionados.
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Insumo / Categoría</th>
                      <th className="num-col">Stock Actual</th>
                      <th className="num-col">Stock Mínimo</th>
                      <th className="num-col">Costo Unit.</th>
                      <th>Estado</th>
                      <th className="num-col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedSupplies.map((supply) => (
                      <InventoryRow
                        key={supply.id}
                        supply={supply}
                        isSelected={selectedSupply?.id === supply.id}
                        canEdit={canEdit}
                        onSelect={onSelectSupply}
                        onOpenMovement={onOpenMovement}
                        onOpenEdit={onOpenEdit}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                pageSize={INVENTORY_PAGE_SIZE}
                totalItems={supplies.length}
                onPageChange={setPage}
              />
            </>
          )}
        </div>

        <aside className="inventory-detail-card col-span-1 bg-white border border-[#E8EDF5] rounded-[12px]">
          {selectedSupply && detailStatus ? (
            <>
              <div className="detail-card-header">
                <div className="min-w-0">
                  <span className="detail-code tabular-nums">
                    {formatSupplyCode(selectedSupply.id)}
                  </span>
                  <h2 className="detail-title text-[#17233D]">
                    {selectedSupply.nombre}
                  </h2>
                </div>
                <StatusBadge status={detailStatus} />
              </div>

              <div className="detail-meta-list">
                <div className="detail-meta-row">
                  <span>Categoría</span>
                  <strong>{selectedSupply.categoria}</strong>
                </div>
                <div className="detail-meta-row">
                  <span>Proveedor</span>
                  <strong>
                    {selectedSupply.proveedor ??
                      selectedSupply.proveedor_referencial ??
                      getReferentialSupplier(selectedSupply.categoria)}
                  </strong>
                </div>
                <div className="detail-meta-row">
                  <span>Unidad</span>
                  <strong>{selectedSupply.unidad}</strong>
                </div>
                <div className="detail-meta-row">
                  <span>Costo unitario</span>
                  <strong className="tabular-nums">
                    {formatCurrency(selectedSupply.costo_unitario)}
                  </strong>
                </div>
              </div>

              <div className="detail-stock-box">
                <div className="detail-stock-metrics">
                  <div>
                    <span className="metric-label">Stock actual</span>
                    <strong className="metric-value tabular-nums text-[#17233D]">
                      {formatNumber(selectedSupply.stock_actual)}{" "}
                      <small>{selectedSupply.unidad}</small>
                    </strong>
                  </div>
                  <div>
                    <span className="metric-label">Stock mínimo</span>
                    <strong className="metric-value tabular-nums text-[#64748B]">
                      {formatNumber(selectedSupply.stock_minimo)}{" "}
                      <small>{selectedSupply.unidad}</small>
                    </strong>
                  </div>
                </div>

                <div className="detail-progress-section">
                  <div className="detail-progress-labels">
                    <span>Nivel frente al mínimo</span>
                    <strong className="tabular-nums">
                      {availabilityPercentage}%
                    </strong>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-valuenow={availabilityPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={getProgressBarClass(detailStatus)}
                      style={{ width: `${progressBarWidth}%` }}
                    />
                  </div>
                </div>
              </div>

              <div
                className={
                  detailStatus === "Crítico"
                    ? "preview-diagnostic-box diagnostic-danger"
                    : detailStatus === "En Riesgo"
                      ? "preview-diagnostic-box diagnostic-warning"
                      : "preview-diagnostic-box diagnostic-safe"
                }
              >
                <div className="diagnostic-header">
                  <strong>
                    {detailStatus === "Crítico"
                      ? "Atención: Estado Crítico"
                      : detailStatus === "En Riesgo"
                        ? "Aviso: Bajo el mínimo"
                        : "Nivel de stock saludable"}
                  </strong>
                  <StatusBadge status={detailStatus} />
                </div>
                <p>
                  {stockDeficit > 0 ? (
                    <>
                      Falta reponer{" "}
                      <strong className="tabular-nums">
                        {formatNumber(stockDeficit)} {selectedSupply.unidad}
                      </strong>{" "}
                      para llegar al mínimo de{" "}
                      <span className="tabular-nums">
                        {formatNumber(selectedSupply.stock_minimo)}{" "}
                        {selectedSupply.unidad}
                      </span>
                      .
                    </>
                  ) : (
                    <>
                      Disponible por encima del mínimo recomendado (
                      <span className="tabular-nums">
                        {formatNumber(selectedSupply.stock_minimo)}{" "}
                        {selectedSupply.unidad}
                      </span>
                      ).
                    </>
                  )}
                </p>
              </div>

              <div className="detail-card-actions">
                <button
                  type="button"
                  className="btn-secondary w-full"
                  onClick={() => onOpenMovement(selectedSupply)}
                >
                  <ArrowLeftRight size={17} aria-hidden="true" />
                  <span>Registrar movimiento</span>
                </button>
                {canEdit && (
                  <button
                    type="button"
                    className="btn-outline-primary"
                    onClick={() => onOpenEdit(selectedSupply)}
                  >
                    <Pencil size={16} aria-hidden="true" />
                    <span>Editar datos</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="detail-empty">
              Seleccione un material de la tabla para ver su detalle.
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
