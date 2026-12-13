"""Place catalog: municipalities and their neighborhoods (barrios) and rural areas (veredas).

Stored as data/<region>/catalogo.json:

{
  "version": 1, "region": "cauca", "nombre": "Cauca", "actualizado": "...",
  "municipios": [
    {"id": "popayan", "nombre": "Popayán", "activo": true, "ignorados": ["ZNRURALSANTANDER"],
     "sectores": [
       {"id": "popayan__barrio__bello_horizonte", "nombre": "Bello Horizonte", "tipo": "barrio",
        "activo": true, "alias": ["Bello Horizonte", "Bello Horizonte Ii"]}
     ]}
  ]
}

`alias` holds every spelling seen in the source files (compared with `clave`, which ignores
accents, case and spaces). `activo: false` hides a place from the app's picker; cuts that
mention it are still published. `ignorados` are spellings the admin chose to skip.
"""
from __future__ import annotations

import datetime as dt
import difflib
import re
import unicodedata

from scrapers.ceo.normalizar import MUNICIPIOS_CAUCA, clave, mayusculas

TIPOS = ("barrio", "vereda")


def slug(texto: str) -> str:
    s = unicodedata.normalize("NFD", str(texto))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


def vacio(region: str = "cauca", nombre: str = "Cauca") -> dict:
    return {
        "version": 1,
        "region": region,
        "nombre": nombre,
        "actualizado": None,
        "municipios": [
            {"id": slug(m), "nombre": m, "activo": True, "ignorados": [], "sectores": []}
            for m in MUNICIPIOS_CAUCA
        ],
    }


def sellar(cat: dict) -> dict:
    cat["actualizado"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).replace(microsecond=0).isoformat()
    for m in cat["municipios"]:
        m["sectores"].sort(key=lambda s: (s["tipo"], clave(s["nombre"])))
    cat["municipios"].sort(key=lambda m: clave(m["nombre"]))
    return cat


# Version of the capitalization rules the catalog's names follow. Raise it when `mayusculas`
# changes so working copies made with an older panel are fixed once on open.
NOMBRES_VERSION = 2


def arreglar_nombres(cat: dict) -> int:
    """Apply the current capitalization to every place name. Returns how many changed.
    Only letter case changes, so keys, ids and matching stay the same."""
    cambiados = 0
    for m in cat["municipios"]:
        for s in m["sectores"]:
            nuevo = mayusculas(s["nombre"])
            if nuevo != s["nombre"]:
                s["nombre"] = nuevo
                cambiados += 1
    cat["nombresVersion"] = NOMBRES_VERSION
    return cambiados


def para_app(cat: dict) -> dict:
    """The slim catalog the phone downloads: active municipalities and places, no aliases."""
    return {
        "version": 1,
        "region": cat["region"],
        "nombre": cat["nombre"],
        "actualizado": cat.get("actualizado"),
        "municipios": [
            {"id": m["id"], "nombre": m["nombre"],
             "sectores": [{"id": s["id"], "nombre": s["nombre"], "tipo": s["tipo"]}
                          for s in m["sectores"] if s["activo"]]}
            for m in cat["municipios"] if m["activo"]
        ],
    }


# --- lookups --------------------------------------------------------------------------------

def municipio(cat: dict, ref: str) -> dict | None:
    """By id or by name (accent/case-insensitive)."""
    k = clave(ref)
    for m in cat["municipios"]:
        if m["id"] == ref or clave(m["nombre"]) == k:
            return m
    return None


def sector(cat: dict, sector_id: str) -> tuple[dict, dict] | tuple[None, None]:
    for m in cat["municipios"]:
        for s in m["sectores"]:
            if s["id"] == sector_id:
                return m, s
    return None, None


def indice(mun: dict) -> dict[tuple[str, str], dict]:
    """(tipo, clave of any alias) -> sector."""
    idx = {}
    for s in mun["sectores"]:
        for a in [s["nombre"], *s.get("alias", [])]:
            idx[(s["tipo"], clave(a))] = s
    return idx


def resolver(mun: dict, nombre: str, tipo: str, idx: dict | None = None) -> dict | None:
    """The sector a spelling refers to. Same type first; a barrio listed as vereda (or the
    reverse) is common in the files, so fall back to the other type."""
    idx = idx if idx is not None else indice(mun)
    k = clave(nombre)
    otro = "vereda" if tipo == "barrio" else "barrio"
    return idx.get((tipo, k)) or idx.get((otro, k))


