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
   - Reimportar un archivo no duplica nada. Ver [Volver a subir un archivo](#volver-a-subir-un-archivo).
3. **Por revisar:** nombres que no están en el catálogo. Para cada uno:
   - **Crear:** es un lugar nuevo.
   - **Es el mismo que…:** es otra forma de escribir uno que ya existe ("Santa Ines" = "Santa Inés").
   - **Ignorar:** no es un lugar, por ejemplo "Zn Rural Santander" listado en Caldono.
4. **Cortes:** si sabes de una cancelación (la empresa no las publica), márcala.
5. **Publicar.**

## Volver a subir un archivo

Cada corte se identifica por su consignación y su día. Al subir de nuevo un archivo:

| Qué pasó en el archivo | Qué hace el panel | Columna |
|---|---|---|
| Nada cambió | No toca nada; una cancelación hecha a mano se respeta | Iguales |
| Cambió la hora o los barrios de un corte | Lo reemplaza y lo marca **Modificado** | Cambiados |
| Trae cortes nuevos | Los agrega | Nuevos |
| Ya no trae un corte que tenía (lo quitaron o lo pasaron a otro día) | Lo marca **Cancelado**: los archivos de una semana conservan su nombre cuando la empresa los corrige | Retirados |
| Vuelve a traer un corte que había retirado | Lo restaura como **Modificado** | Iguales |

Un archivo que no se puede leer, o que no trae ningún corte, nunca cancela nada.

## Catálogo (Lugares)

- **Desactivar** oculta un municipio o un lugar del selector de la app. Los cortes se siguen publicando.
- **Renombrar** no cambia el identificador, así quien ya lo eligió sigue recibiendo avisos.
- **Unir** junta dos lugares duplicados: las formas de escribir del que desaparece pasan al que queda.
- **Eliminar** solo cuando estés seguro. Quien lo tenga elegido deja de recibir avisos.

Mayúsculas: el panel escribe los nombres como en español, "Villa del Sur", "13 de Octubre", "La Corona II". Los artículos conservan su mayúscula porque son parte del nombre ("Campestre La Rioja"). Desde la versión 1.0.2, al abrir el panel por primera vez se corrigen solos los nombres que hizo una versión anterior; después solo falta **Publicar**. Lo que no es de mayúsculas ("L A Esperanza", "Cond") se corrige a mano con **Renombrar**, o con **Unir** si el lugar ya existe bien escrito.

## Construir el catálogo desde el histórico

En *Por revisar*, marca *Incluir todo el historial* y usa *Crear automáticamente* (3 veces o más).

Con los 175 Excel de 2024 a 2026 (6.619 cortes) el resultado fue:
- Unos 8.900 lugares creados.
- 493 nombres guardados como errores de escritura de un lugar existente.
- El 88 % de las menciones de los cortes emparejadas con el catálogo.

Lo que queda por revisar son nombres que salieron una o dos veces. Sus cortes se publican igual, con el texto; solo falta poder elegirlos en la app.

## Qué se publica

- `data/cauca/catalogo.json`: el catálogo completo, con todas las formas de escribir cada lugar. Lo usa el panel en otros PC.
- `data/cauca/lugares.json`: lo que descarga la app. Solo municipios y lugares activos, sin las variantes; pesa unos 90 KB comprimido.
- `data/cauca/cortes.json`: cortes desde ayer en adelante. `sectores` usa el nombre del catálogo cuando el lugar se conoce, y `sectorIds` va alineado (el id, o `null` si no está en el catálogo). La app empareja por id.

Un archivo que no cambió no se vuelve a subir.

Nunca se publican las columnas de clientes especiales ni el usuario de la consignación.

## Avisos a los teléfonos

Al **Publicar**, GitHub compara los cortes nuevos con los de la publicación anterior y avisa por Firebase a los teléfonos que siguen cada barrio afectado (workflow `Avisos`, script `scripts/avisos/enviar.py`).

| Evento | Aviso | Quién lo recibe |
|---|---|---|
| Corte nuevo | "Corte de luz en Villa del Sur" + día y horario | Quien tiene activado "Cuando programen un corte" |
| Cambio de horario o de día | "Cambió el corte en Villa del Sur" + horario nuevo y anterior | Quien tiene activado "Cuando cambien o cancelen un corte" |
| Cancelación | "Cancelaron el corte en Villa del Sur" | Igual que el anterior |

- Antes de enviar, espera a que GitHub Pages ya sirva el archivo nuevo (hasta 10 minutos), para que el teléfono que se actualiza con el aviso no reciba la copia vieja.
- Si un corte toca dos barrios de la misma persona, le llega un solo aviso.
- Los recordatorios de un día y una hora antes no se envían desde aquí: los programa cada teléfono al recibir los datos.
- Los lugares que no están en el catálogo (pendientes en **Por revisar**) no reciben avisos: nadie puede elegirlos en la app.
- Volver a publicar sin cambios no envía nada.

**Probar sin molestar a nadie:** en GitHub, pestaña **Actions** → **Avisos** → **Run workflow**. Con **Solo mostrar** marcado, lista los avisos de la última publicación sin enviarlos. Con un **Id del lugar** (municipio, tipo y nombre en minúsculas, sin tildes y unidos con `_`, por ejemplo `popayan__barrio__villa_del_sur`), envía un aviso de prueba solo a quien sigue ese lugar.

La clave de Firebase está en el secreto `FIREBASE_CUENTA` del repositorio. No se guarda en el panel ni en ningún PC.

## Publicar una versión de la app

1. En `mobile/app.json`, sube `version` (por ejemplo `1.0.1`) y `android.versionCode` en 1. Si no subes el `versionCode`, Android no deja actualizar.
2. Haz commit en `main` y crea la etiqueta `app-v1.0.1`. GitHub Actions arma el APK, lo firma y lo publica en **Releases**.
3. El QR para compartir apunta a `https://github.com/andresmrz/Sin-Luz/releases/latest/download/SinLuz.apk`, que siempre descarga la versión pública más nueva. No hace falta cambiarlo al publicar.
4. Para una prueba que no se reparte, usa una etiqueta con `prueba`, por ejemplo `app-v1.0.1-prueba1`. Sale como versión previa.

La clave de firma está en los secretos `FIRMA_ALMACEN` y `FIRMA_CLAVE` del repositorio, con una copia que guarda el dueño fuera del repositorio. Sin esa misma clave no se pueden publicar actualizaciones: los teléfonos rechazan una versión firmada con otra.
