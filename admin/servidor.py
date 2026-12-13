"""Local HTTP server behind the admin page.

Listens on 127.0.0.1 only. Every /api call must carry the per-session key that the launcher
puts in the page URL, and the Host header must be the loopback address: together they stop
other websites open in the same browser from driving the panel.
"""
from __future__ import annotations

import datetime as dt
import io
import json
import mimetypes
import os
import secrets
import sys
import threading
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from admin import catalogo as cat_mod
from admin.github import ErrorGitHub, Repo
from scrapers.ceo import normalizar

ZONA = normalizar.ZONA
REGION = "cauca"
MAX_SUBIDA = 15 * 1024 * 1024


def carpeta_web() -> Path:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
    return base / "admin" / "web"


def carpeta_datos() -> Path:
    """Per-user working copy: %APPDATA%\\SinLuzAdmin on Windows."""
    if os.environ.get("SINLUZ_ADMIN_DATOS"):  # tests and portable use
        p = Path(os.environ["SINLUZ_ADMIN_DATOS"])
    else:
        p = Path(os.environ.get("APPDATA") or Path.home() / ".config") / "SinLuzAdmin"
    return p


class Estado:
    """Working copy on disk plus the operations the page calls. One lock for every change."""

    def __init__(self, carpeta: Path):
        self.carpeta = carpeta
        (carpeta / REGION).mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.config = self._leer(carpeta / "config.json", {"repo": "", "rama": "main", "token": ""})
        self.catalogo = self._leer(self._ruta("catalogo.json"), None) or cat_mod.vacio()
        self.cortes: dict[str, dict] = {c["id"]: c for c in self._leer(self._ruta("cortes.json"), {"cortes": []})["cortes"]}
        self.meta = self._leer(self._ruta("meta.json"), {"publicado": None, "cambiosSinPublicar": False, "importados": []})
        self._arreglar_nombres()

    def _arreglar_nombres(self) -> None:
        """Once per rules version: names written by an older panel ('Villa Del Sur',
        'La Corona Ii') get today's capitalization, in the catalog and in the saved cuts."""
        if self.catalogo.get("nombresVersion", 1) >= cat_mod.NOMBRES_VERSION:
            return
        cambiados = cat_mod.arreglar_nombres(self.catalogo)
        for c in self.cortes.values():
            for campo in ("sectores", "barrios", "veredas"):
                antes = c.get(campo) or []
                ahora = [normalizar.mayusculas(n) for n in antes]
                if ahora != antes:
                    c[campo] = ahora
                    cambiados += 1
        self.guardar(cambio=cambiados > 0)

    def _ruta(self, nombre: str) -> Path:
        return self.carpeta / REGION / nombre

    @staticmethod
    def _leer(ruta: Path, defecto):
        try:
            return json.loads(ruta.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return defecto

    @staticmethod
    def _escribir(ruta: Path, datos) -> None:
        tmp = ruta.with_suffix(".tmp")
        tmp.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(ruta)

    def guardar(self, cambio: bool = True) -> None:
        if cambio:
            self.meta["cambiosSinPublicar"] = True
        self._escribir(self._ruta("catalogo.json"), cat_mod.sellar(self.catalogo))
        self._escribir(self._ruta("cortes.json"), {"cortes": list(self.cortes.values())})
        self._escribir(self._ruta("meta.json"), self.meta)

    # --- views ---

    def resumen(self) -> dict:
        cortes, pendientes = cat_mod.emparejar(self.catalogo, self._copia_cortes(vigentes=True))
        return {
            "region": self.catalogo["nombre"],
            "repo": self.config.get("repo", ""),
            "rama": self.config.get("rama", "main"),
            "tieneToken": bool(self.config.get("token")),
            "carpeta": str(self.carpeta),
            "municipios": sum(1 for m in self.catalogo["municipios"] if m["activo"]),
            "sectores": sum(len(m["sectores"]) for m in self.catalogo["municipios"]),
            "cortesVigentes": len(cortes),
            "cortesTotal": len(self.cortes),
            "pendientes": len(pendientes),
            "publicado": self.meta.get("publicado"),
            "cambiosSinPublicar": self.meta.get("cambiosSinPublicar", False),
            "importados": self.meta.get("importados", [])[-8:],
        }

    def _copia_cortes(self, vigentes: bool) -> list[dict]:
        desde = dt.datetime.now(ZONA) - dt.timedelta(days=1)
        lista = [dict(c) for c in self.cortes.values()
                 if not vigentes or dt.datetime.fromisoformat(c["fin"]) >= desde]
        return sorted(lista, key=lambda c: (c["inicio"], c["municipio"]))

    def pendientes(self, todos: bool) -> list[dict]:
        """Spellings not in the catalog. By default only from current cuts; `todos` scans the
        whole imported history, which is how the catalog is first built from a year of files."""
        return cat_mod.emparejar(self.catalogo, self._copia_cortes(vigentes=not todos))[1]

    def lista_cortes(self, todos: bool) -> list[dict]:
        cortes, _ = cat_mod.emparejar(self.catalogo, self._copia_cortes(vigentes=not todos))
        return cortes

    # --- import ---

    def importar(self, nombre: str, datos: bytes) -> dict:
        avisos: list[str] = []
        nuevos = normalizar.convertir_libro(io.BytesIO(datos), nombre, avisos)
        with self.lock:
            cuenta = normalizar.fusionar(self.cortes, nuevos, nombre)
            self.meta.setdefault("importados", []).append(
                {"archivo": nombre, "fecha": dt.datetime.now(ZONA).isoformat(timespec="seconds"),
                 "cortes": len(nuevos), **cuenta})
            self.guardar()
        return {"archivo": nombre, "cortes": len(nuevos), **cuenta, "avisos": avisos}

    # --- publish ---

    def publicacion(self) -> dict[str, str]:
        """Files to publish, by name. The catalog was stamped at its last change (guardar), so
        an unchanged catalog produces identical text and is not committed again."""
        cortes, _ = cat_mod.emparejar(self.catalogo, self._copia_cortes(vigentes=True))
        for c in cortes:
            c.pop("archivo", None)
            c.pop("canceladoPor", None)
        ahora = dt.datetime.now(ZONA).replace(microsecond=0).isoformat()
        return {
            "catalogo.json": json.dumps(self.catalogo, ensure_ascii=False, indent=1),
            # What the phone downloads: active places only, without the spellings list.
            "lugares.json": json.dumps(cat_mod.para_app(self.catalogo), ensure_ascii=False, separators=(",", ":")),
            "cortes.json": json.dumps({"revisado": ahora, "cortes": cortes}, ensure_ascii=False, indent=1),
        }

    def repo(self) -> Repo:
        c = self.config
        return Repo(c.get("repo", ""), c.get("token", ""), c.get("rama", "main"))

    def publicar(self) -> dict:
        with self.lock:
            archivos = self.publicacion()
            r = self.repo()
            n = len(json.loads(archivos["cortes.json"])["cortes"])
            mensajes = {
                "catalogo.json": "Actualizar catálogo de lugares",
                "lugares.json": "Actualizar lugares para la app",
                "cortes.json": f"Publicar {n} cortes vigentes",
            }
            commits = [r.escribir(f"data/{REGION}/{nombre}", texto, mensajes[nombre])
                       for nombre, texto in archivos.items()]
            self.meta["publicado"] = dt.datetime.now(ZONA).isoformat(timespec="seconds")
            self.meta["cambiosSinPublicar"] = False
            self.guardar(cambio=False)
        return {"ok": True, "cortes": n, "commits": [u for u in commits if u]}

    def traer(self) -> dict:
        """Replace the working copy with what is published (to start on another PC)."""
        r = self.repo()
        texto_cat, _ = r.leer(f"data/{REGION}/catalogo.json")
        texto_cortes, _ = r.leer(f"data/{REGION}/cortes.json")
        if texto_cat is None:
            raise ErrorGitHub("Todavía no hay nada publicado en el repositorio.")
        with self.lock:
            self.catalogo = json.loads(texto_cat)
            if texto_cortes:
                # Published cuts are only the current ones: keep local history, refresh the rest.
                for c in json.loads(texto_cortes)["cortes"]:
                    self.cortes[c["id"]] = c
            self.meta["cambiosSinPublicar"] = False
            self.guardar(cambio=False)
        return {"ok": True}

    # --- edits ---

    def accion_municipio(self, d: dict) -> dict:
        with self.lock:
            a = d.get("accion")
            if a == "crear":
                m = cat_mod.crear_municipio(self.catalogo, d.get("nombre", ""))
            else:
                m = cat_mod.municipio(self.catalogo, d.get("id", ""))
                if not m:
                    raise cat_mod.ErrorCatalogo("No encontré ese municipio.")
                if a == "editar":
                    nombre = (d.get("nombre") or "").strip()
                    if nombre:
                        otro = cat_mod.municipio(self.catalogo, nombre)
                        if otro and otro is not m:
                            raise cat_mod.ErrorCatalogo(f"Ya existe {otro['nombre']}.")
                        m["nombre"] = nombre
                    if "activo" in d:
                        m["activo"] = bool(d["activo"])
                elif a == "eliminar":
                    if m["sectores"]:
                        raise cat_mod.ErrorCatalogo("Tiene barrios o veredas. Desactívalo, o elimínalos primero.")
                    self.catalogo["municipios"].remove(m)
                else:
                    raise cat_mod.ErrorCatalogo("Acción desconocida.")
            self.guardar()
            return {"ok": True, "id": m["id"]}

    def accion_sector(self, d: dict) -> dict:
        with self.lock:
            a = d.get("accion")
            mun = cat_mod.municipio(self.catalogo, d.get("municipioId", ""))
            if not mun:
                raise cat_mod.ErrorCatalogo("No encontré el municipio.")
            if a == "crear":
                s = cat_mod.crear_sector(mun, d.get("nombre", ""), d.get("tipo", "barrio"))
                self.guardar()
                return {"ok": True, "id": s["id"]}
            s = next((x for x in mun["sectores"] if x["id"] == d.get("id")), None)
            if not s:
                raise cat_mod.ErrorCatalogo("No encontré ese barrio o vereda.")
            if a == "editar":
                cat_mod.editar_sector(mun, s, d.get("nombre"), d.get("tipo"), d.get("activo"))
            elif a == "eliminar":
                mun["sectores"].remove(s)
            elif a == "unir":
                destino = next((x for x in mun["sectores"] if x["id"] == d.get("destinoId")), None)
                if not destino:
                    raise cat_mod.ErrorCatalogo("Elige con cuál unirlo.")
                cat_mod.unir(mun, destino, s)
            elif a == "alias_agregar":
                cat_mod.agregar_alias(s, d.get("alias", ""))
            elif a == "alias_quitar":
                cat_mod.quitar_alias(s, d.get("alias", ""))
            else:
                raise cat_mod.ErrorCatalogo("Acción desconocida.")
            self.guardar()
            return {"ok": True}

    def accion_pendiente(self, d: dict) -> dict:
        with self.lock:
            a = d.get("accion")
            if a == "crear_todos":
                minimo = max(1, int(d.get("minVeces", 3)))
                r = cat_mod.crear_pendientes(self.catalogo, self.pendientes(bool(d.get("todos"))), minimo)
                self.guardar()
                return {"ok": True, **r}
            mun = cat_mod.municipio(self.catalogo, d.get("municipioId", ""))
            if not mun:
                raise cat_mod.ErrorCatalogo("No encontré el municipio.")
            nombre = d.get("nombre", "")
            if a == "crear":
                cat_mod.crear_sector(mun, d.get("nuevoNombre") or nombre, d.get("tipo", "barrio"),
                                     [nombre, *d.get("variantes", [])])
            elif a == "alias":
                s = next((x for x in mun["sectores"] if x["id"] == d.get("destinoId")), None)
                if not s:
                    raise cat_mod.ErrorCatalogo("Elige a qué lugar corresponde.")
                for v in [nombre, *d.get("variantes", [])]:
                    cat_mod.agregar_alias(s, v)
            elif a == "ignorar":
                for v in [nombre, *d.get("variantes", [])]:
                    cat_mod.ignorar(mun, v)
            else:
                raise cat_mod.ErrorCatalogo("Acción desconocida.")
            self.guardar()
            return {"ok": True}

    def accion_corte(self, d: dict) -> dict:
        with self.lock:
            c = self.cortes.get(d.get("id", ""))
            if not c:
                raise cat_mod.ErrorCatalogo("No encontré ese corte.")
            a = d.get("accion")
            if a == "cancelar":
                c["estado"] = "cancelado"
                c.pop("canceladoPor", None)  # by hand: a re-import must not undo it
            elif a == "restaurar":
                c["estado"] = "programado"
                c.pop("canceladoPor", None)
            elif a == "eliminar":
                del self.cortes[c["id"]]
            else:
                raise cat_mod.ErrorCatalogo("Acción desconocida.")
            self.guardar()
            return {"ok": True}

    def guardar_config(self, d: dict) -> dict:
        with self.lock:
            for k in ("repo", "rama"):
                if k in d:
                    self.config[k] = str(d[k]).strip()
            if d.get("token"):  # empty means "keep the current one"
                self.config["token"] = str(d["token"]).strip()
            if d.get("borrarToken"):
                self.config["token"] = ""
            self._escribir(self.carpeta / "config.json", self.config)
        return {"ok": True}


def crear_servidor(estado: Estado, puerto: int = 0) -> tuple[ThreadingHTTPServer, str]:
    clave_sesion = secrets.token_urlsafe(24)
    web = carpeta_web()

    class Manejador(BaseHTTPRequestHandler):
        server_version = "SinLuzAdmin"

        def log_message(self, *args):  # keep the console readable
            pass

        def _host_valido(self) -> bool:
            host = (self.headers.get("Host") or "").split(":")[0]
            return host in ("127.0.0.1", "localhost")

        def _json(self, datos, codigo=HTTPStatus.OK):
            cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(cuerpo)

        def _autorizado(self) -> bool:
            if not self._host_valido() or not secrets.compare_digest(self.headers.get("X-Clave", ""), clave_sesion):
                self._json({"error": "Sesión no válida. Cierra esta pestaña y abre el panel otra vez."}, HTTPStatus.FORBIDDEN)
                return False
            return True

        def _cuerpo(self) -> bytes:
            n = int(self.headers.get("Content-Length") or 0)
            if n > MAX_SUBIDA:
                raise cat_mod.ErrorCatalogo("El archivo es demasiado grande.")
            return self.rfile.read(n)

        def do_GET(self):
            u = urllib.parse.urlparse(self.path)
            q = urllib.parse.parse_qs(u.query)
            todos = q.get("todos", ["0"])[0] == "1"
            if not u.path.startswith("/api/"):
                return self._estatico(u.path)
            if not self._autorizado():
                return
            rutas = {
                "/api/estado": lambda: estado.resumen(),
                "/api/catalogo": lambda: estado.catalogo,
                "/api/pendientes": lambda: estado.pendientes(todos),
                "/api/cortes": lambda: estado.lista_cortes(todos),
            }
            if u.path not in rutas:
                return self._json({"error": "No existe"}, HTTPStatus.NOT_FOUND)
            with estado.lock:
                self._json(rutas[u.path]())

        def do_POST(self):
            u = urllib.parse.urlparse(self.path)
            if not self._autorizado():
                return
            try:
                if u.path == "/api/importar":
                    nombre = urllib.parse.unquote(self.headers.get("X-Archivo", "archivo.xlsx"))
                    return self._json(estado.importar(nombre, self._cuerpo()))
                d = json.loads(self._cuerpo() or b"{}")
                rutas = {
                    "/api/municipio": estado.accion_municipio,
                    "/api/sector": estado.accion_sector,
                    "/api/pendiente": estado.accion_pendiente,
                    "/api/corte": estado.accion_corte,
                    "/api/config": estado.guardar_config,
                    "/api/publicar": lambda _d: estado.publicar(),
                    "/api/traer": lambda _d: estado.traer(),
                }
                if u.path not in rutas:
                    return self._json({"error": "No existe"}, HTTPStatus.NOT_FOUND)
                self._json(rutas[u.path](d))
            except (cat_mod.ErrorCatalogo, ErrorGitHub, ValueError) as e:
                self._json({"error": str(e)}, HTTPStatus.BAD_REQUEST)
            except Exception as e:  # report instead of dropping the connection
                self._json({"error": f"Error inesperado: {e}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

        def _estatico(self, ruta: str):
            if not self._host_valido():
                return self._json({"error": "Host no válido"}, HTTPStatus.FORBIDDEN)
            nombre = "index.html" if ruta in ("/", "") else ruta.lstrip("/")
            archivo = (web / nombre).resolve()
            if web.resolve() not in archivo.parents or not archivo.is_file():
                return self._json({"error": "No existe"}, HTTPStatus.NOT_FOUND)
            cuerpo = archivo.read_bytes()
            self.send_response(HTTPStatus.OK)
            tipo = mimetypes.guess_type(archivo.name)[0] or "application/octet-stream"
            if tipo.startswith("text/") or tipo.endswith("javascript"):
                tipo += "; charset=utf-8"
            self.send_header("Content-Type", tipo)
            self.send_header("Content-Length", str(len(cuerpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(cuerpo)

    srv = ThreadingHTTPServer(("127.0.0.1", puerto), Manejador)
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/#{clave_sesion}"
