"""
Carga los insumos electorales en PostgreSQL + PostGIS.

Uso:
    python scripts/cargar_datos.py
    python scripts/cargar_datos.py --reload

Sin --reload solo llena tablas vacías, para no pisar ediciones hechas en QGIS.
"""

from __future__ import annotations

import argparse
import os
import sqlite3
import sys
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import psycopg

RAIZ = Path(__file__).resolve().parent.parent
CAPAS = RAIZ / "capas"
GPKG = CAPAS / "elecciones_2026.gpkg"
CSV = CAPAS / "resultados.csv"
MIGRACION = RAIZ / "db" / "migrations" / "001_esquema.sql"
ENV = RAIZ / ".env.supabase"


def leer_env() -> dict[str, str]:
    datos: dict[str, str] = {}
    for linea in ENV.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if linea and not linea.startswith("#") and "=" in linea:
            clave, valor = linea.split("=", 1)
            datos[clave] = valor
    return datos


def limpiar(valor):
    if valor is None:
        return None
    if isinstance(valor, (np.integer,)):
        return int(valor)
    if isinstance(valor, (np.floating,)):
        return None if np.isnan(valor) else float(valor)
    if isinstance(valor, float) and np.isnan(valor):
        return None
    return valor


def cargar_capa(cur, gdf: gpd.GeoDataFrame, tabla: str, columnas: list[str], recargar: bool) -> int:
    if recargar:
        cur.execute(f"TRUNCATE TABLE {tabla}")
    else:
        cur.execute(f"SELECT count(*) FROM {tabla}")
        if cur.fetchone()[0] > 0:
            print(f"  {tabla}: ya tiene datos, se omite")
            return 0

    gdf = gdf.to_crs(4326)
    filas = [
        tuple(limpiar(fila[c]) for c in columnas) + (fila.geometry.wkb,)
        for _, fila in gdf.iterrows()
    ]
    sql = (
        f"INSERT INTO {tabla} ({', '.join(columnas)}, geom) "
        f"VALUES ({', '.join(['%s'] * len(columnas))}, ST_Multi(ST_GeomFromWKB(%s, 4326))) "
        f"ON CONFLICT (id) DO NOTHING"
    )
    cur.executemany(sql, filas)
    return len(filas)


def cargar_tabla(cur, df: pd.DataFrame, tabla: str, columnas: list[str], conflicto: str, recargar: bool) -> int:
    if recargar:
        cur.execute(f"TRUNCATE TABLE {tabla}")
    else:
        cur.execute(f"SELECT count(*) FROM {tabla}")
        if cur.fetchone()[0] > 0:
            print(f"  {tabla}: ya tiene datos, se omite")
            return 0

    filas = [tuple(limpiar(fila[c]) for c in columnas) for _, fila in df.iterrows()]
    sql = (
        f"INSERT INTO {tabla} ({', '.join(columnas)}) "
        f"VALUES ({', '.join(['%s'] * len(columnas))}) "
        f"ON CONFLICT {conflicto} DO NOTHING"
    )
    cur.executemany(sql, filas)
    return len(filas)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--reload", action="store_true", help="Vacía y vuelve a cargar las tablas")
    args = parser.parse_args()

    if not GPKG.exists() or not CSV.exists():
        sys.exit(f"Faltan insumos en {CAPAS}")

    env = leer_env()
    con = psycopg.connect(env["DATABASE_URL_SESION"], connect_timeout=20)
    cur = con.cursor()
    cur.execute("SET search_path = public, extensions")

    print("Aplicando migración...")
    cur.execute(MIGRACION.read_text(encoding="utf-8"))
    cur.execute(
        "INSERT INTO schema_migraciones (version) VALUES ('001_esquema') "
        "ON CONFLICT (version) DO NOTHING"
    )
    con.commit()

    print("Cargando capas vectoriales...")
    provincias = gpd.read_file(GPKG, layer="provincias")
    provincias.columns = [c.lower() for c in provincias.columns]
    cantones = gpd.read_file(GPKG, layer="cantones")
    cantones.columns = [c.lower() for c in cantones.columns]
    parroquias = gpd.read_file(GPKG, layer="parroquias")
    parroquias.columns = [c.lower() for c in parroquias.columns]

    n_prov = cargar_capa(cur, provincias, "provincias", ["id", "codpro", "provincia"], args.reload)
    n_can = cargar_capa(cur, cantones, "cantones", ["id", "codpro", "provincia", "codcan", "canton"], args.reload)
    n_par = cargar_capa(cur, parroquias, "parroquias", ["id", "codpro", "provincia", "codcan", "canton", "codpar", "parroquia", "tipo"], args.reload)

    print("Cargando resultados y territorios...")
    resultados = pd.read_csv(CSV, encoding="utf-8-sig")
    resultados.columns = [c.lower() for c in resultados.columns]
    n_res = cargar_tabla(
        cur,
        resultados,
        "resultados",
        ["cod_dignidad", "dignidad", "nivel", "id", "territorio", "puesto", "candidato", "organizacion", "listas", "votos", "porcentaje"],
        "(id, dignidad, puesto)",
        args.reload,
    )

    con_sqlite = sqlite3.connect(GPKG)
    territorios = pd.read_sql("SELECT * FROM territorios", con_sqlite)
    con_sqlite.close()
    territorios.columns = [c.lower() for c in territorios.columns]
    n_ter = cargar_tabla(
        cur,
        territorios,
        "territorios",
        [
            "cod_dignidad", "dignidad", "nivel", "id", "territorio", "provincia", "canton",
            "candidato_1", "organizacion_1", "votos_1", "porc_1",
            "candidato_2", "organizacion_2", "votos_2", "porc_2",
            "n_opciones", "votos_validos", "nulos", "blancos", "sufragantes", "electores",
            "participacion", "actas_validas", "actas_novedad", "actas_pendientes", "corte_cne",
        ],
        "(id, dignidad)",
        args.reload,
    )

    con.commit()
    for tabla in ("provincias", "cantones", "parroquias", "resultados", "territorios"):
        cur.execute(f"SELECT count(*) FROM {tabla}")
        print(f"  {tabla}: {cur.fetchone()[0]:,} filas")

    print(f"Cargado: {n_prov} provincias, {n_can} cantones, {n_par} parroquias, {n_res} resultados, {n_ter} territorios.")
    con.close()


if __name__ == "__main__":
    main()
