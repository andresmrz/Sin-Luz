# Fuente de datos: mantenimientos programados

Análisis de `data_sources/body_anios.html` y `data_sources/body_documentos.html` (copias locales, ignoradas por git).

## Cómo está publicada la información

La página `https://www.ceoesp.com.co/mantenimientos-programados` es un **Document Library de Liferay**.

1. **Raíz:** una carpeta por año, cada una con un id numérico.

   | Año | Id carpeta |
   |---|---|
   | 2026 | 15868310 |
   | 2025 | 10101438 |
   | 2024 | 4381959 |
   | 2023 | 1502685 |
   | 2022 | 1211717 |
   | 2017 a 2021 | 1211702 a 1211714 |

   También hay una carpeta "Información del servicio" (1141545), que no es de cortes.

2. **Carpeta del año:** un `.xlsx` por semana. En 2026 hay 59 archivos (51 semanas más los extraordinarios), con 20 por página.

3. **Descarga directa** de cada archivo:
   `https://www.ceoesp.com.co/documents/1058814/<idCarpeta>/<nombre>.xlsx/<uuid>?t=<ms>&download=true`
   - `uuid` identifica el documento.
   - `t` cambia cuando reemplazan el archivo, así que sirve para detectar correcciones y volver a descargar.

## Cómo pedir solo lo nuevo

Con estos parámetros la **página 1 trae siempre las semanas más recientes**:

```
/mantenimientos-programados/-/document_library/jxek/view/<idCarpeta>
  ?..._jxek_orderByCol=modifiedDate&..._jxek_orderByType=desc&..._jxek_deltaEntry=20&..._jxek_curEntry=1
```

(`scrapers/ceo/listado.py` → `url_carpeta()`). Al cambiar de año hay que mirar también la carpeta nueva: la última semana de diciembre puede quedar en la carpeta del año siguiente.

## Patrones en los nombres de archivo

| Tipo | Ejemplo | Lo que se extrae |
|---|---|---|
| Semanal | `51 - FR.279 Mantenimientos del 14 al 20 de diciembre de 2026.xlsx` | semana 51, 14 al 20 de diciembre |
| Semanal entre dos meses | `49 - FR.279 Mantenimientos del 30 de noviembre al 6 de diciembre de 2026.xlsx` | 30 de noviembre al 6 de diciembre |
| Extraordinario de dos días | `42 - FR.279 Mantenimeinto _Extraordinario 15 y 16  de octubre de 2026.xlsx` | 15 y 16 de octubre, extraordinario |
| Extraordinario de un día | `37- FR.279 Programación_Mantenimientos_Extraordinario  09  Septiembre de 2026.xlsx` | 9 de septiembre, extraordinario |

Variaciones que el parser ya tolera:
- **Errores de tipeo:** "Mantenimeinto".
- **Separadores mezclados:** guion bajo, espacios dobles, el guion pegado en `37-`.
- **Formato de fecha:** "09 Septiembre" sin "de".
- **Un extraordinario comparte el número de semana** con el semanal (hay dos archivos con 42 y dos con 37).
- **Ningún nombre trae el municipio**: hay que leerlo dentro del Excel.

El código **FR.279** parece ser el formato interno de la empresa: es el mismo en todos los archivos.

## Contenido de los Excel

Analizados 18 archivos (2024, 2025 y 2026, semanales y extraordinarios): 385 filas. Herramientas:

```bash
python -I scrapers/ceo/analizar.py data_sources/xlsx/*.xlsx      # perfil de columnas
python -I scrapers/ceo/normalizar.py data_sources/xlsx/*.xlsx --salida cortes.json --desde 2026-12-13
```

### Plantilla: idéntica en los 18 archivos

- Una hoja útil (la primera). Un archivo traía una segunda hoja de trabajo (`Hoja10`, con `#N/A`): se ignora.
- Filas 1–4: membrete con el logo (una imagen), "CÓDIGO: FR.279", "VERSIÓN: 04".
- Fila 5 (combinada A5:I7): un párrafo con la semana. **No es confiable**: el extraordinario del 15–16 de octubre dice "semana del 12 al 18". Las fechas se toman de las filas.
- Fila 8: encabezado. Desde la fila 9: una fila por corte, hasta la primera fila vacía.

| Col | Encabezado | Cómo viene | Uso en la app |
|---|---|---|---|
| A | CONSIGNACIÓN (ES) | `2026-1234_USUARIO`: año-número + `_` + usuario de quien la registró | Parte del `id`. **El usuario se descarta** (es un dato personal) |
| B | FECHA DE CORTE | Texto `dd/mm/aaaa`, a veces con espacio al final | Fecha de `inicio` y `fin` |
| C | HORA DE CORTE | Texto `hh:mm a.m.` / `p.m.` | `inicio` (zona -05:00) |
| D | HORA DE RECONEXIÓN | Igual que C | `fin` |
| E | DURACIÓN HORAS | `8 HORAS `, `1 HORA 30 MINUTOS` | Solo para validar y corregir C/D |
| F | MUNICIPIO | Mayúsculas, texto libre | `municipio`, normalizado al nombre oficial |
| G | ÁREAS AFECTADAS | `Barrios: A, B, C. Veredas: D, E.` | `sectores` (y `barrios` / `veredas` por separado) |
| H | CLIENTES ESPECIALES COMPAÑÍA | `Ceo.: 123456789.: Nombre` | **No se usa**: números de cuenta y nombres de personas |
| I | CLIENTES ESPECIALES OTROS COMERCIALIZADORES | Igual que H | **No se usa** |