def sugerencias(mun: dict, nombre: str, n: int = 3) -> list[dict]:
    """Close existing names, for typos like 'Narino' / 'Nariño Dos'."""
    por_clave = {}
    for s in mun["sectores"]:
        for a in [s["nombre"], *s.get("alias", [])]:
            por_clave.setdefault(clave(a), s)
    cerca = difflib.get_close_matches(clave(nombre), list(por_clave), n=n * 2, cutoff=0.82)
    vistos, salida = set(), []
    for k in cerca:
        s = por_clave[k]
        if s["id"] not in vistos:
            vistos.add(s["id"])
            salida.append({"id": s["id"], "nombre": s["nombre"], "tipo": s["tipo"]})
    return salida[:n]


# --- changes --------------------------------------------------------------------------------

class ErrorCatalogo(ValueError):
    pass


def crear_municipio(cat: dict, nombre: str) -> dict:
    nombre = nombre.strip()
    if not nombre:
        raise ErrorCatalogo("El nombre no puede estar vacío.")
    if municipio(cat, nombre):
        raise ErrorCatalogo(f"Ya existe el municipio {nombre}.")
    m = {"id": slug(nombre), "nombre": nombre, "activo": True, "ignorados": [], "sectores": []}
    cat["municipios"].append(m)
    return m


def crear_sector(mun: dict, nombre: str, tipo: str, alias: list[str] | None = None) -> dict:
    nombre = re.sub(r"\s+", " ", nombre).strip()
    if tipo not in TIPOS:
        raise ErrorCatalogo("El tipo debe ser barrio o vereda.")
    if len(nombre) < 2:
        raise ErrorCatalogo("El nombre es muy corto.")
    existente = indice(mun).get((tipo, clave(nombre)))
    if existente:
        raise ErrorCatalogo(f"Ya existe {existente['nombre']} en {mun['nombre']}.")
    base = f"{mun['id']}__{tipo}__{slug(nombre)}"
    usado = {s["id"] for s in mun["sectores"]}
    sid, n = base, 2
    while sid in usado:
        sid, n = f"{base}_{n}", n + 1
    s = {"id": sid, "nombre": nombre, "tipo": tipo, "activo": True, "alias": []}
    for a in [nombre, *(alias or [])]:
        agregar_alias(s, a)
    mun["sectores"].append(s)
    k = clave(nombre)
    mun["ignorados"] = [i for i in mun.get("ignorados", []) if i != k]
    return s


def agregar_alias(s: dict, texto: str) -> None:
    texto = re.sub(r"\s+", " ", texto).strip()
    if texto and clave(texto) not in {clave(a) for a in s["alias"]}:
        s["alias"].append(texto)


def quitar_alias(s: dict, texto: str) -> None:
    if clave(texto) == clave(s["nombre"]):
        raise ErrorCatalogo("No se puede quitar el nombre principal; cámbialo primero.")
    s["alias"] = [a for a in s["alias"] if clave(a) != clave(texto)]


def editar_sector(mun: dict, s: dict, nombre: str | None = None, tipo: str | None = None,
                  activo: bool | None = None) -> None:
    """The id never changes: phones subscribed to it must keep receiving alerts."""
    if tipo is not None:
        if tipo not in TIPOS:
            raise ErrorCatalogo("El tipo debe ser barrio o vereda.")
        s["tipo"] = tipo
    if nombre is not None:
        nombre = re.sub(r"\s+", " ", nombre).strip()
        if len(nombre) < 2:
            raise ErrorCatalogo("El nombre es muy corto.")
        otro = indice(mun).get((s["tipo"], clave(nombre)))
        if otro and otro is not s:
            raise ErrorCatalogo(f"Ya existe {otro['nombre']}. Usa Unir para juntarlos.")
        s["nombre"] = nombre
        agregar_alias(s, nombre)
    if activo is not None:
        s["activo"] = bool(activo)


def unir(mun: dict, destino: dict, origen: dict) -> None:
    """Merge a duplicate into another: its spellings become aliases of the destination."""
    if destino is origen:
        raise ErrorCatalogo("Elige dos lugares distintos.")
    for a in [origen["nombre"], *origen["alias"]]:
        agregar_alias(destino, a)
    mun["sectores"].remove(origen)


def ignorar(mun: dict, texto: str) -> None:
    k = clave(texto)
    if k and k not in mun.setdefault("ignorados", []):
        mun["ignorados"].append(k)


# --- matching cuts against the catalog ------------------------------------------------------

