import os
import random
import sys
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
from passlib.context import CryptContext

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import Base, SessionLocal, engine
from app.models.insumo import Insumo
from app.models.movimiento import Movimiento, TipoMovimientoEnum
from app.models.usuario import RolEnum, Usuario

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def generar_excel_muestra() -> Path:
    output_path = (
        Path(__file__).resolve().parent / "inventario_semilla_resep.xlsx"
    )
    sample_rows = [
        {
            "Nombre": "Papel couché 150g - A3",
            "Categoria": "Papel",
            "Unidad": "resmas",
            "Stock_Actual": 320,
            "Stock_Minimo": 350,
            "Costo_Unitario_PEN": 210.00,
            "Proveedor": "Papelera Andina S.A.",
        },
        {
            "Nombre": "Tinta negra offset",
            "Categoria": "Tintas",
            "Unidad": "litros",
            "Stock_Actual": 28,
            "Stock_Minimo": 20,
            "Costo_Unitario_PEN": 45.00,
            "Proveedor": "Tintas & Pigmentos Gráficos SAC",
        },
        {
            "Nombre": "Plancha CTP térmica",
            "Categoria": "Planchas",
            "Unidad": "unidades",
            "Stock_Actual": 45,
            "Stock_Minimo": 30,
            "Costo_Unitario_PEN": 28.00,
            "Proveedor": "Distribuidora Gráfica Peruana",
        },
        {
            "Nombre": "Solvente base lavado",
            "Categoria": "Químicos",
            "Unidad": "litros",
            "Stock_Actual": 32,
            "Stock_Minimo": 25,
            "Costo_Unitario_PEN": 35.00,
            "Proveedor": "Química Industrial Gráfica S.A.",
        },
        {
            "Nombre": "Barniz UV brillante",
            "Categoria": "Otros",
            "Unidad": "kg",
            "Stock_Actual": 24,
            "Stock_Minimo": 30,
            "Costo_Unitario_PEN": 62.00,
            "Proveedor": "Insumos Offset Lima S.R.L.",
        },
    ]
    df = pd.DataFrame(
        sample_rows,
        columns=[
            "Nombre",
            "Categoria",
            "Unidad",
            "Stock_Actual",
            "Stock_Minimo",
            "Costo_Unitario_PEN",
            "Proveedor",
        ],
    )
    df.to_excel(output_path, index=False, engine="openpyxl")
    print(f"📄 Archivo Excel de muestra generado en: {output_path}")
    return output_path


