"""Convert FR.279 weekly workbooks into the app's cortes.json.

Usage:
    python -I scrapers/ceo/normalizar.py data_sources/xlsx/*.xlsx --salida cortes.json [--desde 2026-12-01]

The fill-in patterns this code handles are documented in docs/fuente-datos.md
("Contenido de los Excel"). Problems found in a row are reported as warnings on
stderr instead of stopping the run: one bad row must not hide the rest of the week.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

import openpyxl

ZONA = dt.timezone(dt.timedelta(hours=-5))  # Colombia, no daylight saving
FUENTE_URL = "https://www.ceoesp.com.co/mantenimientos-programados"
MOTIVO = "Mantenimiento programado"  # the workbooks carry no reason column

# Official names of Cauca's 42 municipalities (DANE), used to canonicalize the free-text column.
MUNICIPIOS_CAUCA = [
    "Almaguer", "Argelia", "Balboa", "Bolívar", "Buenos Aires", "Cajibío", "Caldono", "Caloto",
    "Corinto", "El Tambo", "Florencia", "Guachené", "Guapí", "Inzá", "Jambaló", "La Sierra",
    "La Vega", "López de Micay", "Mercaderes", "Miranda", "Morales", "Padilla", "Páez", "Patía",
    "Piamonte", "Piendamó - Tunía", "Popayán", "Puerto Tejada", "Puracé", "Rosas",
    "San Sebastián", "Santa Rosa", "Santander de Quilichao", "Silvia", "Sotará", "Suárez",
    "Sucre", "Timbío", "Timbiquí", "Toribío", "Totoró", "Villa Rica",
]


def clave(texto: str) -> str:
    """Uppercase, no accents, letters and digits only: for comparing free text."""
    s = unicodedata.normalize("NFD", str(texto))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Z0-9]", "", s.upper())


_MUNI_POR_CLAVE = {clave(m): m for m in MUNICIPIOS_CAUCA}
# Spellings seen in the files that differ from the official name beyond accents/spaces.
_MUNI_POR_CLAVE.update({
    "PIENDAMO": "Piendamó - Tunía",
    "TUNIA": "Piendamó - Tunía",
    "SANTANDERQUILICHAO": "Santander de Quilichao",
    "SANTANDER": "Santander de Quilichao",
    "TAMBO": "El Tambo",
})


def municipios(texto: str) -> tuple[list[str], list[str]]:
    """'CALDONO - JAMBALO' -> ['Caldono', 'Jambaló']. Returns (known, unknown parts)."""
    k = clave(texto)
    if k in _MUNI_POR_CLAVE:  # e.g. "PIENDAMÓ-TUNIA" is one municipality, not two
        return [_MUNI_POR_CLAVE[k]], []
    conocidos, desconocidos = [], []
    for parte in re.split(r"\s*-\s*|\s*/\s*|,", str(texto)):
        if not parte.strip(" ."):
            continue
        m = _MUNI_POR_CLAVE.get(clave(parte))
        if m:
            if m not in conocidos:
                conocidos.append(m)
        else:
            desconocidos.append(parte.strip(" ."))
    return conocidos, desconocidos


def fecha(v) -> dt.date | None:
    if isinstance(v, dt.datetime):
        return v.date()
    if isinstance(v, dt.date):
        return v
    m = re.match(r"\s*(\d{1,2})/(\d{1,2})/(\d{4})\s*$", str(v or ""))
    if not m:
        return None
    try:
        return dt.date(int(m[3]), int(m[2]), int(m[1]))
    except ValueError:
        return None


def hora(v) -> dt.time | None:
    """'07:00 a.m.', '7:00 p. m.', '09:000 a.m.' (typo seen) or a real time value."""
    if isinstance(v, dt.time):
        return v
    if isinstance(v, dt.datetime):
        return v.time()
    m = re.match(r"\s*(\d{1,2})\s*[:.]\s*(\d{2})\d*\s*([ap])\.?\s*m", str(v or "").lower())
    if not m:
        return None
    h, mi = int(m[1]), int(m[2])
    if not (1 <= h <= 12 and mi < 60):
        return None
    return dt.time(h % 12 + (12 if m[3] == "p" else 0), mi)


def duracion_min(v) -> int | None:
    """'8 HORAS ', '1 HORA 30 MINUTOS', '7 HORAS 59 MINUTOS' -> minutes."""
    s = clave(v)
    h = re.search(r"(\d+)HORA", s)
    m = re.search(r"(\d+)MIN", s)
    if not h and not m:
        return None
    return (int(h[1]) if h else 0) * 60 + (int(m[1]) if m else 0)


# Customer account dumps that sometimes leak into the areas column: "987654321.: Name Surname".
_CUENTA = re.compile(r"\d{6,}\s*\.?\s*:\s*[^,\]\[;]*")
_SECCION = re.compile(r"\b(barrios?|veredas?)\s*:", re.I)
# Street addresses glued to a neighborhood name: "Ciudad Modelo Cra 24 Cll 5 154",
# "MOSCOPAN TRV 1 ESTE # 9A65", "LA ESTANCIA 19BN NO 4B27".
_DIRECCION = re.compile(
    r"\s+(?:(?:cra?|cr|carrera|cl{1,2}|calle|diag|diagonal|dg|tv|tr|trv|trav|trans|transv|transversal|av|casa|mz|manzana|lote|km|apto|apt|apartamento|bloque|torre|int|interior|local)\.?\s*[a-z]?\s*\d"
    r"|(?:\d+[a-z]*\s+)?(?:no\.?|#|n°)\s*\d).*$",
    re.I,
)
# Labels written inside the name: "Barrio Maria Gracia", "Vereda Santa Barbara", "Urb El Uvo".
_PREFIJO = re.compile(
    r"^(?:barrio|br|vereda|vda|sector|conj(?:unto)?(?:\s+residencial)?|urbanizaci[oó]n|urb|parcelaci[oó]n|cm)\b[\s.\-:]*",
    re.I,
)
# A sub-sector after the place: "San Ignacio Sc Bajo", "Quintana Sec La Gruta". The place is enough
# to warn the people who live there.
_SUBSECTOR = re.compile(r"\s+(?:sc|sec|sector)\s+.*$", re.I)


def limpiar_nombre(item: str, municipios_fila: list[str] | tuple = ()) -> str:
    """One place name as written in the file -> the name to show and compare."""
    item = _DIRECCION.sub("", item)
    item = re.sub(r"\s+(?:trav|tr|trv|diag|diagonal|cra|cr|calle|cl)\.?\s*$", "", item, flags=re.I)
    item = re.sub(r"\s+", " ", item).strip(" .:-#")
    item = _PREFIJO.sub("", item).strip(" .:-")
    item = _SUBSECTOR.sub("", item).strip(" .:-")
    # The row's own municipality glued at the end: "Las Guacas Popayan", "Picacho Caldono".
    for m in municipios_fila:
        palabras, quitar = item.split(" "), len(m.replace("-", " ").split())
        if len(palabras) > quitar and clave(" ".join(palabras[-quitar:])) == clave(m):
            resto = " ".join(palabras[:-quitar])
            if len(clave(resto)) >= 3:
                item = resto
    return mayusculas(item)


# Joining words stay lowercase inside a name ("Villa del Sur", "13 de Octubre"); articles keep
# their capital because they belong to the name ("Campestre La Rioja").
_MINUSCULAS = {"de", "del", "y"}
_ROMANO = re.compile(r"^(?:ii|iii|iv|vi|vii|viii|ix|xi|xii)$", re.I)


def mayusculas(nombre: str) -> str:
    """Spanish capitalization for a place name.

    'VILLA DEL SUR' -> 'Villa del Sur', 'La Corona Ii' -> 'La Corona II', '13 De Octubre' ->
    '13 de Octubre'. Names already mixed case keep every other word as written.
    """
    if (nombre.isupper() and len(nombre) > 3) or nombre.islower():
        nombre = " ".join(p if p.isdigit() else p.capitalize() for p in nombre.split(" "))
    palabras = []
    for i, p in enumerate(nombre.split(" ")):
        if _ROMANO.match(p):
            p = p.upper()
        elif i > 0 and p.lower() in _MINUSCULAS:
            p = p.lower()
        palabras.append(p)
    return " ".join(palabras)


def sectores(texto: str, municipios_fila: list[str] | tuple = ()) -> tuple[list[str], list[str]]:
    """Free-text areas -> (barrios, veredas), deduplicated, in source order."""
    t = _CUENTA.sub("", str(texto or ""))
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", t)  # "[Caldono]", "(Finca El Rodero)"
    t = t.replace("[", " ").replace("]", " ")
    t = re.sub(r"\b(Urb|Sc|Sn|Hda|Resg|Dg|No)\.\s*", r"\1 ", t, flags=re.I)  # "Urb. Versalles" is one name
    partes = _SECCION.split(t)
    grupos: dict[str, list[str]] = {"barrio": [], "vereda": []}
    vistos: dict[str, set[str]] = {"barrio": set(), "vereda": set()}
    actual = "barrio"  # text before any label is rare; treat it as neighborhoods
    for i, trozo in enumerate(partes):
        if i % 2 == 1:
            actual = "vereda" if trozo.lower().startswith("vereda") else "barrio"
            continue
        for item in re.split(r",|;|/|\.\s+|\.$", trozo):
            item = limpiar_nombre(item, municipios_fila)
            if len(item) < 2 or not re.search(r"[A-Za-zÁÉÍÓÚÑáéíóúñ]", item):
                continue
            if clave(item) in ("URB", "SN", "ZONARURAL"):
                continue
            k = clave(item)
            if k not in vistos[actual]:
                vistos[actual].add(k)
                grupos[actual].append(item)
    return grupos["barrio"], grupos["vereda"]


@dataclass
class Fila:
    archivo: str
    numero: int
    valores: list


@dataclass
class Resultado:
    cortes: list[dict] = field(default_factory=list)
    avisos: list[str] = field(default_factory=list)


def leer_filas(ruta, nombre: str | None = None) -> list[Fila]:
    """Data rows of the first sheet. Later sheets are scratch work (seen: a lookup with #N/A).

    `ruta` is a path or a binary file object (the admin panel passes uploaded bytes).
    """
    nombre = nombre or Path(ruta).name
    wb = openpyxl.load_workbook(ruta, data_only=True, read_only=True)
    ws = wb.worksheets[0]
    filas, encabezado = [], None
    for n, fila in enumerate(ws.iter_rows(max_col=9, values_only=True), start=1):
        vals = list(fila) + [None] * (9 - len(fila))
        if encabezado is None:
            if clave(vals[0] or "").startswith("CONSIGNACI"):
                encabezado = n
            continue
        if all(v is None or str(v).strip() == "" for v in vals):
            continue
        filas.append(Fila(nombre, n, vals))
    wb.close()
    if encabezado is None:
        raise ValueError(f"{nombre}: no encontré la fila de encabezado (CONSIGNACIÓN)")
    return filas


def convertir(fila: Fila, avisos: list[str]) -> list[dict]:
    v = fila.valores
    donde = f"{fila.archivo} fila {fila.numero}"
    consignacion = re.match(r"\s*(\d{4}-\d+)", str(v[0] or ""))
    d, h1, h2 = fecha(v[1]), hora(v[2]), hora(v[3])
    if not (consignacion and d and h1 and h2):
        avisos.append(f"{donde}: fila descartada, falta consignación, fecha u hora: {v[:4]!r}")
        return []

    inicio = dt.datetime.combine(d, h1, ZONA)
    fin = dt.datetime.combine(d, h2, ZONA)
    declarada = duracion_min(v[4])
    if fin <= inicio:
        # Seen: "08:00 p.m. -> 05:00 p.m., 9 HORAS": the a.m./p.m. of the start is wrong.
        corregido = inicio - dt.timedelta(hours=12)
        if h1.hour >= 12 and declarada and abs((fin - corregido).total_seconds() / 60 - declarada) <= 5:
            avisos.append(f"{donde}: inicio {v[2]!r} corregido a a.m. según la duración {v[4]!r}")
            inicio = corregido
        elif declarada and abs((fin + dt.timedelta(days=1) - inicio).total_seconds() / 60 - declarada) <= 5:
            fin += dt.timedelta(days=1)  # overnight work
        else:
            avisos.append(f"{donde}: reconexión antes del corte y sin duración que lo explique; descartada")
            return []
    elif declarada and abs((fin - inicio).total_seconds() / 60 - declarada) > 5:
        avisos.append(f"{donde}: duración declarada {v[4]!r} no coincide con {v[2]}–{v[3]}; uso las horas")

    munis, raros = municipios(v[5] or "")
    if raros:
        avisos.append(f"{donde}: municipio no reconocido {raros!r} en {v[5]!r}")
    if not munis:
        return []
    barrios, veredas = sectores(v[6], munis)
    if not barrios and not veredas:
        # Seen: rows that only list large customers of other retailers. No public area to show.
        avisos.append(f"{donde}: sin áreas afectadas; descartada")
        return []

    # One consignment can span several rows on the same day (several municipalities, or several
    # time windows in the same one), so the id carries the start time and the municipality.
    base = f"{consignacion[1]}_{inicio:%Y-%m-%dT%H%M}"
    vistos = {clave(b) for b in barrios}
    todos = barrios + [x for x in veredas if clave(x) not in vistos]
    cortes = []
    for m in munis:
        cortes.append({
            "id": f"{base}_{clave(m).lower()}",
            "region": "cauca",
            "municipio": m,
            "sectores": todos,
            "barrios": barrios,
            "veredas": veredas,
            "inicio": inicio.isoformat(),
            "fin": fin.isoformat(),
            "motivo": MOTIVO,
            "estado": "programado",
            "fuenteUrl": FUENTE_URL,
            "consignacion": consignacion[1],
            "archivo": fila.archivo,
        })
    return cortes


def convertir_libro(origen, nombre: str, avisos: list[str]) -> dict[str, dict]:
    """All cuts of one workbook, by id. Rows of the same cut split over two lines are merged."""
    nuevos: dict[str, dict] = {}
    for f in leer_filas(origen, nombre):
        for c in convertir(f, avisos):
            if c["id"] in nuevos:
                previo = nuevos[c["id"]]
                for campo in ("sectores", "barrios", "veredas"):
                    ya = {clave(x) for x in previo[campo]}
                    previo[campo] += [x for x in c[campo] if clave(x) not in ya]
            else:
                nuevos[c["id"]] = c
    return nuevos


def _grupo(c: dict) -> tuple[str, str]:
    return c["consignacion"], c["inicio"][:10]


def _firma(cortes: list[dict]) -> list:
    return sorted((c["municipio"], c["inicio"], c["fin"], tuple(c["sectores"])) for c in cortes)


CANCELADO_POR_ARCHIVO = "archivo"  # value of "canceladoPor" when a re-import dropped the cut


def fusionar(por_id: dict[str, dict], nuevos: dict[str, dict], archivo: str | None = None) -> dict[str, int]:
    """Apply a newer workbook over what is already known, in place.

    - A consignment and day already announced (e.g. re-published by an extraordinary file) is
      replaced by the newer rows, marked "modificado" if anything changed. If nothing changed
      the older rows stay as they are, so a status set by hand survives a re-import.
    - `archivo`: name of the workbook. The company keeps a week's file name when it corrects
      it, so cuts that came from a file with this name and are missing from the new version
      were withdrawn: they are marked "cancelado" (with canceladoPor="archivo"), which also
      covers a cut moved to another day. If a later version brings one back, it is restored.
    Returns counts of new, modified, unchanged and cancelled groups.
    """
    cuenta = {"nuevos": 0, "modificados": 0, "iguales": 0, "cancelados": 0}
    grupos = {_grupo(c) for c in nuevos.values()}
    for g in grupos:
        viejos = [i for i, c in por_id.items() if _grupo(c) == g]
        llegan = [c for c in nuevos.values() if _grupo(c) == g]
        if not viejos:
            cuenta["nuevos"] += 1
        elif _firma([por_id[i] for i in viejos]) == _firma(llegan):
            cuenta["iguales"] += 1
            for i in viejos:  # withdrawn by an earlier version of the file, now back
                if por_id[i].get("canceladoPor") == CANCELADO_POR_ARCHIVO:
                    por_id[i]["estado"] = "modificado"
                    del por_id[i]["canceladoPor"]
            continue
        else:
            cuenta["modificados"] += 1
            for c in llegan:
                c["estado"] = "modificado"
        for i in viejos:
            del por_id[i]
        por_id.update({c["id"]: c for c in llegan})

    # An empty result is far more likely a broken file than a week with every cut withdrawn.
    if archivo and nuevos:
        retirados = {_grupo(c) for c in por_id.values()
                     if c.get("archivo") == archivo and _grupo(c) not in grupos and c["estado"] != "cancelado"}
        for c in por_id.values():
            if _grupo(c) in retirados and c.get("archivo") == archivo:
                c["estado"] = "cancelado"
                c["canceladoPor"] = CANCELADO_POR_ARCHIVO
        cuenta["cancelados"] = len(retirados)
    return cuenta


def normalizar(rutas: list[Path], desde: dt.date | None = None) -> Resultado:
    """Files are applied in the given order (oldest first); see `fusionar`."""
    res = Resultado()
    por_id: dict[str, dict] = {}
    for ruta in rutas:
        try:
            fusionar(por_id, convertir_libro(ruta, ruta.name, res.avisos), ruta.name)
        except Exception as e:  # a broken workbook must not stop the others
            res.avisos.append(f"{ruta.name}: no se pudo leer ({e})")
    cortes = por_id.values()
    if desde:
        cortes = [c for c in cortes if dt.datetime.fromisoformat(c["fin"]).date() >= desde]
    res.cortes = sorted(cortes, key=lambda c: (c["inicio"], c["municipio"], c["id"]))
    return res


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("xlsx", nargs="+", type=Path)
    ap.add_argument("--salida", type=Path, help="cortes.json to write (default: stdout)")
    ap.add_argument("--desde", type=dt.date.fromisoformat, help="drop cuts that ended before this date")
    a = ap.parse_args()

    res = normalizar(sorted(a.xlsx, key=lambda p: p.stat().st_mtime), a.desde)
    publicacion = {
        "revisado": dt.datetime.now(ZONA).replace(microsecond=0).isoformat(),
        "cortes": res.cortes,
    }
    texto = json.dumps(publicacion, ensure_ascii=False, indent=1)
    if a.salida:
        a.salida.parent.mkdir(parents=True, exist_ok=True)
        a.salida.write_text(texto, encoding="utf-8")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(texto)
    sys.stderr.reconfigure(encoding="utf-8")
    for aviso in res.avisos:
        print("aviso:", aviso, file=sys.stderr)
    print(f"{len(res.cortes)} cortes, {len(res.avisos)} avisos", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
