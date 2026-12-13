"""SinLuz admin panel launcher: `python -m admin` from the repo root, or SinLuzAdmin.exe."""
import sys
import webbrowser

from admin.servidor import Estado, carpeta_datos, crear_servidor


def main() -> None:
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    estado = Estado(carpeta_datos())
    srv, url = crear_servidor(estado, puerto)
    print("Panel de SinLuz abierto en tu navegador.", flush=True)
    print(f"Si no se abrió, copia esta dirección: {url}")
    print(f"Datos de trabajo en: {estado.carpeta}")
    print("Cierra esta ventana para apagar el panel.", flush=True)
    webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