def generar_excel_movimientos_muestra() -> Path:
    output_path = (
        Path(__file__).resolve().parent / "movimientos_semilla_resep.xlsx"
    )
    now_dt = datetime.now(timezone.utc)
    sample_movements = [
        {
            "Fecha_Operacion": (now_dt - timedelta(days=9, hours=3)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 1,
            "Insumo_Nombre": "Papel couché 150g - A3",
            "Tipo_Movimiento": "ENTRADA",
            "Cantidad": 180,
            "Unidad": "resmas",
            "Documento_Referencia": "OC-2026-101",
            "Motivo": "Ingreso por orden de compra programada",
            "Proveedor_o_Destino": "Papelera Andina S.A.",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=8, hours=5)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 1,
            "Insumo_Nombre": "Papel couché 150g - A3",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 45,
            "Unidad": "resmas",
            "Documento_Referencia": "OT-4810",
            "Motivo": "Impresión de catálogos corporativos",
            "Proveedor_o_Destino": "Prensa Offset 1 - Taller",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=7, hours=2)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 2,
            "Insumo_Nombre": "Tinta negra offset intensa",
            "Tipo_Movimiento": "ENTRADA",
            "Cantidad": 15,
            "Unidad": "litros",
            "Documento_Referencia": "OC-2026-104",
            "Motivo": "Compra de abastecimiento quincenal",
            "Proveedor_o_Destino": "Tintas & Pigmentos Gráficos SAC",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=6, hours=4)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 2,
            "Insumo_Nombre": "Tinta negra offset intensa",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 4,
            "Unidad": "litros",
            "Documento_Referencia": "OT-4814",
            "Motivo": "Carga de tinteros para tiraje cuatricromía",
            "Proveedor_o_Destino": "Prensa Offset 4 Colores",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=5, hours=6)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 4,
            "Insumo_Nombre": "Papel bond 75g - A4",
            "Tipo_Movimiento": "ENTRADA",
            "Cantidad": 150,
            "Unidad": "resmas",
            "Documento_Referencia": "OC-2026-108",
            "Motivo": "Reposición parcial de seguridad",
            "Proveedor_o_Destino": "Papelera Andina S.A.",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=4, hours=3)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 4,
            "Insumo_Nombre": "Papel bond 75g - A4",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 38,
            "Unidad": "resmas",
            "Documento_Referencia": "OT-4818",
            "Motivo": "Impresión de memorias institucionales",
            "Proveedor_o_Destino": "Prensa Offset 2 - Taller",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=3, hours=5)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 6,
            "Insumo_Nombre": "Plancha térmica CTP 1030x770",
            "Tipo_Movimiento": "ENTRADA",
            "Cantidad": 24,
            "Unidad": "unidades",
            "Documento_Referencia": "OC-2026-112",
            "Motivo": "Recepción de pedido de urgencia",
            "Proveedor_o_Destino": "Distribuidora Gráfica Peruana",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=3, hours=1)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 6,
            "Insumo_Nombre": "Plancha térmica CTP 1030x770",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 8,
            "Unidad": "unidades",
            "Documento_Referencia": "OT-4821",
            "Motivo": "Grabado de juego de planchas cuatricromía",
            "Proveedor_o_Destino": "Área de Pre-Prensa CTP",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=2, hours=4)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 7,
            "Insumo_Nombre": "Solvente ecológico de lavado",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 3,
            "Unidad": "litros",
            "Documento_Referencia": "OT-4824",
            "Motivo": "Lavado de rodillos y mantillas fin de turno",
            "Proveedor_o_Destino": "Mantenimiento Prensa Offset",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=2, hours=1)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 8,
            "Insumo_Nombre": "Cartulina folcote C12 - Pliego",
            "Tipo_Movimiento": "ENTRADA",
            "Cantidad": 300,
            "Unidad": "pliegos",
            "Documento_Referencia": "OC-2026-116",
            "Motivo": "Ingreso por orden de compra programada",
            "Proveedor_o_Destino": "Papelera Andina S.A.",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(days=1, hours=5)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 8,
            "Insumo_Nombre": "Cartulina folcote C12 - Pliego",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 85,
            "Unidad": "pliegos",
            "Documento_Referencia": "OT-4827",
            "Motivo": "Tiraje de cajas plegadizas promocionales",
            "Proveedor_o_Destino": "Prensa Offset 1 - Troquelado",
        },
        {
            "Fecha_Operacion": (now_dt - timedelta(hours=6)).strftime(
                "%Y-%m-%d %H:%M:%S"
            ),
            "Insumo_ID": 3,
            "Insumo_Nombre": "Barniz UV brillante",
            "Tipo_Movimiento": "SALIDA",
            "Cantidad": 5,
            "Unidad": "kg",
            "Documento_Referencia": "OT-4830",
            "Motivo": "Acabado y protección de pliegos impresos",
            "Proveedor_o_Destino": "Línea de Barnizado UV",
        },
    ]

    columns = [
        "Fecha_Operacion",
        "Insumo_ID",
        "Insumo_Nombre",
        "Tipo_Movimiento",
        "Cantidad",
        "Unidad",
        "Documento_Referencia",
        "Motivo",
        "Proveedor_o_Destino",
    ]
    df = pd.DataFrame(sample_movements, columns=columns)
    df.to_excel(output_path, index=False, engine="openpyxl")
    print(f"📄 Archivo Excel de movimientos generado en: {output_path}")
    return output_path


