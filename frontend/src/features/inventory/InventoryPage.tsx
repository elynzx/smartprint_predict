import { useState } from "react";
import { RoleEnum } from "../../types";
import { useAuth } from "../auth/hooks/useAuth";
import { ImportExcelModal } from "./components/ImportExcelModal";
import { InsumoFormModal } from "./components/InsumoFormModal";
import { InventoryTable } from "./components/InventoryTable";
import { MovementModal } from "./components/MovementModal";
import { useInsumos } from "./hooks/useInsumos";
import type {
  ImportExcelResponse,
  MovementType,
  SupplyItem,
} from "./types";

export function InventoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === RoleEnum.ADMIN;
  const {
    supplies,
    filteredSupplies,
    selectedSupply,
    categories,
    searchQuery,
    categoryFilter,
    isLoading,
    error,
    toastMessage,
    setSelectedSupply,
    setSearchQuery,
    setCategoryFilter,
    reloadSupplies,
    handleExportCsv,
    notifyToast,
  } = useInsumos();

  const [formModalMode, setFormModalMode] = useState<"create" | "edit" | null>(
    null,
  );
  const [isMovementModalOpen, setIsMovementModalOpen] =
    useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  async function handleSupplySaved(saved: SupplyItem, mode: "create" | "edit") {
    await reloadSupplies(saved.id);
    notifyToast(
      mode === "create"
        ? `Insumo "${saved.nombre}" registrado exitosamente.`
        : `Insumo "${saved.nombre}" actualizado correctamente.`,
    );
  }

  async function handleMovementCreated(type: MovementType, supplyName: string) {
    await reloadSupplies(selectedSupply?.id);
    notifyToast(
      `${type === "ENTRADA" ? "Entrada" : "Salida"} de "${supplyName}" registrada en Kardex.`,
    );
  }

  async function handleExcelImported(result: ImportExcelResponse) {
    const firstImportedId = result.items?.[0]?.id ?? selectedSupply?.id;
    await reloadSupplies(firstImportedId);
    notifyToast(result.message);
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
          <h1 className="text-[#17233D]">Inventario</h1>
          <p className="muted text-[#75819A]">
            Seleccione un material para ver su detalle o registrar movimientos.
          </p>
        </div>
        <div className="inventory-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIsImportModalOpen(true)}
          >
            <span aria-hidden="true">↑</span> Importar Excel
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void handleExportCsv()}
          >
            <span aria-hidden="true">↓</span> Exportar Excel
          </button>
          {isAdmin && (
            <button
              type="button"
              className="btn-primary bg-[#0F52BA]"
              onClick={() => setFormModalMode("create")}
            >
              <span aria-hidden="true">+</span> Nuevo insumo
            </button>
          )}
        </div>
      </header>

      {error && <div className="error">{error}</div>}

      <InventoryTable
        supplies={filteredSupplies}
        selectedSupply={selectedSupply}
        categories={categories}
        searchQuery={searchQuery}
        categoryFilter={categoryFilter}
        isLoading={isLoading}
        canEdit={isAdmin}
        onSearchChange={setSearchQuery}
        onCategoryChange={setCategoryFilter}
        onSelectSupply={setSelectedSupply}
        onOpenEdit={(supply) => {
          setSelectedSupply(supply);
          setFormModalMode("edit");
        }}
        onOpenMovement={(supply) => {
          setSelectedSupply(supply);
          setIsMovementModalOpen(true);
        }}
      />

      <InsumoFormModal
        isOpen={formModalMode !== null}
        mode={formModalMode ?? "create"}
        supply={selectedSupply}
        onClose={() => setFormModalMode(null)}
        onSaved={handleSupplySaved}
      />

      <MovementModal
        isOpen={isMovementModalOpen}
        supply={selectedSupply}
        supplies={supplies}
        onSelectSupply={setSelectedSupply}
        onClose={() => setIsMovementModalOpen(false)}
        onMovementCreated={handleMovementCreated}
      />

      <ImportExcelModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImported={handleExcelImported}
      />
    </div>
  );
}
