# Panel de administración

Programa para Windows que convierte los Excel de mantenimientos en los datos que lee la app, y que sirve para cuidar el catálogo de municipios, barrios y veredas. No tiene servidor ni costo: corre en tu PC y publica en el repositorio de GitHub.

```
Excel bajados a mano ──▶ SinLuzAdmin.exe (tu PC) ──Publicar──▶ GitHub: data/cauca/*.json ──▶ app
```

## Conseguir el programa

- **Desde internet:** pestaña *Releases* del repositorio → `SinLuzAdmin.exe`. El flujo `.github/workflows/admin.yml` lo construye al subir una etiqueta `admin-v1.0.0`, o a mano desde *Actions*.
- **Construirlo en tu PC:** `powershell -ExecutionPolicy Bypass -File admin\construir.ps1`, que deja el resultado en `dist\SinLuzAdmin.exe`.
- **Sin construir:** desde la raíz del repo, `pip install -r admin/requirements.txt` y luego `python -m admin`.

Windows puede advertir que el programa no está firmado: *Más información → Ejecutar de todas formas*.

Al abrirlo aparece una ventana negra y el panel se abre en el navegador. Cerrar la ventana apaga el panel.

## Primera vez en un PC

1. **Ajustes:** escribe el repositorio (`usuario/Sin-Luz`) y pega un token de GitHub.
   - Tipo *fine-grained*, solo para ese repositorio, con permiso *Contents: Read and write*.
   - Se guarda únicamente en ese PC, en `%APPDATA%\SinLuzAdmin\config.json`.
2. Si ya publicaste antes desde otro PC, usa **Traer datos publicados**.

## Uso semanal

1. **Descarga** los Excel nuevos de la página de mantenimientos.
2. **Sincronizar:** arrástralos (o una carpeta completa).
   - Se procesan del más viejo al más nuevo.
   - Reimportar un archivo no duplica nada.
3. **Por revisar:** nombres que no están en el catálogo. Para cada uno:
   - **Crear:** es un lugar nuevo.
   - **Es el mismo que…:** es otra forma de escribir uno que ya existe ("Santa Ines" = "Santa Inés").
   - **Ignorar:** no es un lugar, por ejemplo "Zn Rural Santander" listado en Caldono.
4. **Cortes:** si sabes de una cancelación (la empresa no las publica), márcala.
5. **Publicar.**

## Catálogo (Lugares)

- **Desactivar** oculta un municipio o un lugar del selector de la app. Los cortes se siguen publicando.
- **Renombrar** no cambia el identificador, así quien ya lo eligió sigue recibiendo avisos.
- **Unir** junta dos lugares duplicados: las formas de escribir del que desaparece pasan al que queda.
- **Eliminar** solo cuando estés seguro. Quien lo tenga elegido deja de recibir avisos.

## Construir el catálogo desde el histórico

En *Por revisar*, marca *Incluir todo el historial* y usa *Crear automáticamente* (3 veces o más).

Con los 175 Excel de 2024 a 2026 (6.619 cortes) el resultado fue:
- Unos 8.900 lugares creados.
- 493 nombres guardados como errores de escritura de un lugar existente.
- El 88 % de las menciones de los cortes emparejadas con el catálogo.

Lo que queda por revisar son nombres que salieron una o dos veces. Sus cortes se publican igual, con el texto; solo falta poder elegirlos en la app.

## Qué se publica

- `data/cauca/catalogo.json`: municipios y lugares, con id, nombre, tipo, activo y formas de escribirlo.
- `data/cauca/cortes.json`: cortes desde ayer en adelante. Cada corte incluye `sectorIds` (los lugares del catálogo afectados) además del texto de los sectores.

Nunca se publican las columnas de clientes especiales ni el usuario de la consignación.