### Lo que la fuente no trae

- **Motivo:** no hay columna. El normalizador pone "Mantenimiento programado", que es lo que dice el título del formato.
- **Circuito:** no hay. Se deja vacío.
- **Cancelaciones:** no se publican. Un corte cancelado simplemente no aparece en el siguiente archivo. Solo se detecta "modificado" cuando un archivo más nuevo vuelve a publicar la misma consignación para el mismo día con otros datos.

### Volumen

- Semanas normales: 20 a 42 cortes. Fin de año y extraordinarios: 1 a 10.
- Incluyen sábados y domingos algunas semanas.
- Popayán (94 de 390), Santander de Quilichao (58), Patía (33), Piendamó - Tunía (30), Caldono (28) y Cajibío (23) concentran la mayoría. En total aparecen 31 de los 42 municipios.
- Sectores por corte: la mitad tiene 3 o menos, pero hay cortes con más de 300 (zonas rurales de Caldono, Santander, Inzá).

### Errores de llenado encontrados y cómo se tratan

| Patrón | Ejemplo | Tratamiento |
|---|---|---|
| a.m./p.m. invertido | `08:00 p.m.` → `05:00 p.m.`, "9 HORAS" | Si la duración declarada cuadra con a.m., se corrige y se avisa |
| Dígito de más | `09:000 a.m.` | Se toleran dígitos extra en los minutos |
| Duración aproximada | "7 HORAS 59 MINUTOS" para 8:00–16:00 | Tolerancia de 5 minutos; mandan las horas |
| Municipio sin tilde o junto | `VILLARICA`, `GUACHENE`, `SANTANDER QUILICHAO`, `PIENDAMO - TUNIA` | Comparación sin tildes ni espacios contra los 42 oficiales |
| Varios municipios en una fila | `CALDONO - JAMBALO`, `SUÁREZ-  BUENOS AIRES` | Un corte por municipio, con los mismos sectores |
| Una consignación en varias filas el mismo día | Varios municipios o varias franjas (8:30, 10:30, 15:00) | El `id` lleva consignación + fecha y hora + municipio |
| Misma consignación en semanas distintas | `2026-2402` el 22/10, 12/11 y 26/11 | Son cortes distintos (trabajo por etapas o reprogramado); fecha distinta = id distinto |
| Áreas vacías | Filas que solo listan grandes clientes de otro comercializador | Se descartan con aviso: no hay barrio que mostrar |
| Datos de clientes dentro de las áreas | `Holaya Herrera];987654321.: Nombre Apellido` | Se borra todo patrón `número.: texto` |
| Etiquetas mal escritas | `BARRIOS`, `Barrio`, `Vereda`, `os:` (cortado), `Veredas` después de coma o `[` | Etiquetas sin distinguir mayúsculas; lo que no tiene etiqueta cuenta como barrio |
| Municipio entre corchetes | `Picacho [Caldono]`, `(Finca El Rodero)` | Se quitan los corchetes y paréntesis |
| Direcciones pegadas al barrio | `Ciudad Modelo Cra 24 Cll 5 154`, `Cr 3 # 5A154` | Se corta desde `Cra/Cl/Calle/Diag/Casa…` + número |
| Repetidos dentro del texto | El mismo barrio 3 veces en un corte | Se quitan duplicados sin distinguir tildes ni mayúsculas |
| Abreviaturas con punto | `Urb. Versalles` | No parten el nombre |

### Pendiente para emparejar barrios

Los nombres de barrio son texto libre: hay 3.014 nombres distintos en 18 archivos, con variantes como `Santa Inés`/`Santa Ines`, `Narino`/`Nariño` o `Caloteno`. El usuario no escribe su barrio: lo elige de un catálogo. Por eso el catálogo de la app (`mobile/src/data/catalogo.ts`) debe:

1. Construirse a partir del histórico de estos archivos, agrupando por municipio y por `clave()` (sin tildes ni espacios).
2. Guardar por cada barrio sus variantes.
3. Emparejar los cortes con `clave()`, no con el texto exacto.

Necesita más histórico, por ejemplo todo 2025 y 2026.

## Riesgos

- **Bloqueo confirmado (2026-12-13):** la descarga directa con `curl` devuelve **403 "Access Denied" de Akamai** (`errors.edgesuite.net`), incluso con un User-Agent de navegador. El sitio filtra clientes automáticos en el CDN, no solo por el User-Agent, así que un descargador simple desde GitHub Actions no va a funcionar. Las opciones están en la tabla siguiente.

| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **Semi-manual** (recomendada para empezar) | Una vez por semana alguien descarga el Excel desde el navegador y lo deja en una carpeta; un script lo convierte a `cortes.json` y lo publica | La empresa publica un archivo por semana; no evade ninguna protección | Depende de una persona; los extraordinarios pueden salir con poco aviso |
| **Pedir acceso** | Escribir a la empresa y pedir un feed, un correo con el Excel o que permitan el acceso | Es lo más sólido a largo plazo | Depende de su respuesta |
| Navegador automatizado | Playwright desde tu PC | Automático | Akamai puede bloquearlo igual; equivale a saltarse una protección que la empresa puso a propósito |

- **Plan B anterior:** que el scraper corra desde tu PC (Programador de tareas) en lugar de GitHub Actions.
- **Formato:** que los Excel cambien de columnas entre semanas o años. El analizador sirve para vigilarlo.