def emparejar(cat: dict, cortes: list[dict]) -> tuple[list[dict], list[dict]]:
    """Resolve each cut's places against the catalog and collect spellings not in it.

    On each cut it sets:
    - `municipio` / `municipioId`: the catalog's name and id.
    - `sectores`: the names to show, using the catalog's spelling when the place is known
      ("Santa Inés" for "SANTA INES"), deduplicated; spellings the admin ignored are dropped.
    - `sectorIds`: aligned with `sectores`, the catalog id or null when not in the catalog.
      The app matches the user's places by id and highlights `sectores[i]`.

    Returns (cuts, pending). Each pending item: municipio id/name, spelling, type, how many
    cuts mention it, its variants and close suggestions.
    """
    pendientes: dict[tuple[str, str], dict] = {}
    indices = {m["id"]: indice(m) for m in cat["municipios"]}
    for c in cortes:
        # By id first: the catalog name may have been edited, the official name in the file is not.
        mun = municipio(cat, slug(c["municipio"])) or municipio(cat, c["municipio"])
        if mun is None:
            c["sectorIds"] = [None] * len(c.get("sectores", []))
            continue
        c["municipioId"], c["municipio"] = mun["id"], mun["nombre"]
        ign = set(mun.get("ignorados", []))
        nombres, ids, vistos = [], [], set()
        for tipo, lista in (("barrio", c.get("barrios", [])), ("vereda", c.get("veredas", []))):
            for nombre in lista:
                s = resolver(mun, nombre, tipo, indices[mun["id"]])
                if s:
                    marca = s["id"]
                    mostrar, sid = s["nombre"], s["id"]
                elif clave(nombre) in ign:
                    continue
                else:
                    marca, mostrar, sid = clave(nombre), nombre, None
                    p = pendientes.setdefault((mun["id"], clave(nombre)), {
                        "municipioId": mun["id"], "municipio": mun["nombre"],
                        "nombre": nombre, "tipo": tipo, "veces": 0, "variantes": {}, "tipos": {},
                    })
                    p["veces"] += 1
                    p["variantes"][nombre] = p["variantes"].get(nombre, 0) + 1
                    p["tipos"][tipo] = p["tipos"].get(tipo, 0) + 1
                if marca not in vistos:
                    vistos.add(marca)
                    nombres.append(mostrar)
                    ids.append(sid)
        c["sectores"], c["sectorIds"] = nombres, ids
    for p in pendientes.values():
        p["nombre"] = mejor_escritura(p["variantes"])
        p["tipo"] = max(p["tipos"], key=p["tipos"].get)
        p["variantes"] = sorted(p["variantes"], key=lambda v: -p["variantes"][v])
        del p["tipos"]
    lista = sorted(pendientes.values(), key=lambda p: (clave(p["municipio"]), -p["veces"], clave(p["nombre"])))
    for p in lista:
        p["sugerencias"] = sugerencias(municipio(cat, p["municipioId"]), p["nombre"])
    return cortes, lista


def mejor_escritura(variantes: dict[str, int]) -> str:
    """'Santa Inés' over 'SANTA INES' over 'Santa Ines': accents and mixed case win, then use."""
    def puntaje(v: str):
        tildes = sum(1 for ch in v if ch in "áéíóúñÁÉÍÓÚÑ")
        return (not v.isupper(), tildes > 0, variantes[v], tildes)
    return max(variantes, key=puntaje)


_NUMERO = re.compile(r"\b(\d+|i{1,3}|iv|v|vi{0,3}|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|primera|segunda|tercera|alto|alta|bajo|baja|norte|sur|oriente|occidente)\b", re.I)


def _mismo_lugar(a: str, b: str) -> bool:
    """A typo, not a different place: very similar keys and the same numbers / directions
    ('Porvenir Dos' and 'Porvenir Tres' are two neighborhoods)."""
    if {m.lower() for m in _NUMERO.findall(a)} != {m.lower() for m in _NUMERO.findall(b)}:
        return False
    ka, kb = clave(a), clave(b)
    return min(len(ka), len(kb)) >= 6 and difflib.SequenceMatcher(None, ka, kb).ratio() >= 0.9


def crear_pendientes(cat: dict, pendientes: list[dict], min_veces: int = 3) -> dict[str, int]:
    """Bulk action to build the catalog from the history.

    - A spelling seen at least `min_veces` times becomes a place (with all its variants as
      aliases), unless it looks like a typo of a place already there: then it is an alias.
    - Rarer spellings stay pending for a human decision; their cuts still show the text.
    Most frequent first, so the common spelling becomes the main name.
    """
    creados = alias = 0
    for p in sorted(pendientes, key=lambda p: -p["veces"]):
        if p["veces"] < min_veces:
            continue
        mun = municipio(cat, p["municipioId"])
        if not mun or resolver(mun, p["nombre"], p["tipo"]):
            continue
        parecido = next((s for s in mun["sectores"]
                         if _mismo_lugar(s["nombre"], p["nombre"])), None)
        if parecido:
            for v in p.get("variantes", [p["nombre"]]):
                agregar_alias(parecido, v)
            alias += 1
        else:
            crear_sector(mun, p["nombre"], p["tipo"], p.get("variantes"))
            creados += 1
    return {"creados": creados, "alias": alias}
