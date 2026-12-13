"""Parse the outage document library (Liferay) of the Cauca power company.

The public page https://www.ceoesp.com.co/mantenimientos-programados is a Liferay Document Library:
  - root view: one folder per year (2017 ... 2026), each with a numeric folder id
  - folder view: one .xlsx per week, "NN - FR.279 Mantenimientos del D al D de <mes> de AAAA.xlsx",
    plus occasional extraordinary files ("Mantenimeinto _Extraordinario", "Programación_Mantenimientos_Extraordinario")
  - each file has a direct download link: /documents/1058814/<folderId>/<name>/<uuid>?t=<ms>&download=true

Sorting the folder by modifiedDate desc puts the newest weeks on page 1, so the scraper only needs page 1.
This module only parses HTML; fetching lives elsewhere so it can be tested against saved pages.
"""
from __future__ import annotations

import html
import re
import unicodedata
from dataclasses import dataclass, asdict
from datetime import date
from urllib.parse import unquote, urlencode

BASE = "https://www.ceoesp.com.co"
PAGINA = f"{BASE}/mantenimientos-programados"
PORTLET = "_com_liferay_document_library_web_portlet_DLPortlet_INSTANCE_jxek_"

MESES = {
    "enero": 1, "febrero": 2, "marzo": 3, "abril": 4, "mayo": 5, "junio": 6, "julio": 7,
    "agosto": 8, "septiembre": 9, "setiembre": 9, "octubre": 10, "noviembre": 11, "diciembre": 12,
}


@dataclass
class Carpeta:
    id: int
    anio: int


@dataclass
class Archivo:
    nombre: str          # file name as published, decoded
    url: str             # direct download URL
    uuid: str            # stable id of the document (changes only if the file is re-uploaded as a new entry)
    version_ms: int | None  # the ?t= timestamp; changes when the file is replaced -> re-download
    semana: int | None   # leading "NN -" number (ISO-like week of the company's calendar)
    extraordinario: bool
    desde: date | None   # date range parsed from the name, when present
    hasta: date | None
    tamano: str | None   # "28 KB" as shown in the listing

    def to_dict(self) -> dict:
        d = asdict(self)
        d["desde"] = self.desde.isoformat() if self.desde else None
        d["hasta"] = self.hasta.isoformat() if self.hasta else None
        return d


def url_carpeta(carpeta_id: int, pagina: int = 1, por_pagina: int = 20) -> str:
    """Folder view sorted newest first."""
    q = {
        f"{PORTLET}navigation": "home",
        f"{PORTLET}orderByCol": "modifiedDate",
        f"{PORTLET}orderByType": "desc",
        f"{PORTLET}deltaEntry": str(por_pagina),
        f"{PORTLET}curEntry": str(pagina),
    }
    return f"{PAGINA}/-/document_library/jxek/view/{carpeta_id}?{urlencode(q)}"


def _texto(s: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", s)).split())


def carpetas_por_anio(html_raiz: str) -> list[Carpeta]:
    """Year folders from the root view, newest year first."""
    vistos: dict[int, Carpeta] = {}
    for m in re.finditer(r'<a[^>]+href="[^"]*document_library/jxek/view/(\d+)[^"]*"[^>]*>(.*?)</a>', html_raiz, re.S):
        texto = _texto(m.group(2))
        if re.fullmatch(r"(19|20)\d\d", texto):
            vistos[int(texto)] = Carpeta(id=int(m.group(1)), anio=int(texto))
    return sorted(vistos.values(), key=lambda c: c.anio, reverse=True)


def total_resultados(html_carpeta: str) -> int | None:
    m = re.search(r"Mostrando el intervalo \d+ - \d+ de (\d+) resultados", _texto(html_carpeta))
    return int(m.group(1)) if m else None


def _norm(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower()


def rango_desde_nombre(nombre: str) -> tuple[date | None, date | None]:
    """'del 14 al 20 de diciembre de 2026' / 'del 30 de noviembre al 6 de diciembre de 2026' /
    'del 28 de diciembre de 2025 al 3 de enero de 2026' / '15 y 16 de octubre de 2026' / '09 Septiembre de 2026'."""
    n = _norm(nombre).replace("_", " ").replace("+", " ")
    n = re.sub(r"\s+", " ", n)
    mes = "(" + "|".join(MESES) + ")"
    # del D [de MES [de AAAA]] al D de MES de AAAA
    m = re.search(rf"del (\d{{1,2}})(?: de {mes})?(?: de (\d{{4}}))? al (\d{{1,2}}) de {mes} de (\d{{4}})", n)
    if m:
        d1, m1, a1, d2, m2, a2 = m.groups()
        a2 = int(a2)
        mes2 = MESES[m2]
        mes1 = MESES[m1] if m1 else mes2
        anio1 = int(a1) if a1 else (a2 - 1 if mes1 > mes2 else a2)
        return date(anio1, mes1, int(d1)), date(a2, mes2, int(d2))
    # D y D de MES de AAAA
    m = re.search(rf"(\d{{1,2}}) y (\d{{1,2}}) de {mes} de (\d{{4}})", n)
    if m:
        d1, d2, ms, a = m.groups()
        return date(int(a), MESES[ms], int(d1)), date(int(a), MESES[ms], int(d2))
    # D [de] MES de AAAA (single day)
    m = re.search(rf"(\d{{1,2}}) (?:de )?{mes} de (\d{{4}})", n)
    if m:
        d1, ms, a = m.groups()
        dia = date(int(a), MESES[ms], int(d1))
        return dia, dia
    return None, None


def archivos(html_carpeta: str) -> list[Archivo]:
    """Excel files listed in a folder view, in page order (newest first when sorted by modifiedDate desc)."""
    salida: list[Archivo] = []
    vistos: set[str] = set()
    patron = re.compile(r'href="(https?://[^"]*/documents/\d+/\d+/([^"/]+\.xlsx?)/([0-9a-f-]{36})[^"]*)"', re.I)
    for m in patron.finditer(html_carpeta):
        url = html.unescape(m.group(1))
        uuid = m.group(3)
        if uuid in vistos:
            continue
        vistos.add(uuid)
        nombre = unquote(m.group(2).replace("+", " "))
        if "download=true" not in url:
            url += ("&" if "?" in url else "?") + "download=true"
        t = re.search(r"[?&]t=(\d+)", url)
        sem = re.match(r"\s*(\d{1,2})\s*-", nombre)
        tam = re.search(r"(\d+(?:[.,]\d+)?\s?[KM]B)", _texto(html_carpeta[m.end(): m.end() + 3000]))
        desde, hasta = rango_desde_nombre(nombre)
        salida.append(Archivo(
            nombre=nombre,
            url=url,
            uuid=uuid,
            version_ms=int(t.group(1)) if t else None,
            semana=int(sem.group(1)) if sem else None,
            extraordinario="extraordinari" in _norm(nombre),
            desde=desde,
            hasta=hasta,
            tamano=tam.group(1) if tam else None,
        ))
    return salida


if __name__ == "__main__":
    import json
    import sys

    raiz, carpeta = sys.argv[1], sys.argv[2]
    print("Carpetas:", [asdict(c) for c in carpetas_por_anio(open(raiz, encoding="utf-8", errors="replace").read())])
    h = open(carpeta, encoding="utf-8", errors="replace").read()
    print("Total en la carpeta:", total_resultados(h))
    print(json.dumps([a.to_dict() for a in archivos(h)], ensure_ascii=False, indent=1))
