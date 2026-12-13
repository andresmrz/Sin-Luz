"""Read and write files of the data repository through the GitHub REST API.

No git install is needed on the PC running the panel: a fine-grained personal access token
with "Contents: read and write" on the single repository is enough.
"""
from __future__ import annotations

import base64
import json
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.github.com"


class ErrorGitHub(RuntimeError):
    pass


class Repo:
    def __init__(self, repo: str, token: str, rama: str = "main"):
        if not repo or "/" not in repo:
            raise ErrorGitHub("Escribe el repositorio como usuario/nombre.")
        if not token:
            raise ErrorGitHub("Falta el token de GitHub (Ajustes).")
        self.repo, self.token, self.rama = repo.strip(), token.strip(), (rama or "main").strip()

    def _pedir(self, metodo: str, ruta: str, cuerpo: dict | None = None) -> dict | None:
        url = f"{API}/repos/{self.repo}/contents/{urllib.parse.quote(ruta)}"
        if metodo == "GET":
            url += "?" + urllib.parse.urlencode({"ref": self.rama})
        datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
        req = urllib.request.Request(url, data=datos, method=metodo, headers={
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "SinLuz-Admin",
        })
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read() or b"null")
        except urllib.error.HTTPError as e:
            if e.code == 404 and metodo == "GET":
                return None
            detalle = e.read().decode("utf-8", "replace")[:300]
            if e.code in (401, 403):
                raise ErrorGitHub(f"GitHub rechazó el token ({e.code}). Revisa que tenga permiso de escritura en {self.repo}.") from e
            raise ErrorGitHub(f"GitHub respondió {e.code}: {detalle}") from e
        except urllib.error.URLError as e:
            raise ErrorGitHub(f"Sin conexión con GitHub: {e.reason}") from e

    def leer(self, ruta: str) -> tuple[str | None, str | None]:
        """(text, sha) of a file, or (None, None) if it does not exist yet."""
        r = self._pedir("GET", ruta)
        if not r:
            return None, None
        if r.get("encoding") == "base64" and r.get("content") is not None:
            return base64.b64decode(r["content"]).decode("utf-8"), r["sha"]
        # Files over 1 MB come without content; fetch the blob instead.
        req = urllib.request.Request(r["download_url"], headers={
            "Authorization": f"Bearer {self.token}", "User-Agent": "SinLuz-Admin"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read().decode("utf-8"), r["sha"]

    def escribir(self, ruta: str, texto: str, mensaje: str) -> str:
        """Create or replace a file; returns the commit URL ("" if the content was the same)."""
        actual, sha = self.leer(ruta)
        if actual == texto:
            return ""
        cuerpo = {
            "message": mensaje,
            "content": base64.b64encode(texto.encode("utf-8")).decode(),
            "branch": self.rama,
        }
        if sha:
            cuerpo["sha"] = sha
        r = self._pedir("PUT", ruta, cuerpo)
        return (r or {}).get("commit", {}).get("html_url", "")
