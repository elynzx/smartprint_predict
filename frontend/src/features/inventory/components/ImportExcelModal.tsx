import { FormEvent, useEffect, useState } from "react";
import { Modal } from "../../../components/ui/Modal";
import { useAuth } from "../../auth/hooks/useAuth";
import { importInventoryExcel } from "../services/inventoryService";
import type { ImportExcelResponse } from "../types";

export interface ImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported: (result: ImportExcelResponse) => Promise<void> | void;
}

export function ImportExcelModal({
  isOpen,
  onClose,
  onImported,
}: ImportExcelModalProps) {
  const { token } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    setSelectedFile(null);
    setIsUploading(false);
    setErrorMessage("");
    setSuccessMessage("");
  }, [isOpen]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    if (!selectedFile) {
      setErrorMessage("Seleccione un archivo Excel (.xlsx, .xls) o CSV (.csv).");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setIsUploading(true);

    try {
      const response = await importInventoryExcel(token, selectedFile);
      setSuccessMessage(response.message);
      await onImported(response);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo importar el archivo seleccionado.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Importar Excel de Insumos">
      <form onSubmit={handleSubmit}>
        <div className="selected-supply-summary">
          <div>
            <strong>Columnas requeridas en el archivo:</strong>
            <div className="font-mono text-[#75819A]" style={{ fontSize: 12, marginTop: 4 }}>
              Nombre · Categoria · Unidad · Stock_Actual · Stock_Minimo · Costo_Unitario_PEN · Proveedor
            </div>
          </div>
        </div>

        <label>
          Archivo Excel o CSV (.xlsx, .xls, .csv)
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setSelectedFile(file);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            required
          />
        </label>

        {selectedFile && (
          <small className="muted text-[#75819A]">
            Archivo listo: <strong>{selectedFile.name}</strong>
          </small>
        )}

        {errorMessage && (
          <div className="error" role="alert">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            className="preview-diagnostic-box diagnostic-safe bg-[#E9FBF5] text-[#10B981]"
            role="status"
          >
            {successMessage}
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={isUploading}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn-primary bg-[#0F52BA]"
            disabled={!selectedFile || isUploading}
          >
            {isUploading ? "Importando..." : "↑ Cargar archivo"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
