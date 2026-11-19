from decimal import Decimal
from io import BytesIO
from typing import Annotated

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select

from app.core.deps import DbSession, require_roles
from app.models.insumo import Insumo
from app.models.usuario import Usuario
from app.schemas.insumos import InsumoCreate, InsumoResponse, InsumoUpdate

router = APIRouter(prefix="/api/insumos", tags=["insumos"])

_SUPPLIER_OVERRIDES: dict[int, str] = {}
_INSUMO_MODEL_COLUMNS = {
    "nombre",
    "unidad",
    "stock_actual",
    "stock_minimo",
    "costo_unitario",
    "categoria",
}
_REQUIRED_EXCEL_COLUMNS = [
    "Nombre",
    "Categoria",
    "Unidad",
    "Stock_Actual",
    "Stock_Minimo",
    "Costo_Unitario_PEN",
]


def _attach_supplier(insumo: Insumo) -> Insumo:
    supplier = _SUPPLIER_OVERRIDES.get(insumo.id)
    setattr(insumo, "proveedor", supplier)
    setattr(insumo, "proveedor_referencial", supplier)
    return insumo


@router.get("")
def list_insumos(
    db: DbSession,
    _: Annotated[
        Usuario, Depends(require_roles(["administrador", "trabajador"]))
    ],
) -> list[InsumoResponse]:
    items = db.scalars(select(Insumo).where(Insumo.activo.is_(True))).all()
    return [_attach_supplier(item) for item in items]


@router.post("", response_model=InsumoResponse, status_code=status.HTTP_201_CREATED)
def create_insumo(
    payload: InsumoCreate,
    db: DbSession,
    _: Annotated[Usuario, Depends(require_roles(["administrador"]))],
) -> Insumo:
    raw_data = payload.model_dump()
    supplier = raw_data.get("proveedor") or raw_data.get("proveedor_referencial")
    orm_data = {
        key: value
        for key, value in raw_data.items()
        if key in _INSUMO_MODEL_COLUMNS
    }
    insumo = Insumo(**orm_data)
    db.add(insumo)
    db.commit()
    db.refresh(insumo)
    if supplier:
        _SUPPLIER_OVERRIDES[insumo.id] = str(supplier).strip()
    return _attach_supplier(insumo)


@router.patch("/{insumo_id}", response_model=InsumoResponse)
def update_insumo(
    insumo_id: int,
    payload: InsumoUpdate,
    db: DbSession,
    _: Annotated[Usuario, Depends(require_roles(["administrador"]))],
) -> Insumo:
    insumo = db.get(Insumo, insumo_id)
    if insumo is None or not insumo.activo:
        raise HTTPException(status_code=404, detail="Insumo no encontrado.")
    updates = payload.model_dump(exclude_unset=True)
    supplier = updates.get("proveedor") or updates.get("proveedor_referencial")
    for field, value in updates.items():
        if field in _INSUMO_MODEL_COLUMNS:
            setattr(insumo, field, value)
    db.commit()
    db.refresh(insumo)
    if supplier is not None and str(supplier).strip():
        _SUPPLIER_OVERRIDES[insumo.id] = str(supplier).strip()
    return _attach_supplier(insumo)


@router.post("/importar-excel", status_code=status.HTTP_200_OK)
async def import_insumos_excel(
    db: DbSession,
    _: Annotated[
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

    column_map = {str(col).strip(): str(col) for col in df.columns}
    missing_columns = [
        req for req in _REQUIRED_EXCEL_COLUMNS if req not in column_map
    ]
    if missing_columns:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Faltan columnas obligatorias en el archivo: "
                + ", ".join(missing_columns)
            ),
        )

    created_count = 0
    updated_count = 0
    processed_items: list[dict[str, object]] = []

    for _, row in df.iterrows():
        raw_name = row[column_map["Nombre"]]
        if pd.isna(raw_name) or not str(raw_name).strip():
            continue

        nombre = str(raw_name).strip()
        categoria = str(row[column_map["Categoria"]] or "Otros").strip()
        unidad = str(row[column_map["Unidad"]] or "unidades").strip()

        try:
            stock_actual = max(
                Decimal("0"),
                Decimal(str(float(row[column_map["Stock_Actual"]]))),
            )
            stock_minimo = max(
                Decimal("0"),
                Decimal(str(float(row[column_map["Stock_Minimo"]]))),
            )
            costo_unitario = max(
                Decimal("0"),
                Decimal(str(float(row[column_map["Costo_Unitario_PEN"]]))),
            )
        except (ValueError, TypeError) as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Valores numéricos inválidos para el insumo '{nombre}'.",
            ) from exc

        proveedor_val: str | None = None
        if "Proveedor" in column_map and not pd.isna(
            row[column_map["Proveedor"]]
        ):
            trimmed_prov = str(row[column_map["Proveedor"]]).strip()
            if trimmed_prov:
                proveedor_val = trimmed_prov

        existing = db.scalar(
            select(Insumo).where(
                func.lower(Insumo.nombre) == nombre.lower()
            )
        )

        if existing is not None:
            existing.categoria = categoria
            existing.unidad = unidad
            existing.stock_actual = stock_actual
            existing.stock_minimo = stock_minimo
            existing.costo_unitario = costo_unitario
            existing.activo = True
            db.add(existing)
            db.flush()
            if proveedor_val:
                _SUPPLIER_OVERRIDES[existing.id] = proveedor_val
            updated_count += 1
            target_insumo = existing
        else:
            new_insumo = Insumo(
                nombre=nombre,
                categoria=categoria,
                unidad=unidad,
                stock_actual=stock_actual,
                stock_minimo=stock_minimo,
                costo_unitario=costo_unitario,
                activo=True,
            )
            db.add(new_insumo)
            db.flush()
            if proveedor_val:
                _SUPPLIER_OVERRIDES[new_insumo.id] = proveedor_val
            created_count += 1
            target_insumo = new_insumo

        processed_items.append(
            {
                "id": target_insumo.id,
                "nombre": target_insumo.nombre,
                "categoria": target_insumo.categoria,
                "unidad": target_insumo.unidad,
                "stock_actual": float(target_insumo.stock_actual),
                "stock_minimo": float(target_insumo.stock_minimo),
                "costo_unitario": float(target_insumo.costo_unitario),
                "proveedor": _SUPPLIER_OVERRIDES.get(target_insumo.id),
            }
        )

    db.commit()

    return {
        "message": (
            f"Importación exitosa: {created_count} nuevos y "
            f"{updated_count} actualizados."
        ),
        "creados": created_count,
        "actualizados": updated_count,
        "total_procesados": created_count + updated_count,
        "items": processed_items,
    }