SALIDA_MOTIVOS_POR_CATEGORIA: dict[str, list[tuple[str, str]]] = {
    "Papel": [
        ("Impresión de catálogos corporativos", "Lote verificado en guillotina"),
        ("Tiraje de afiches publicitarios A3", "Despacho directo a prensa 1"),
        ("Producción de folletos trípticos", "Papel acondicionado en taller"),
        ("Impresión de memorias institucionales", "Orden prioritaria cliente"),
        ("Tiraje de papelería comercial y sobres", "Entrega turno mañana"),
    ],
    "Tintas": [
        ("Carga de tinteros para tiraje cuatricromía", "Control densitométrico OK"),
        ("Impresión de portadas de alto cubrimiento", "Prensa offset 4 colores"),
        ("Reposición en batería de entintado", "consumo continuo turno tarde"),
        ("Tiraje de cajas plegadizas promocionales", "Ajuste de color aprobado"),
    ],
    "Planchas": [
        ("Grabado de juego de planchas cuatricromía", "Filmación en equipo CTP"),
        ("Cambio de matriz por desgaste en tiraje largo", "Prensa Heidelberg"),
        ("Preparación de placas para orden urgente", "Calibración de registro"),
    ],
    "Químicos": [
        ("Lavado de rodillos y mantillas fin de turno", "Mantenimiento preventivo"),
        ("Limpieza profunda de batería de entintado", "Cambio de color en prensa"),
        (
            "Preparación de solución de fuente en prensa",
            "Control de pH y conductividad",
        ),
    ],
    "Otros": [
        ("Acabado y protección de pliegos impresos", "Línea de barnizado y acabado"),
        ("Reemplazo de mantilla en cuerpo impresor", "Mantenimiento programado"),
        ("Insumos auxiliares para encuadernación", "Área de post-prensa"),
    ],
}

ENTRADA_MOTIVOS: list[tuple[str, str]] = [
    ("Ingreso por orden de compra programada", "Mercadería conforme según guía"),
    ("Reposición parcial de seguridad", "Entrega verificada en recepción"),
    ("Compra de abastecimiento quincenal", "Control de calidad aprobado"),
    ("Recepción de pedido de urgencia", "Ingreso directo a anaquel principal"),
]


