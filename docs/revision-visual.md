# Revisión visual y mecánica: 2026-12-12

Emulador **Pixel_9_API_30** (Android 11, 1080 × 2424), Expo Go, Expo SDK 58. Datos de prueba de `mobile/src/data/mock.ts`.
Capturas en [capturas/](capturas/).

## Pantallas revisadas

| Pantalla | Claro | Oscuro | Estados vistos |
|---|---|---|---|
| Bienvenida: municipio | ✓ | — | con datos |
| Bienvenida: barrios | ✓ [02](capturas/02-barrios.png) | — | con selección |
| Mi barrio | ✓ [04](capturas/04-mi-barrio.png) | ✓ [12](capturas/12-oscuro-mi-barrio.png) | con datos, sin cortes [10](capturas/10-sin-cortes.png), sin conexión con datos guardados [11](capturas/11-sin-conexion.png) |
| Detalle del corte | ✓ [05](capturas/05-detalle.png) | ✓ [13](capturas/13-oscuro-detalle.png) | con datos |
| Cortes | ✓ [06](capturas/06-cortes.png) | ✓ [14](capturas/14-oscuro-cortes.png) | con datos, modificado, cancelado |
| Ajustes | ✓ [07](capturas/07-ajustes.png) | — | aviso con Deshacer [08](capturas/08-deshacer.png) |
| Barrios (modal) | ✓ | ✓ [16](capturas/16-descartar.png) | confirmar descarte |

## Prueba del primer vistazo (Mi barrio)

1. Ancla: el horario `8:00 a. m.` a tamaño display. ✓
2. Tarea: saber cuándo se va la luz. ✓
3. Identidad: la franja de 24 h. ✓
4. Siguiente acción: "Ver sectores y motivo". ✓

## Control mecánico

- `tsc --noEmit`: sin errores.
- `expo lint`: sin errores (una excepción documentada en `src/lib/avisos.ts`: falso positivo de `import/namespace`).
- `expo-doctor`: 20/20.
- Grep del skill: sin colores sueltos fuera del tema, sin `SafeAreaView` de react-native, sin rellenos mágicos, sin degradados, sin emojis, sin mayúsculas sostenidas. Tamaños de letra: 12, 14, 16, 20 y 40 (cinco).
- `ScrollView` con `.map`: solo listas cortas y acotadas (barrios del usuario, sectores de un corte, 4 opciones de prueba).
- Un `Alert`: confirmación de descartar cambios, permitido por la regla R-DL1.

## Encontrado y corregido

1. Doble punto tras "p. m." ("2:00 p. m.."). Se agregó `frase()` para cerrar oraciones sin repetir el punto.
2. El título de Mi barrio ocupaba dos líneas. Ahora la fecha va atenuada arriba y el título es "Mañana se va la luz".
3. La franja de ejemplo de la bienvenida mostraba la marca "Ahora". Se ocultó con `mostrarAhora={false}`.
4. En modo oscuro, el bloque de la franja mínima casi no se distinguía de la pista. Ahora usa el color del texto.
5. **Fallo real:** en el modal de barrios, "Descartar" volvía a abrir el diálogo y no dejaba salir. La protección ahora se desactiva antes de reenviar la acción de volver.
6. Lint: las animaciones pasaron a `shared.set()/get()` (Reanimated 4) y se quitó un `setState` dentro de un efecto en `cortes.tsx`.

## Pendiente (no se pudo verificar en esta sesión)

- **Texto grande del sistema** (escala de fuente 1.3 o más): falta probarlo.
- **Diálogo del permiso de notificaciones:** Android 11 concede el permiso sin preguntar. Hay que probarlo en Android 13 o superior.
- **Recordatorios locales y el toque que abre el detalle:** están programados en el código, pero falta verlos dispararse en un dispositivo.
- **Diálogos nativos en modo oscuro:** en Expo Go salen claros; en el APK propio deberían seguir el tema.
- **La barra de navegación de Android 11** se ve blanca bajo la app; en SDK 58 ya no se le puede cambiar el color.
- **Estado "cargando":** solo se vio de forma breve; el modo de prueba "Conexión lenta" sirve para revisarlo con calma.
