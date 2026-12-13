"""Download the newest outage spreadsheets listed on page 1 of a year folder.

Polite by design: one listing request, then one request per new file, with a pause between requests,
an honest User-Agent and no retries in a loop. Files already downloaded (same uuid and version) are skipped.

Usage:
  python -I scrapers/ceo/descargar.py --html data_sources/body_documentos.html --destino data_sources/xlsx --max 6
  python -I scrapers/ceo/descargar.py --carpeta 15868310 --destino data_sources/xlsx --max 6
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from scrapers.ceo.listado import archivos, url_carpeta  # noqa: E402

UA = "SinLuz/0.1 (app comunitaria de avisos de cortes de luz; contacto en el repositorio del proyecto)"
PAUSA_S = 3


def bajar(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--html", help="saved folder page (skips the listing request)")
    p.add_argument("--carpeta", type=int, help="folder id, e.g. 15868310 for 2026")
    p.add_argument("--destino", default="data_sources/xlsx")
    p.add_argument("--max", type=int, default=6)
    a = p.parse_args()

    if a.html:
        html = Path(a.html).read_text(encoding="utf-8", errors="replace")
    elif a.carpeta:
        html = bajar(url_carpeta(a.carpeta)).decode("utf-8", errors="replace")
        time.sleep(PAUSA_S)
    else:
        p.error("--html o --carpeta")

    destino = Path(a.destino)
    destino.mkdir(parents=True, exist_ok=True)
    indice_path = destino / "indice.json"
    indice = json.loads(indice_path.read_text(encoding="utf-8")) if indice_path.exists() else {}

    for arch in archivos(html)[: a.max]:
        clave = f"{arch.uuid}@{arch.version_ms}"
        if clave in indice:
            print("ya está:", arch.nombre)
            continue
        datos = bajar(arch.url)
        if not datos.startswith(b"PK"):
            print("no es un xlsx (¿bloqueo?):", arch.nombre, datos[:80])
            break
        archivo = destino / f"{arch.semana or 0:02d}-{arch.uuid[:8]}.xlsx"
        archivo.write_bytes(datos)
        indice[clave] = {**arch.to_dict(), "local": archivo.name}
        print("descargado:", arch.nombre, "->", archivo.name, len(datos), "bytes")
        time.sleep(PAUSA_S)

    indice_path.write_text(json.dumps(indice, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
