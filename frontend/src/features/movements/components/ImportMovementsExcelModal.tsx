import { FormEvent, useEffect, useState } from "react";
import { Modal } from "../../../components/ui/Modal";
import { useAuth } from "../../auth/hooks/useAuth";
import { importMovementsExcel } from "../services/movementService";
import type { ImportMovementsExcelResponse } from "../types";

export interface ImportMovementsExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported: (result: ImportMovementsExcelResponse) => Promise<void> | void;
}

export function ImportMovementsExcelModal({
  isOpen,
  onClose,
  onImported,
}: ImportMovementsExcelModalProps) {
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
    if (!selectedFile) {
      setErrorMessage("Seleccione un archivo Excel (.xlsx, .xls) o CSV (.csv).");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setIsUploading(true);

    try {
      const response = await importMovementsExcel(selectedFile, token);
      setSuccessMessage(response.message);
      await onImported(response);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo importar el archivo de movimientos.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar Movimientos desde Excel"
    >
      <form onSubmit={handleSubmit}>
        <div className="selected-supply-summary">
          <div>
            <strong>Columnas esperadas:</strong>
            <div
              className="font-mono text-[#75819A]"
              style={{ fontSize: 12, marginTop: 4 }}
            >
              Insumo_ID (o Insumo_Nombre) · Tipo_Movimiento · Cantidad · Motivo
              · Documento_Referencia · Proveedor_o_Destino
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
            {isUploading ? "Importando..." : "↑ Cargar movimientos"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
