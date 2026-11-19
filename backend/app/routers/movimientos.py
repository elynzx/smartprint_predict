import math
from datetime import datetime, timezone
from decimal import Decimal
from io import BytesIO
from typing import Annotated, Optional

import pandas as pd
from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from sqlalchemy import desc, func, select
from sqlalchemy.orm import joinedload

from app.core.deps import DbSession, require_roles
from app.models.insumo import Insumo
from app.models.movimiento import Movimiento, TipoMovimientoEnum
from app.models.usuario import Usuario
from app.schemas.movimientos import MovimientoCreate

router = APIRouter(prefix="/api/movimientos", tags=["movimientos"])


def _find_column(
    column_map: dict[str, str], candidates: list[str]
) -> str | None:
    for candidate in candidates:
        if candidate.lower() in column_map:
            return column_map[candidate.lower()]
    return None


@router.get("")
def list_movimientos(
    db: DbSession,
    _: Annotated[
        Usuario, Depends(require_roles(["administrador", "trabajador"]))
    ],
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=200)] = 10,
    insumo_id: Annotated[Optional[int], Query()] = None,
    tipo: Annotated[Optional[str], Query()] = None,
) -> dict[str, object]:
    filters = []
    if insumo_id is not None:
        filters.append(Movimiento.insumo_id == insumo_id)

    if tipo is not None and tipo.strip():
        normalized_tipo = tipo.strip().upper()
        if normalized_tipo == TipoMovimientoEnum.ENTRADA.value:
            filters.append(Movimiento.tipo == TipoMovimientoEnum.ENTRADA)
        elif normalized_tipo == TipoMovimientoEnum.SALIDA.value:
            filters.append(Movimiento.tipo == TipoMovimientoEnum.SALIDA)

    count_stmt = select(func.count(Movimiento.id))
    if filters:
        count_stmt = count_stmt.where(*filters)
    total_records = int(db.scalar(count_stmt) or 0)

    offset = (page - 1) * limit
    statement = (
        select(Movimiento)
        .options(joinedload(Movimiento.insumo), joinedload(Movimiento.usuario))
        .order_by(desc(Movimiento.fecha_operacion), desc(Movimiento.id))
        .offset(offset)
        .limit(limit)
    )
    if filters:
        statement = statement.where(*filters)

    movimientos = db.scalars(statement).all()
    items = [
        {
            "id": mov.id,
            "insumo_id": mov.insumo_id,
            "insumo_nombre": (
                mov.insumo.nombre
                if mov.insumo
                else f"Insumo #{mov.insumo_id}"
            ),
            "unidad": mov.insumo.unidad if mov.insumo else "",
            "tipo": (
                mov.tipo.value
                if hasattr(mov.tipo, "value")
                else str(mov.tipo)
            ),
            "cantidad": float(mov.cantidad),
            "motivo": mov.motivo,
            "proveedor": mov.proveedor,
            "documento_referencia": mov.documento_referencia,
            "observaciones": mov.observaciones,
            "fecha_operacion": mov.fecha_operacion.isoformat(),
            "usuario_id": mov.usuario_id,
            "usuario_nombre": (
                mov.usuario.nombre if mov.usuario else "Operador"
            ),
        }
        for mov in movimientos
    ]

    total_pages = math.ceil(total_records / limit) if limit > 0 else 0

    return {
        "items": items,
        "total": total_records,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
    }


@router.post("")
def create_movimiento(
    payload: MovimientoCreate,
    db: DbSession,
    current_user: Annotated[
        Usuario, Depends(require_roles(["administrador", "trabajador"]))
    ],
) -> dict[str, object]:
    insumo = db.scalar(
        select(Insumo).where(Insumo.id == payload.insumo_id).with_for_update()
    )
    if insumo is None or not insumo.activo:
        raise HTTPException(status_code=404, detail="Insumo no encontrado.")
    if (
        payload.tipo is TipoMovimientoEnum.SALIDA
        and payload.cantidad > insumo.stock_actual
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Stock insuficiente. Stock actual: {insumo.stock_actual}, "
                f"solicitado: {payload.cantidad}."
            ),
        )

    delta = (
        payload.cantidad
        if payload.tipo is TipoMovimientoEnum.ENTRADA
        else -payload.cantidad
    )
    insumo.stock_actual += delta
    movimiento = Movimiento(**payload.model_dump(), usuario_id=current_user.id)
    db.add(movimiento)
    db.commit()
    db.refresh(movimiento)
    return {
        "id": movimiento.id,
        "insumo_id": movimiento.insumo_id,
        "tipo": (
            movimiento.tipo.value
            if hasattr(movimiento.tipo, "value")
            else str(movimiento.tipo)
        ),
        "cantidad": float(movimiento.cantidad),
        "saldo_resultante": float(insumo.stock_actual),
        "fecha_operacion": movimiento.fecha_operacion.isoformat(),
        "usuario_id": movimiento.usuario_id,
    }


