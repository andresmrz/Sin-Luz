# SinLuz: plan de trabajo

App móvil que avisa de los cortes de luz programados en tu barrio. Empieza en el Cauca y está pensada para crecer por región.

**Costo objetivo:** $0. Usa GitHub Actions, GitHub Pages, Firebase Cloud Messaging y un APK distribuido directamente.
**Stack:** Expo (React Native) + TypeScript + Expo Router. Android es la plataforma principal; iOS queda para después.

---

## Fase 0. Preparación
- [x] Repositorio git (ya existía, con commit inicial)
- [ ] Actualizar Node a 22.13 o superior (Expo SDK 58 lo exige; hoy está en 22.12 y avisa)
- [x] Crear el proyecto Expo en `mobile/` con TypeScript y Expo Router (SDK 58)
- [x] Verificar que el emulador `Pixel_9_API_30` arranca y corre Expo Go
- [x] Preparar datos de prueba realistas (`mobile/src/data/mock.ts`) con el mismo formato que usará el scraper

## Fase 1. Dirección de diseño (skill taste-mobile-app-skill, fases 0–5)
- [x] Lectura de la app (App Read) y supuestos
- [x] Proponer 2–3 direcciones visuales → `docs/direcciones-diseno.md`
- [x] **Tú eliges una dirección** → B, Franja del día
- [x] Escribir `MOBILE-DESIGN.md`: identidad, Visual DNA, tokens (color claro/oscuro, tipografía, espaciado, radios), iconografía, movimiento, voz del texto
- [x] Definir la navegación: rutas, tabs, sheets, deep links desde notificaciones
- [x] Hacer el inventario de pantallas, con arquetipo, punto focal, acción principal y los 4 estados (cargando, vacío, error, con datos)

## Fase 2. Construcción de la interfaz con datos de prueba
- [x] Tema y tokens en `mobile/src/theme/`, sin colores sueltos en las pantallas
- [x] Componentes base: fila de corte, franja horaria y selector de barrio
- [x] Pantallas:
  - Bienvenida: elegir municipio y barrios (sin registro)
  - Mi barrio: el próximo corte que te afecta
  - Detalle del corte: horario, sectores, motivo y fuente
  - Todos los cortes: por municipio, con búsqueda
  - Ajustes: barrios, recordatorios (24 h y 1 h), fuente de datos
- [x] Permiso de notificaciones pedido después de elegir barrio, nunca al abrir la app
- [x] Modo oscuro y movimiento reducido (texto grande: pendiente de probar)

## Fase 3. Revisión visual en el emulador
- [x] Capturas de cada pantalla en sus 4 estados, en modo claro y oscuro
- [x] Control mecánico: tipos, safe areas, teclado y búsqueda de patrones genéricos (grep del skill)
- [x] Control visual: las 10 preguntas del skill y la prueba del primer vistazo
- [x] Una ronda de corrección → ver `docs/revision-visual.md`

## Fase 4. Datos reales
- [x] HTML de la página y 18 Excel de muestra analizados (ver `docs/fuente-datos.md`)
- [x] Lector del listado `scrapers/ceo/listado.py` y normalizador `scrapers/ceo/normalizar.py` (Excel → `cortes.json`)
- [x] Decidido: semi-manual. Panel de administración `admin/` (SinLuzAdmin.exe): importar Excel, revisar nombres, catálogo, cortes y publicar (ver `docs/admin.md`)
- [x] Catálogo de barrios por municipio, con variantes de escritura (se construye desde el histórico en el panel)
- [x] Configurar token y hacer la primera publicación a `data/cauca/`
- [x] La app lee `lugares.json` y `cortes.json` publicados y empareja por `sectorIds` (probado en el emulador con datos reales)
- [x] Reimportar un archivo corregido cancela los cortes que ya no trae (panel 1.0.1)
- [x] Publicar con el panel 1.0.1 para que GitHub tenga `lugares.json` y el formato nuevo de `cortes.json`
- [x] Publicar el JSON con GitHub Pages; la app lo lee desde ahí
- [x] Primer release del panel: etiqueta `admin-v1.0.0` → `SinLuzAdmin.exe` en Releases

## Fase 5. Notificaciones
- [x] Proyecto Firebase y FCM en la app (`@react-native-firebase/messaging`, solo Android)
- [x] Temas por lugar: `n.<id>` cortes nuevos, `c.<id>` cambios y cancelaciones
- [x] Workflow `Avisos`: compara con la publicación anterior y envía nuevo / cambio / cancelado
- [ ] Probar el aviso de punta a punta en un teléfono real
- [x] Recordatorios locales 24 h y 1 h antes, programados en el teléfono (falta probarlos en un dispositivo)
- [x] Al tocar la notificación, abrir el detalle del corte (deep link)

## Fase 6. Distribución
- [x] Ícono y pantalla de carga
- [x] Generar el APK en GitHub Actions, firmado con la clave propia (secretos `FIRMA_ALMACEN` y `FIRMA_CLAVE`)
- [x] Publicar en GitHub Releases (etiqueta `app-v*`)
- [ ] Link o código QR para compartir
- [ ] Play Store (USD 25, pago único): todo listo en el código y la ficha, ver docs/play-store/README.md. Falta crear la cuenta y la prueba cerrada de 14 días

---

## Reglas del proyecto
- No usar el nombre ni la marca de la electrificadora en la app. Citar la fuente con un link a la publicación original.
- No pedir datos personales: no hay registro y la suscripción es por topic.
- Toda pantalla tiene sus 4 estados antes de darla por terminada.
