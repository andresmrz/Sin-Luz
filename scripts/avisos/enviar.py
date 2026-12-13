"""Push alerts for a new publication.

Compares the published cortes.json with the previous version and sends one Firebase Cloud
Messaging message per affected place topic (the app follows `n.<placeId>` for new cuts and
`c.<placeId>` for changes and cancellations, see mobile/src/lib/push.ts).

Run by .github/workflows/avisos.yml after each push that changes data/cauca/cortes.json.

    python scripts/avisos/enviar.py --antes <commit> [--prueba]
    python scripts/avisos/enviar.py --probar-lugar <placeId> [--prueba]

The service account comes from the FIREBASE_CUENTA environment variable (a GitHub secret);
it is never printed. --prueba prints the messages instead of sending them.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import subprocess
import sys
import time
import urllib.request

RUTA = "data/cauca/cortes.json"
URL_PUBLICA = "https://andresmrz.github.io/Sin-Luz/data/cauca/cortes.json"
CANAL = "cortes"  # Android channel created by the app
COLOR = "#F2B705"

DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]


# --- texts, as the app writes them -----------------------------------------------------------

def _hora(d: dt.datetime) -> str:
    h = d.hour % 12 or 12
    sufijo = "a. m." if d.hour < 12 else "p. m."
    if d.hour == 12 and d.minute == 0:
        return "12 m."
    return f"{h}:{d.minute:02d} {sufijo}"


def _dia(d: dt.datetime) -> str:
    return f"{DIAS[d.weekday()]} {d.day} de {MESES[d.month - 1]}"


def cuando(c: dict) -> str:
    """'jueves 17 de diciembre, de 8:00 a. m. a 5:00 p. m.'"""
    i, f = dt.datetime.fromisoformat(c["inicio"]), dt.datetime.fromisoformat(c["fin"])
    return f"{_dia(i)}, de {_hora(i)} a {_hora(f)}"


def _frase(s: str) -> str:
    """Capital first letter and a final period, without doubling the one in 'p. m.'."""
    s = s[:1].upper() + s[1:]
    return s if s.endswith(".") else s + "."


def textos(tipo: str, c: dict, lugar: str, antes: dict | None = None) -> tuple[str, str]:
    if tipo == "nuevo":
        return f"Corte de luz en {lugar}", _frase(cuando(c))
    if tipo == "cambio":
        cuerpo = _frase(f"ahora: {cuando(c)}")
        if antes:
            cuerpo += " " + _frase(f"antes: {cuando(antes)}")
        return f"Cambió el corte en {lugar}", cuerpo
    return f"Cancelaron el corte en {lugar}", _frase(f"era el {cuando(c)}") + " Habrá luz normal."


# --- events ----------------------------------------------------------------------------------

def _ahora() -> dt.datetime:
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=-5)))


def _vigente(c: dict, ahora: dt.datetime) -> bool:
    return dt.datetime.fromisoformat(c["fin"]) > ahora


def eventos(viejo: list[dict], nuevo: list[dict], ahora: dt.datetime | None = None) -> list[dict]:
    """[{tipo: nuevo|cambio|cancelado, corte, antes?}] for cuts that have not ended.

    The panel gives a cut moved to another day a new id and cancels the old one; when both share
    the consignación, municipality and places, that pair is reported as one change.
    """
    ahora = ahora or _ahora()
    antes = {c["id"]: c for c in viejo}
    out: list[dict] = []
    for c in nuevo:
        if not _vigente(c, ahora):
            continue
        o = antes.get(c["id"])
        cancelado = c.get("estado") == "cancelado"
        if o is None:
            if not cancelado:
                out.append({"tipo": "nuevo", "corte": c})
        elif cancelado and o.get("estado") != "cancelado":
            out.append({"tipo": "cancelado", "corte": c})
        elif not cancelado and o.get("estado") == "cancelado":
            out.append({"tipo": "nuevo", "corte": c})  # restored
        elif not cancelado and (c["inicio"], c["fin"]) != (o["inicio"], o["fin"]):
            out.append({"tipo": "cambio", "corte": c, "antes": o})
    # Moved to another day: cancelled + new with the same consignación and municipality.
    nuevos = [e for e in out if e["tipo"] == "nuevo"]
    for e in [e for e in out if e["tipo"] == "cancelado"]:
        c = e["corte"]
        # One consignación can hold several cuts in a municipality: the places must match too.
        par = next((n for n in nuevos if n["corte"].get("consignacion") == c.get("consignacion")
                    and n["corte"].get("municipioId") == c.get("municipioId")
                    and set(n["corte"].get("sectores", [])) == set(c.get("sectores", []))), None)
        if par and c.get("consignacion"):
            out.remove(e)
            out.remove(par)
            nuevos.remove(par)
            out.append({"tipo": "cambio", "corte": par["corte"], "antes": c})
    return out


def mensajes(evs: list[dict]) -> list[dict]:
    """One FCM message per (event, place). Places not in the catalog have no topic."""
    out = []
    for e in evs:
        c = e["corte"]
        prefijo = "n" if e["tipo"] == "nuevo" else "c"
        for nombre, lugar_id in zip(c.get("sectores", []), c.get("sectorIds", [])):
            if not lugar_id:
                continue
            titulo, cuerpo = textos(e["tipo"], c, nombre, e.get("antes"))
            out.append(mensaje(f"{prefijo}.{lugar_id}", titulo, cuerpo, e["tipo"], c["id"]))
    return out


def mensaje(tema: str, titulo: str, cuerpo: str, tipo: str, corte_id: str) -> dict:
    return {
        "topic": tema,
        "notification": {"title": titulo, "body": cuerpo},
        "data": {"tipo": tipo, "corteId": corte_id},
        "android": {
            "priority": "high",
            # Same tag for the same cut: a phone following two affected places shows one alert.
            "notification": {"channel_id": CANAL, "tag": corte_id or tipo, "color": COLOR},
        },
    }


# --- sending ---------------------------------------------------------------------------------

class Firebase:
    def __init__(self, cuenta: dict):
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account

        self._cred = service_account.Credentials.from_service_account_info(
            cuenta, scopes=["https://www.googleapis.com/auth/firebase.messaging"])
        self._request = Request
        self._url = f"https://fcm.googleapis.com/v1/projects/{cuenta['project_id']}/messages:send"

    def enviar(self, msg: dict) -> None:
        if not self._cred.valid:
            self._cred.refresh(self._request())
        req = urllib.request.Request(
            self._url, data=json.dumps({"message": msg}).encode(), method="POST",
            headers={"Authorization": f"Bearer {self._cred.token}", "Content-Type": "application/json"})
        for intento in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30):
                    return
            except urllib.error.HTTPError as e:
                if e.code in (429, 500, 503) and intento < 2:
                    time.sleep(2 ** intento * 2)
                    continue
                raise RuntimeError(f"FCM {e.code}: {e.read()[:300].decode(errors='replace')}") from None


def esperar_publicacion(revisado: str, limite_s: int = 600) -> bool:
    """Wait until GitHub Pages serves this version, so a phone that refreshes on the alert
    gets the new data and not the cached file."""
    fin = time.time() + limite_s
    while time.time() < fin:
        try:
            with urllib.request.urlopen(f"{URL_PUBLICA}?t={int(time.time())}", timeout=20) as r:
                if json.load(r).get("revisado") == revisado:
                    return True
        except Exception:
            pass
        time.sleep(20)
    return False


def _leer_commit(commit: str) -> dict | None:
    try:
        return json.loads(subprocess.run(["git", "show", f"{commit}:{RUTA}"], check=True,
                                         capture_output=True).stdout.decode("utf-8"))
    except (subprocess.CalledProcessError, ValueError):
        return None


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--antes", help="commit with the previous publication")
    ap.add_argument("--probar-lugar", help="send one test alert to this place's topics")
    ap.add_argument("--prueba", action="store_true", help="print instead of sending")
    a = ap.parse_args(argv)

    if a.probar_lugar:
        msgs = [mensaje(f"{p}.{a.probar_lugar}", "Prueba de SinLuz",
                        "Si ves esto, los avisos de este barrio funcionan.", "prueba", "")
                for p in ("n", "c")]
    else:
        nuevo = json.load(open(RUTA, encoding="utf-8"))
        viejo = _leer_commit(a.antes) if a.antes else None
        if viejo is None:
            # First publication or unknown history: announcing every cut would be noise.
            print("Sin publicación anterior para comparar: no se envían avisos.")
            return 0
        evs = eventos(viejo["cortes"], nuevo["cortes"])
        msgs = mensajes(evs)
        resumen = {t: sum(e["tipo"] == t for e in evs) for t in ("nuevo", "cambio", "cancelado")}
        print(f"Eventos: {resumen}. Mensajes: {len(msgs)}.")
        if msgs and not a.prueba and not esperar_publicacion(nuevo["revisado"]):
            print("GitHub Pages no mostró la versión nueva en 10 minutos; se envía igual.")

    if a.prueba or not msgs:
        for m in msgs:
            print(f"  {m['topic']}: {m['notification']['title']} | {m['notification']['body']}")
        return 0

    cuenta = os.environ.get("FIREBASE_CUENTA")
    if not cuenta:
        print("Falta el secreto FIREBASE_CUENTA.", file=sys.stderr)
        return 1
    fb = Firebase(json.loads(cuenta))
    errores = 0
    for m in msgs:
        try:
            fb.enviar(m)
        except Exception as e:  # one bad message must not stop the others
            errores += 1
            print(f"  error en {m['topic']}: {e}", file=sys.stderr)
    print(f"Enviados {len(msgs) - errores} de {len(msgs)}.")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main())
