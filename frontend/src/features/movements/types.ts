export type MovementType = "ENTRADA" | "SALIDA";

export interface MovementRequest {
  insumo_id: number;
  tipo: MovementType;
  cantidad: number;
  motivo: string;
  documento_referencia?: string;
  observaciones?: string;
  proveedor?: string;
  fecha_operacion?: string;
}

export interface MovementResponse {
  id: number;
  insumo_id: number;
  tipo: MovementType;
  cantidad: number;
  saldo_resultante: number;
  fecha_operacion: string;
  usuario_id: number;
}

export interface MovementHistoryItem {
  id: number;
  insumo_id: number;
  insumo_nombre: string;
  unidad: string;
  tipo: MovementType;
  cantidad: number;
  motivo: string;
  proveedor?: string | null;
  documento_referencia?: string | null;
  observaciones?: string | null;
  fecha_operacion: string;
  usuario_id: number;
  usuario_nombre: string;
}

export interface PaginatedMovementsResponse {
  items: MovementHistoryItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface MovementsQueryParams {
  page?: number;
  limit?: number;
  insumo_id?: number;
  tipo?: MovementType | string;
}

export interface ImportedMovementItem {
  id: number;
  insumo_id: number;
  insumo_nombre: string;
  tipo: MovementType;
  cantidad: number;
  saldo_resultante: number;
}

export interface ImportMovementsExcelResponse {
  message: string;
  total_importados: number;
  entradas: number;
  salidas: number;
  items: ImportedMovementItem[];
}
