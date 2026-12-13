"""Profile several outage spreadsheets to learn how they are filled in.

For each workbook: sheets, dimensions, merged cells, the header row (detected), column names,
sample rows, and per-column value patterns (dates, times, separators inside sector lists).
Then a cross-file summary: which headers repeat, which vary, and where the header row sits.

Usage: python -I scrapers/ceo/analizar.py data_sources/xlsx/*.xlsx
"""
from __future__ import annotations

import re
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, time

import openpyxl

PISTAS_ENCABEZADO = re.compile(
    r"municip|fecha|hora|inicio|fin|sector|barrio|vereda|circuit|motivo|trabajo|descrip|zona|subestaci|duraci|consecut|clientes|usuarios",
    re.I,
)


def tipo(v) -> str:
    if v is None:
        return "vacío"
    if isinstance(v, datetime):
        return "datetime" if (v.hour or v.minute) else "fecha"
    if isinstance(v, date):
        return "fecha"
    if isinstance(v, time):
        return "hora"
    if isinstance(v, (int, float)):
        return "número"
    s = str(v).strip()
    if re.fullmatch(r"\d{1,2}[:.]\d{2}(\s*[ap]\.?\s*m\.?)?", s, re.I):
        return "hora-texto"
    if re.fullmatch(r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}", s):
        return "fecha-texto"
    return "texto"


def fila_encabezado(ws, max_filas: int = 25) -> int | None:
    mejor, puntos = None, 0
    for i, fila in enumerate(ws.iter_rows(min_row=1, max_row=max_filas, values_only=True), start=1):
        p = sum(1 for v in fila if isinstance(v, str) and PISTAS_ENCABEZADO.search(v))
        if p > puntos:
            mejor, puntos = i, p
    return mejor if puntos >= 2 else None


def perfil(ruta: str) -> dict:
    wb = openpyxl.load_workbook(ruta, data_only=True)
    out = {"archivo": ruta, "hojas": []}
    for ws in wb.worksheets:
        h = {"hoja": ws.title, "dim": ws.dimensions, "max_fila": ws.max_row, "max_col": ws.max_column,
             "combinadas": [str(r) for r in list(ws.merged_cells.ranges)[:15]]}
        enc = fila_encabezado(ws)
        h["fila_encabezado"] = enc
        print(f"\n=== {ruta} :: hoja '{ws.title}' {ws.dimensions} (filas {ws.max_row}, cols {ws.max_column})")
        print("  celdas combinadas:", h["combinadas"])
        print("  primeras filas (antes del encabezado):")
        for i, fila in enumerate(ws.iter_rows(min_row=1, max_row=(enc or 8), values_only=True), start=1):
            vals = [v for v in fila if v not in (None, "")]
            if vals:
                print(f"   {i:>2}: {vals[:8]}")
        if not enc:
            out["hojas"].append(h)
            continue
        cols = [str(v).strip() if v is not None else f"col{j}" for j, v in enumerate(next(ws.iter_rows(min_row=enc, max_row=enc, values_only=True)))]
        h["columnas"] = cols
        print("  ENCABEZADO fila", enc, "->", cols)
        datos = [f for f in ws.iter_rows(min_row=enc + 1, values_only=True) if any(v not in (None, "") for v in f)]
        h["filas_datos"] = len(datos)
        print("  filas con datos:", len(datos))
        tipos = defaultdict(Counter)
        ejemplos = defaultdict(list)
        for f in datos:
            for c, v in zip(cols, f):
                tipos[c][tipo(v)] += 1
                if v not in (None, "") and len(ejemplos[c]) < 4 and v not in ejemplos[c]:
                    ejemplos[c].append(v)
        for c in cols:
            print(f"   - {c!r}: tipos={dict(tipos[c])} ej={[str(e)[:70] for e in ejemplos[c]]}")
        # separators inside long text columns (sector lists)
        for c in cols:
            textos = [str(v) for f in datos for cc, v in zip(cols, f) if cc == c and isinstance(v, str) and len(v) > 25]
            if textos:
                seps = Counter()
                for t in textos:
                    for s in [",", ";", " - ", "/", "\n", " y ", "."]:
                        seps[repr(s)] += t.count(s)
                print(f"     separadores en {c!r}: {dict(seps.most_common(5))}")
        print("  muestra de filas:")
        for f in datos[:3]:
            print("   ", [str(v)[:50] if v is not None else None for v in f])
        out["hojas"].append(h)
    return out


def main(rutas: list[str]) -> None:
    perfiles = [perfil(r) for r in rutas]
    print("\n\n######## RESUMEN ENTRE ARCHIVOS ########")
    enc = Counter()
    pos = Counter()
    hojas = Counter()
    for p in perfiles:
        hojas[len(p["hojas"])] += 1
        for h in p["hojas"]:
            pos[h.get("fila_encabezado")] += 1
            for c in h.get("columnas", []):
                enc[c] += 1
    print("hojas por libro:", dict(hojas))
    print("fila del encabezado:", dict(pos))
    print("columnas (veces vistas):")
    for c, n in enc.most_common():
        print(f"  {n:>2}  {c}")


if __name__ == "__main__":
    main(sys.argv[1:])