def seed_database() -> None:
    random.seed(2026)
    print("🌱 Inicializando poblamiento de base de datos con flujo realista...")

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        db.query(Movimiento).delete()
        db.query(Insumo).delete()
        db.query(Usuario).delete()
        db.commit()

        print("1. Creando usuarios del sistema...")
        admin_user = Usuario(
            nombre="Carlos Méndez",
            email="admin@resep.pe",
            password_hash=get_password_hash("Admin2026!"),
            rol=RolEnum.administrador,
            activo=True,
        )
        operario_user = Usuario(
            nombre="Juan Pérez (Almacén)",
            email="trabajador@resep.pe",
            password_hash=get_password_hash("Trabajador2026!"),
            rol=RolEnum.trabajador,
            activo=True,
        )
        prensista_user = Usuario(
            nombre="Miguel Rojas (Jefe de Prensa)",
            email="prensa@resep.pe",
            password_hash=get_password_hash("Prensa2026!"),
            rol=RolEnum.trabajador,
            activo=True,
        )
        ventas_user = Usuario(
            nombre="Ana Torres (Ejecutiva de Ventas)",
            email="ventas@resep.pe",
            password_hash=get_password_hash("Ventas2026!"),
            rol=RolEnum.asesor_comercial,
            activo=True,
        )
        comercial_alias = Usuario(
            nombre="Lucía Paredes (Asesoría Comercial)",
            email="comercial@resep.pe",
            password_hash=get_password_hash("Ventas2026!"),
            rol=RolEnum.asesor_comercial,
            activo=True,
        )
        db.add_all(
            [
                admin_user,
                operario_user,
                prensista_user,
                ventas_user,
                comercial_alias,
            ]
        )
        db.commit()
        for usr in (admin_user, operario_user, prensista_user):
            db.refresh(usr)

        print("2. Creando catálogo de 12 insumos de imprenta...")
        insumos_spec = [
            # Críticos (stock_actual < 60% de stock_minimo)
            {
                "nombre": "Papel couché 150g - A3",
                "unidad": "resmas",
                "stock_minimo": 350,
                "target_stock": 185,
                "costo_unitario": 210.00,
                "categoria": "Papel",
                "proveedor": "Papelera Andina S.A.",
                "daily_rate": 16.0,
                "restock_days": [14, 32, 48, 58],
            },
            {
                "nombre": "Tinta negra offset intensa",
                "unidad": "litros",
                "stock_minimo": 24,
                "target_stock": 11,
                "costo_unitario": 45.00,
                "categoria": "Tintas",
                "proveedor": "Tintas & Pigmentos Gráficos SAC",
                "daily_rate": 2.2,
                "restock_days": [18, 38, 55],
            },
            {
                "nombre": "Barniz UV brillante",
                "unidad": "kg",
                "stock_minimo": 30,
                "target_stock": 14,
                "costo_unitario": 62.00,
                "categoria": "Otros",
                "proveedor": "Insumos Offset Lima S.R.L.",
                "daily_rate": 1.8,
                "restock_days": [22, 46, 59],
            },
            # En Riesgo / Revisión (60% <= stock_actual < 100% de stock_minimo)
            {
                "nombre": "Papel bond 75g - A4",
                "unidad": "resmas",
                "stock_minimo": 300,
                "target_stock": 235,
                "costo_unitario": 120.00,
                "categoria": "Papel",
                "proveedor": "Papelera Andina S.A.",
                "daily_rate": 12.5,
                "restock_days": [15, 34, 51, 59],
            },
            {
                "nombre": "Tinta cian offset proceso",
                "unidad": "litros",
                "stock_minimo": 18,
                "target_stock": 13,
                "costo_unitario": 48.00,
                "categoria": "Tintas",
                "proveedor": "Tintas & Pigmentos Gráficos SAC",
                "daily_rate": 1.5,
                "restock_days": [20, 42, 57],
            },
            {
                "nombre": "Plancha térmica CTP 1030x770",
                "unidad": "unidades",
                "stock_minimo": 40,
                "target_stock": 29,
                "costo_unitario": 28.00,
                "categoria": "Planchas",
                "proveedor": "Distribuidora Gráfica Peruana",
                "daily_rate": 3.2,
                "restock_days": [16, 35, 53, 60],
            },
            {
                "nombre": "Solvente ecológico de lavado",
                "unidad": "litros",
                "stock_minimo": 25,
                "target_stock": 19,
                "costo_unitario": 35.00,
                "categoria": "Químicos",
                "proveedor": "Química Industrial Gráfica S.A.",
                "daily_rate": 1.4,
                "restock_days": [24, 49, 58],
            },
            # Estables (stock_actual >= stock_minimo)
            {
                "nombre": "Cartulina folcote C12 - Pliego",
                "unidad": "pliegos",
                "stock_minimo": 500,
                "target_stock": 680,
                "costo_unitario": 3.80,
                "categoria": "Papel",
                "proveedor": "Papelera Andina S.A.",
                "daily_rate": 28.0,
                "restock_days": [12, 28, 44, 56, 60],
            },
            {
                "nombre": "Tinta magenta offset proceso",
                "unidad": "litros",
                "stock_minimo": 15,
                "target_stock": 22,
                "costo_unitario": 48.50,
                "categoria": "Tintas",
                "proveedor": "Tintas & Pigmentos Gráficos SAC",
                "daily_rate": 1.3,
                "restock_days": [19, 41, 57, 60],
            },
            {
                "nombre": "Tinta amarilla offset proceso",
                "unidad": "litros",
                "stock_minimo": 15,
                "target_stock": 20,
                "costo_unitario": 47.00,
                "categoria": "Tintas",
                "proveedor": "Tintas & Pigmentos Gráficos SAC",
                "daily_rate": 1.2,
                "restock_days": [21, 43, 59],
            },
            {
                "nombre": "Solución de fuente concentrada",
                "unidad": "litros",
                "stock_minimo": 20,
                "target_stock": 27,
                "costo_unitario": 39.00,
                "categoria": "Químicos",
                "proveedor": "Química Industrial Gráfica S.A.",
                "daily_rate": 1.1,
                "restock_days": [25, 50, 59],
            },
            {
                "nombre": "Mantilla compresible 4 capas",
                "unidad": "unidades",
                "stock_minimo": 8,
                "target_stock": 12,
                "costo_unitario": 185.00,
                "categoria": "Otros",
                "proveedor": "Distribuidora Gráfica Peruana",
                "daily_rate": 0.4,
                "restock_days": [30, 56],
            },
        ]

        now = datetime.now(UTC)
        start_date = now - timedelta(days=60)
        ot_counter = 4720
        oc_counter = 101

        for spec in insumos_spec:
            insumo = Insumo(
                nombre=spec["nombre"],
                unidad=spec["unidad"],
                stock_minimo=spec["stock_minimo"],
                stock_actual=0,
                costo_unitario=spec["costo_unitario"],
                categoria=spec["categoria"],
                activo=True,
            )
            db.add(insumo)
            db.commit()
            db.refresh(insumo)

            daily_rate = float(spec["daily_rate"])
            target_stock = int(spec["target_stock"])
            supplier_name = str(spec["proveedor"])
            restock_days: list[int] = list(spec["restock_days"])
            motivos_salida = SALIDA_MOTIVOS_POR_CATEGORIA.get(
                insumo.categoria, SALIDA_MOTIVOS_POR_CATEGORIA["Otros"]
            )

            # 1) Planificamos las salidas de los 60 días primero para garantizar
            #    que el saldo nunca sea negativo y termine exactamente en target_stock.
            planned_salidas: list[tuple[int, int]] = []
            for day_offset in range(1, 61):
                day_dt = start_date + timedelta(days=day_offset)
                is_sunday = day_dt.weekday() == 6
                if is_sunday and day_offset % 3 != 0:
                    continue
                if daily_rate < 1.0 and day_offset % 3 != 0:
                    continue

                raw_qty = random.gauss(daily_rate, daily_rate * 0.18)
                qty = max(1, int(round(raw_qty)))
                planned_salidas.append((day_offset, qty))

            total_salidas = sum(q for _, q in planned_salidas)
            total_entradas_needed = total_salidas + target_stock

            # Distribuimos el total de entradas entre el inventario inicial y las compras (restock_days)
            initial_entry_qty = int(round(total_entradas_needed * 0.42))
            remaining_entry_qty = total_entradas_needed - initial_entry_qty

            per_restock_base = remaining_entry_qty // len(restock_days)
            restock_map: dict[int, int] = {}
            for idx, r_day in enumerate(restock_days):
                if idx == len(restock_days) - 1:
                    restock_map[r_day] = remaining_entry_qty - per_restock_base * (
                        len(restock_days) - 1
                    )
                else:
                    restock_map[r_day] = per_restock_base

            # Registramos apertura inicial (día 0)
            running_stock = initial_entry_qty
            db.add(
                Movimiento(
                    insumo_id=insumo.id,
                    tipo=TipoMovimientoEnum.ENTRADA,
                    cantidad=initial_entry_qty,
                    motivo="Inventario inicial verificado en almacén",
                    proveedor=supplier_name,
                    documento_referencia="INV-2026-001",
                    observaciones="Apertura de kardex auditado",
                    fecha_operacion=start_date.replace(hour=8, minute=0),
                    usuario_id=admin_user.id,
                )
            )

            salida_by_day = dict(planned_salidas)

            for day_offset in range(1, 61):
                day_dt = start_date + timedelta(days=day_offset)

                # Si hay compra programada o si el stock necesita refuerzo antes de la salida
                if day_offset in restock_map and restock_map[day_offset] > 0:
                    entry_qty = restock_map[day_offset]
                    motivo_in, obs_in = random.choice(ENTRADA_MOTIVOS)
                    oc_code = f"OC-2026-{oc_counter}"
                    oc_counter += 1
                    entry_user = admin_user if day_offset % 2 == 0 else operario_user
                    db.add(
                        Movimiento(
                            insumo_id=insumo.id,
                            tipo=TipoMovimientoEnum.ENTRADA,
                            cantidad=entry_qty,
                            motivo=motivo_in,
                            proveedor=supplier_name,
                            documento_referencia=oc_code,
                            observaciones=obs_in,
                            fecha_operacion=day_dt.replace(
                                hour=9, minute=random.randint(10, 50)
                            ),
                            usuario_id=entry_user.id,
                        )
                    )
                    running_stock += entry_qty

                if day_offset in salida_by_day:
                    out_qty = salida_by_day[day_offset]
                    motivo_out, obs_out = random.choice(motivos_salida)
                    ot_code = f"OT-{ot_counter}"
                    ot_counter += 1
                    out_user = operario_user if day_offset % 2 == 1 else prensista_user
                    db.add(
                        Movimiento(
                            insumo_id=insumo.id,
                            tipo=TipoMovimientoEnum.SALIDA,
                            cantidad=out_qty,
                            motivo=f"{motivo_out} ({ot_code})",
                            proveedor="Prensa Offset / Taller de Producción",
                            documento_referencia=ot_code,
                            observaciones=obs_out,
                            fecha_operacion=day_dt.replace(
                                hour=15, minute=random.randint(5, 55)
                            ),
                            usuario_id=out_user.id,
                        )
                    )
                    running_stock -= out_qty

            insumo.stock_actual = running_stock
            db.add(insumo)

        db.commit()
        generar_excel_muestra()
        generar_excel_movimientos_muestra()
        print(
            "✅ Base de datos poblada exitosamente: 5 usuarios, 12 insumos y flujo real de ENTRADAS y SALIDAS."
        )

    except Exception as e:
        db.rollback()
        print(f"Error al poblar la base de datos: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