@router.post("/importar-excel", status_code=status.HTTP_200_OK)
async def import_movimientos_excel(
    db: DbSession,
    current_user: Annotated[
        Usuario, Depends(require_roles(["administrador", "trabajador"]))
    ],
    file: UploadFile = File(...),
) -> dict[str, object]:
    filename = (file.filename or "").lower()
    if not filename.endswith((".xlsx", ".xls", ".csv")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato no soportado. Suba un archivo .xlsx, .xls o .csv.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El archivo seleccionado está vacío.",
        )

    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(BytesIO(raw_bytes))
        else:
            df = pd.read_excel(BytesIO(raw_bytes))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"No se pudo leer el archivo: {exc}",
        ) from exc

    column_map = {str(col).strip().lower(): str(col) for col in df.columns}

    col_insumo_id = _find_column(column_map, ["insumo_id", "id_insumo"])
    col_insumo_nombre = _find_column(
        column_map, ["insumo_nombre", "nombre_insumo", "nombre", "insumo"]
    )
    col_tipo = _find_column(column_map, ["tipo", "tipo_movimiento"])
    col_cantidad = _find_column(column_map, ["cantidad"])
    col_motivo = _find_column(column_map, ["motivo"])
    col_doc_ref = _find_column(
        column_map, ["documento_referencia", "referencia", "documento"]
    )
    col_proveedor = _find_column(
        column_map, ["proveedor", "proveedor_o_destino", "destino"]
    )
    col_observaciones = _find_column(
        column_map, ["observaciones", "observacion", "notas"]
    )
    col_fecha = _find_column(column_map, ["fecha_operacion", "fecha"])

    missing: list[str] = []
    if not col_insumo_id and not col_insumo_nombre:
        missing.append("Insumo_ID (o Insumo_Nombre)")
    if not col_tipo:
        missing.append("Tipo (o Tipo_Movimiento)")
    if not col_cantidad:
        missing.append("Cantidad")
    if not col_motivo:
        missing.append("Motivo")

    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Faltan columnas obligatorias en el archivo: "
                + ", ".join(missing)
            ),
        )

    entradas_count = 0
    salidas_count = 0
    imported_items: list[dict[str, object]] = []

    try:
        for row_idx, row in df.iterrows():
            excel_row_num = int(row_idx) + 2

            insumo: Insumo | None = None
            if col_insumo_nombre and not pd.isna(row[col_insumo_nombre]):
                raw_name = str(row[col_insumo_nombre]).strip()
                if raw_name:
                    insumo = db.scalar(
                        select(Insumo)
                        .where(
                            Insumo.activo.is_(True),
                            func.lower(Insumo.nombre) == raw_name.lower(),
                        )
                        .with_for_update()
                    )

            if (
                insumo is None
                and col_insumo_id
                and not pd.isna(row[col_insumo_id])
            ):
                try:
                    parsed_id = int(float(row[col_insumo_id]))
                    insumo = db.scalar(
                        select(Insumo)
                        .where(
                            Insumo.id == parsed_id,
                            Insumo.activo.is_(True),
                        )
                        .with_for_update()
                    )
                except (ValueError, TypeError):
                    insumo = None

            if insumo is None:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Fila {excel_row_num}: Insumo no encontrado en el catálogo activo."
                    ),
                )

            raw_tipo = (
                str(row[col_tipo]).strip().upper()
                if col_tipo and not pd.isna(row[col_tipo])
                else ""
            )
            if raw_tipo not in {"ENTRADA", "SALIDA"}:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Fila {excel_row_num} ({insumo.nombre}): El tipo de movimiento "
                        f"debe ser ENTRADA o SALIDA (recibido: '{raw_tipo}')."
                    ),
                )
            tipo_enum = (
                TipoMovimientoEnum.ENTRADA
                if raw_tipo == "ENTRADA"
                else TipoMovimientoEnum.SALIDA
            )

            try:
                cantidad_val = Decimal(
                    str(float(row[col_cantidad]))  # type: ignore[index]
                )
            except (ValueError, TypeError) as exc:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Fila {excel_row_num} ({insumo.nombre}): Cantidad inválida."
                    ),
                ) from exc

            if cantidad_val <= 0:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Fila {excel_row_num} ({insumo.nombre}): La cantidad debe ser mayor a cero."
                    ),
                )

            if (
                tipo_enum is TipoMovimientoEnum.SALIDA
                and cantidad_val > insumo.stock_actual
            ):
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Fila {excel_row_num} ({insumo.nombre}): Stock insuficiente para SALIDA. "
                        f"Stock actual: {float(insumo.stock_actual)}, solicitado: {float(cantidad_val)}."
                    ),
                )

            motivo_val = (
                str(row[col_motivo]).strip()
                if col_motivo and not pd.isna(row[col_motivo])
                else ""
            )
            if not motivo_val:
                motivo_val = (
                    "Ingreso importado desde Excel"
                    if tipo_enum is TipoMovimientoEnum.ENTRADA
                    else "Salida importada desde Excel"
                )

            doc_ref_val = (
                str(row[col_doc_ref]).strip()
                if col_doc_ref
                and not pd.isna(row[col_doc_ref])
                and str(row[col_doc_ref]).strip()
                else None
            )
            proveedor_val = (
                str(row[col_proveedor]).strip()
                if col_proveedor
                and not pd.isna(row[col_proveedor])
                and str(row[col_proveedor]).strip()
                else None
            )
            obs_val = (
                str(row[col_observaciones]).strip()
                if col_observaciones
                and not pd.isna(row[col_observaciones])
                and str(row[col_observaciones]).strip()
                else None
            )

            fecha_op = datetime.now(timezone.utc)
            if col_fecha and not pd.isna(row[col_fecha]):
                try:
                    parsed_dt = pd.to_datetime(row[col_fecha])
                    if parsed_dt.tzinfo is None:
                        fecha_op = parsed_dt.to_pydatetime().replace(
                            tzinfo=timezone.utc
                        )
                    else:
                        fecha_op = parsed_dt.to_pydatetime()
                except Exception:
                    fecha_op = datetime.now(timezone.utc)

            if tipo_enum is TipoMovimientoEnum.ENTRADA:
                insumo.stock_actual += cantidad_val
                entradas_count += 1
            else:
                insumo.stock_actual -= cantidad_val
                salidas_count += 1

            mov = Movimiento(
                insumo_id=insumo.id,
                tipo=tipo_enum,
                cantidad=cantidad_val,
                motivo=motivo_val,
                proveedor=proveedor_val,
                documento_referencia=doc_ref_val,
                observaciones=obs_val,
                fecha_operacion=fecha_op,
                usuario_id=current_user.id,
            )
            db.add(insumo)
            db.add(mov)
            db.flush()

            imported_items.append(
                {
                    "id": mov.id,
                    "insumo_id": insumo.id,
                    "insumo_nombre": insumo.nombre,
                    "tipo": tipo_enum.value,
                    "cantidad": float(cantidad_val),
                    "saldo_resultante": float(insumo.stock_actual),
                }
            )

        db.commit()
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error al procesar los movimientos del archivo: {exc}",
        ) from exc

    total_imported = entradas_count + salidas_count
    return {
        "message": (
            f"Importación exitosa: {total_imported} movimientos registrados "
            f"({entradas_count} entradas, {salidas_count} salidas)."
        ),
        "total_importados": total_imported,
        "entradas": entradas_count,
        "salidas": salidas_count,
        "items": imported_items,
    }
