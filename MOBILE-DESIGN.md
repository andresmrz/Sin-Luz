---
version: 2
updated: 2026-12-21
stack: expo
platforms:
  ios: best-effort
  android: first-class
  web: none
posture: android-first
dials:
  expression: 5   # public utility that must feel native; the outage data earns its own identity
  motion: 3       # only state changes animate; one choreographed moment (the detail "lights out")
  density: 4      # few things per screen, readable with system text scaled up

visual_identity:
  territory: printed intercity bus timetable × a house going dark at dusk
  emotional_target: "plan the day calmly: I know when it goes out and when it comes back"
  not: a utility-company dashboard, an emergency alert app

references:
  - source: Android / Google hourly weather forecast
    principles:
      - type: composition
        observation: the day is a horizontal strip; the information lives in its shape, not in text
        principle: a time-based fact is read faster as a span on a line than as two numbers
        application: the 24 h day ruler on Mi barrio and on the outage detail
    do_not_copy: weather icons, horizontal scrolling of hours, temperature curve
  - source: Printed intercity bus timetable (Cauca terminals)
    principles:
      - type: typography
        observation: the departure time is the largest thing in each row, set in figures that line up; the destination is second
        principle: time is the primary datum and is set tabular, the place is secondary
        application: every outage row leads with the time window in Archivo tabular figures; sector names follow
      - type: hierarchy
        observation: no boxes, rows separated by rules and spacing
        principle: hierarchy by size, weight and position, never by containers
        application: no cards anywhere; hairline dividers between rows
    do_not_copy: printed table grid, column headers, paper texture
  - source: Android Settings
    principles:
      - type: surface
        observation: grouped rows, 56 dp, label plus value, switches at trailing edge
        principle: secondary configuration stays native and quiet
        application: Ajustes, municipality picker
    do_not_copy: system blue accent, icon chips on every row

visual_dna:
  composition: dashboard with one dominant module on Mi barrio; hero on detail; focused task in onboarding; list elsewhere; leading axis everywhere except the empty state line; anchors in the top third
  hierarchy: "level 1 time window by size (40) and position; level 2 the day ruler by position and contrast; level 3 date and sector by weight; everything else muted color. Never boxes."
  typography: Roboto (system) for UI; Archivo SemiBold/Bold only for times, dates and the day count, always tabular figures; sentence case everywhere
  imagery: none inside screens. The day ruler is the image. No photos, no illustrations, no lightning bolts. Brand mark only (icon, splash): an ink light bulb with an X cut out, on amber (chosen by the owner, 2026-12-13)
  color: neutral daylight surface, ink text, one amber accent as fill only (lit hours, primary button, selected state); ink also draws the outage block; red only for changed or cancelled outages
  surfaces: "open canvas; hairline dividers; zero cards. Filled shapes: the ruler, the tab bar and inline notes on surface-container, the pale amber selected states, and one floating button on Mis barrios (the only elevation)"
  shapes: controls and notes 12; filter chips 8; floating button 16; search field, tonal buttons, Seguir and the tab indicator are pills; the ruler and its outage block are square-cornered like a measuring rule; sheets platform default
  iconography: MaterialIcons 24 dp in chrome, search, notes and settings rows; 18 dp inside buttons and chips (bell for Seguir, check for selected); MaterialCommunityIcons only in the tab bar (filled when active, outlined otherwise); none inside outage rows
  motion: on detail open the outage block fills left to right once (250 ms); press scale 0.97; screen transitions native; nothing else; reduced motion makes it instant
  interaction: exact start and end are always written next to the ruler (no hidden tap); pull to refresh on Mi barrio and Cortes; remove a neighborhood with an Undo banner; one success haptic when alerts are turned on

composition:
  default_archetype: list
  allowed: [dashboard, hero, focused-task, list]
  prohibited: [feed, editorial, canvas, immersive]
  repetition_limits: "0 cards per viewport; max 2 sections sharing one grammar; 1 filled amber button per screen; 1 display-size element per screen"

colors:
  surface: "#F5F6F3"        # overcast daylight
  surface-alt: "#E6E8E3"    # unlit part of the ruler, search field
  text: "#16181B"           # ink; also the outage block
  text-muted: "#585E66"     # 6.0:1 on surface
  hairline: "#D5D8D2"
  outline: "#7A8088"        # border of outlined controls (chips, Seguir, Municipio field); 3.7:1 on surface
  surface-container: "#ECEEEA" # tab bar, inline notes
  tonal: "#FBE7A8"          # pale amber: active tab, chosen chip, Siguiendo, tonal buttons; ink on it ~14:1
  on-tonal: "#16181B"
  accent: "#F2B705"         # source: an incandescent bulb; fill only, never text (1.7:1 on surface)
  on-accent: "#16181B"      # 9.8:1 on accent
  danger: "#B4321F"         # changed or cancelled outage; 5.7:1 on surface
colors-dark:
  surface: "#121416"
  surface-alt: "#1C1F22"
  text: "#EDEEEB"
  text-muted: "#A3A9B0"     # 7.8:1
  hairline: "#2C3135"
  outline: "#7F868D"        # 4.8:1 on surface
  surface-container: "#1A1D20"
  tonal: "#4A3C0B"
  on-tonal: "#F6E7B8"       # ~9:1 on tonal
  accent: "#E0A800"         # lit hours read as lamplight in a dark room
  on-accent: "#121416"
  danger: "#F0705C"
  outage: "#000000"         # the outage block is a void with a hairline outline in dark mode
type:
  ui-family: system
  display-family: Archivo (times, dates, counts only)
  scale:
    caption: { size: 12, line: 16 }
    body:    { size: 14, line: 20 }
    body-lg: { size: 16, line: 24 }
    title:   { size: 20, line: 28 }
    display: { size: 40, line: 44 }
  dynamic-type: true
spacing: [4, 8, 12, 16, 24, 32, 48]
radius:
  control: 12
  chip: 8
  fab: 16
  pill: full
  ruler: 0
  sheet: platform
elevation:
  flat: 0
  fab: 3                    # the one floating button, nothing else
icons:
  family: material-icons
  weight: regular
motion:
  durations: { fast: 120, base: 200, slow: 250 }
  reduced-motion: honored
---

# SinLuz: dirección de diseño

## App Read

`APP READ: app de servicio público que avisa de cortes de luz programados, para residentes de Popayán y municipios del Cauca de todas las edades, en Android de gama media y baja con datos limitados. Se abre al llegar la notificación, menos de un minuto, con una mano. Lenguaje claro, confiable y local. Expo + componentes Android nativos. platforms: Android primera clase, iOS después. posture: android-first. inferred: audiencia, contexto de uso, referencias (aceptados por el usuario al elegir B).`

Tono: claro, confiable, local; **no** alarmista.
- *Claro* = el horario es el dato más grande de cada pantalla; un solo dato a tamaño display; el texto también dice lo que dibuja la franja.
- *Confiable* = siempre se ve cuándo se revisó la fuente por última vez y a qué publicación corresponde; los cambios y cancelaciones se marcan en rojo con palabras, nunca solo con color.
- *Local* = nombres reales de barrios y municipios, hora en formato colombiano (8:00 a. m.), sin anglicismos.

## Visual territory

`horario impreso de bus intermunicipal × una casa a oscuras al atardecer`. El horario de bus es como la gente del Cauca ya lee "a qué hora pasa algo"; la casa a oscuras es literalmente lo que muestra la app: un tramo del día sin luz. No es un dashboard de empresa de servicios (no hay KPIs) ni una app de emergencias (un corte programado no es una alarma). Objetivo emocional: planear el día con calma.

## Reference principles

**Pronóstico por horas.** Se observa que el día es una franja y la información vive en su forma. Principio: un hecho de tiempo se lee más rápido como tramo sobre una línea que como dos números. Se aplica en la franja de 24 h de Mi barrio y del Detalle. No se copian íconos de clima, scroll horizontal ni curvas.

**Horario de bus.** La hora es lo más grande de cada fila, en cifras alineadas, y el destino va después; no hay cajas, solo filas. Se aplica en todas las filas de corte (horario en Archivo tabular, sectores debajo) y en la ausencia total de tarjetas. No se copia la cuadrícula impresa ni los encabezados de columna.

**Ajustes de Android.** Filas agrupadas de 56 dp, etiqueta y valor, interruptores al final. Se aplica en Ajustes y en el selector de municipio. No se copia el azul del sistema.

## Visual DNA

### Composition
Mi barrio es un dashboard con un módulo dominante (el próximo corte ocupa el primer tercio) y una lista breve debajo. El Detalle es un hero: la franja grande es el sujeto. La bienvenida es una tarea enfocada. Todo lo demás es lista. Eje a la izquierda siempre; el único texto centrado es ninguno.

### Hierarchy
Nivel 1: el horario, a 40 en Archivo. Nivel 2: la franja, por posición y contraste. Nivel 3: fecha y barrio, por peso. Lo demás en gris atenuado. Nunca se usa una caja para jerarquizar.

### Typography
Roboto del sistema para toda la interfaz. Archivo SemiBold/Bold solo para horas, fechas y la duración, siempre con cifras tabulares para que nada salte. Mayúscula inicial en todo; nada en mayúsculas sostenidas.

### Imagery
Ninguna. La franja es la imagen. Sin fotos, sin ilustraciones, sin rayos ni bombillos.

### Surfaces
Lienzo abierto con separadores finos. Cero tarjetas, ni siquiera para el corte destacado.

### Shapes
Controles con radio 12. La franja y el bloque del corte con esquinas rectas, como una regla de medir.

### Iconography
MaterialIcons a 24 dp, solo en la barra superior, campos de búsqueda y filas de ajustes. Nunca dentro de las filas de corte.

### Motion
Al abrir el detalle, el bloque oscuro se "apaga" de izquierda a derecha una vez (250 ms). Escala 0.97 al presionar. Transiciones nativas. Con movimiento reducido todo es instantáneo.

### Interaction
El inicio y el fin exactos siempre están escritos junto a la franja, sin depender de un toque. Deslizar hacia abajo para actualizar en Mi barrio y Cortes. Quitar un barrio muestra un aviso con "Deshacer". Una vibración de éxito al activar los avisos, y en ningún otro momento.

## Composition system

- Mi barrio (raíz): ancla = horario del próximo corte; tarea = saber cuándo se va la luz; identidad = la franja; siguiente acción = abrir el detalle.
- Límites: 0 tarjetas; un solo botón ámbar relleno por pantalla; un solo elemento a tamaño display por pantalla.

## Direction: Franja del día

**Idea.** El corte se ve como lo que es: un tramo oscuro dentro del día.

**Hierarchy.** El ojo cae en el horario grande, baja a la franja, después a la fecha y los sectores. La barra superior, las etiquetas y la fuente son silenciosas.

**Imagery.** Solo la franja (componente dibujado, no imagen). Nunca stock, manchas ni emoji.

## Signature

La franja de 24 h en **Mi barrio** y en **Detalle del corte**, apoyada por el horario grande en Archivo y, en el detalle, por la animación de "apagado". En las filas de las listas aparece solo una versión mínima de 4 dp de alto, sin marcas de hora, justo debajo del horario y con la pista en `surface-alt` (nunca en `hairline`, para que no se confunda con el separador). En el estado vacío de Mi barrio la franja aparece completa en ámbar: "con luz todo el día".

## Chrome

Barra superior nativa con fondo de superficie y título a la izquierda; en Inicio lleva la marca (ícono de 32 dp y "SinLuz") y una campana que abre "Cómo te avisamos". Barra de navegación inferior de Android con tres destinos (Inicio, Cortes, Mis barrios): fondo `surface-container`, 80 dp más el inset, etiquetas siempre visibles, el activo con una píldora `tonal` de 64 × 32 detrás del ícono relleno y etiqueta en negrita. Barra de estado según el tema.

## Copy voice

Directo, en segunda persona, sin alarmas: "Se va la luz el martes de 8:00 a. m. a 2:00 p. m." Verbos de acción en botones ("Avisarme", "Guardar barrios"). Nunca "¡Atención!", nunca signos de exclamación, nunca rayas ni flechas en los textos.

## Deliberately not doing

- Tarjetas apiladas con sombra para cada corte (C-AI-02) ni saludo con tarjeta de resumen.
- Ilustraciones de rayos o bombillos, degradados, rojo de emergencia para un corte normal.
- Usar la marca o el nombre de la electrificadora.

## Alternatives considered

Material sereno (app del sistema × señal de riesgo eléctrico): correcta pero anónima. Poste y aviso (poste estarcido × aviso público): baja legibilidad para adultos mayores y demasiado cerca del material oficial.

## Nav Read

```
NAV READ
platforms: Android first-class, iOS best-effort, web none
tabs (3): Inicio, Cortes, Mis barrios. Three peer destinations used every visit; the old single stack hid Cortes and browsing other towns at the bottom of Mi barrio (2026-12-21)
routes:
  (tabs)/index              tab Inicio          → push corte/[id] · push avisos (bell in header)
  (tabs)/cortes             tab Cortes          → push corte/[id] · present municipio?para=cortes · present barrios ("Seguir barrios" / "Editar barrios")
  (tabs)/mis-barrios        tab Mis barrios     → push avisos · present barrios (Editar, por municipio) · present municipio?para=agregar (botón flotante)
  corte/[id]                push over the tabs  (deep link target of every notification); header title = municipio
  avisos                    push                "Cómo te avisamos": switches, publicación original, política de privacidad
  bienvenida/index          full-screen group step 1 (municipio)
  bienvenida/barrios        full-screen group step 2 (barrios + permiso)
  barrios?municipio=        modal (barrios de UN municipio; si no lo sigues, lo agrega al guardar; confirm if dirty)
  municipio?para=           modal (single choice; cortes: cambia la lista que miras · agregar: sigue a barrios)
  +not-found                explains and offers "Ir al inicio"
guard: (tabs) redirects to bienvenida while no barrio is followed
sheets: none
modals: barrios (confirm discard if dirty), municipio (no draft)
deep links: sinluz://corte/:id, sinluz://cortes
android back: default; from Cortes or Mis barrios goes to Inicio, from Inicio leaves the app; barrios confirms discard when dirty
max taps to any core screen: 1 (any tab; detail from Inicio), 2 (any outage from Cortes)
```

## Screen inventory

| Screen | Purpose | Archetype | Focal point | Hierarchy | Primary action | Signature | Content strategy | Surface strategy | States (L/E/Err/P) | Keyboard plan | Permissions |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bienvenida: municipio | elegir dónde vives | focused-task | pregunta "¿En qué municipio vives?" arriba | pregunta > buscador > lista de municipios | tocar un municipio (avanza) | none | real municipios del Cauca, ordenados por población | lienzo, filas con separador | L n/a (local) / E sin coincidencias + sugerencia / Err n/a / P | buscador opcional, teclado no abre solo | none |
| Bienvenida: barrios | elegir barrios y activar avisos | focused-task | lista de barrios con selección | municipio elegido > buscador > barrios > botón | "Avisarme" (guarda + pide permiso) | none | barrios del municipio; seleccionados arriba | lienzo; botón fijo abajo con safe area | L n/a / E sin coincidencias / Err permiso negado: sigue y explica en Mi barrio / P | buscador; botón sobre el teclado no requerido (lista) | notificaciones, al tocar "Avisarme", con texto previo en pantalla |
| Inicio | saber si y cuándo se va la luz | dashboard (1 módulo dominante) | horario del próximo corte | chips de municipio (si hay varios) > horario > franja > fecha y barrio > "Después" con columna de fecha | abrir detalle | franja 24 h | próximo corte que afecta tus barrios; luego los demás; "revisado hace n min" | lienzo, separadores | L esqueleto de franja / E franja ámbar completa "Sin cortes programados" / Err datos guardados + "No se pudo actualizar" + Reintentar / P | none | aviso si los permisos están negados |
| Detalle del corte | todo sobre un corte | hero | franja grande con marcas de hora | horario > franja > fecha y duración > sectores > motivo > fuente | "Agregar recordatorio" no; acción = abrir publicación original (texto) | franja + animación apagado | datos completos y estado (programado, modificado, cancelado) | lienzo; lista de sectores con separadores | L esqueleto / E n/a / Err corte no encontrado: explica + volver / P | none | none |
| Cortes (pestaña) | ver todos los cortes de un municipio, lo sigas o no | list | campo "Municipio" y primera fecha | campo > nota (avisos o solo mirar) > buscador > encabezado de día > fila | abrir un corte; "Seguir barrios" si solo miras | franja mínima 4 dp en filas | agrupado por día, sectores cerrados con "y N más" | lista con encabezados de sección; nota en surface-container | L esqueleto filas / E "No hay cortes programados en <municipio>" / Err guardados + reintentar / P | buscador en cabecera | none |
| Mis barrios (pestaña) | qué sigo y cuándo les toca | list | primer municipio con sus barrios | resumen > "Cómo te avisamos" > municipio + Editar > barrio con su próximo corte | "Agregar municipio" (botón flotante ámbar) | none | barrios agrupados por municipio, "Próximo corte: martes 22, 9:00 a. m." | filas con separador; un botón flotante | P; quitar el último barrio lo impide con un aviso; quitar muestra Deshacer | none | none |
| Cómo te avisamos | avisos, recordatorios y fuente | list | sección Avisos | sección > fila > interruptor | ninguna dominante | none | 4 interruptores, publicación original, política de privacidad, acerca de | grupos con separador | P solo | none | reabre permiso o lleva a ajustes del sistema |
| Barrios (modal) | editar barrios | focused-task | lista con selección | buscador > seleccionados > todos | "Guardar barrios" | none | igual a bienvenida | lienzo; botón fijo | E sin coincidencias / P | buscador | none |
| Municipio (modal) | elegir municipio | list | lista | buscador > municipios | tocar = elegir | none | municipios con cortes primero | filas | E sin coincidencias / P | buscador | none |

Sameness check: 4 archetypes in 9 screens; List covers 4 of 9 (Cortes, Mis barrios, Cómo te avisamos, Municipio), each with a different anchor (campo, grupos, interruptores, buscador); Mi barrio (dashboard) and Detalle (hero) share the ruler but differ in scale, tick marks and supporting content. `composition.allowed` confirmed: dashboard, hero, focused-task, list.

## Flow decisions

- Onboarding: 2 pasos que recogen datos reales (municipio y barrios). Sin diapositivas de presentación.
- Sign-in: no existe. No hay cuentas.
- Permisos: notificaciones al tocar "Avisarme" en el paso de barrios, con la frase previa "Te avisamos cuando programen un corte en tus barrios, y un día y una hora antes." Si se niega: la app funciona igual y Mi barrio muestra una fila "Los avisos están desactivados. Activar".
- Momento de éxito: al activar los avisos, vibración de éxito y Mi barrio aparece ya con tus datos. En ningún otro lado.

## Visual QA contract

- Cada pantalla respeta el arquetipo y el punto focal del inventario.
- La franja aparece completa solo en Mi barrio y Detalle; en filas, solo la versión mínima.
- 0 tarjetas, 1 botón ámbar por pantalla, 1 elemento display por pantalla.
- Ningún texto en ámbar. Ningún color sin palabra que lo acompañe (cambiado, cancelado).
- Primer vistazo de Inicio: horario, franja, fecha y barrio visibles sin desplazarse, también con la fila de chips.
- Ningún estado depende solo del color: el chip elegido y "Siguiendo" llevan check; la pestaña activa, ícono relleno y etiqueta en negrita.

## Varios municipios y solo mirar (2026-12-21)

- El usuario sigue uno o varios municipios, cada uno con sus barrios. Todos reciben avisos y recordatorios por igual; no hay municipio "principal".
- Mi barrio resume "Centro y Bolívar en Popayán. La Plaza en Timbío.", muestra el próximo corte de cualquiera y, con más de un municipio, nombra el municipio en el módulo y en las filas ("Jueves 24 de dic. en Timbío").
- Mirar sin seguir: la lista de Cortes de un municipio que no sigues dice "Solo para mirar. No recibes avisos de <municipio>." con el botón de texto "Seguir barrios". El detalle de un corte ofrece "Seguir" en cada sector del catálogo; si no sigues ninguno lo explica en una línea.
- Filas de corte: horario a 20 (title, Archivo), franja mínima debajo del horario, sectores al final, 16 dp arriba y abajo, separador de borde a borde. Los días se separan más que las filas: 24 dp arriba, título a 16 en negrita con el número de cortes y una regla de tinta debajo.
- Mockup: https://claude.ai/artifact/CScreJPfDxi8ngeC1RSEWX

## Rediseño con pestañas (2026-12-21)

Aprobado por el usuario a partir de la propuesta del lienzo (página "Propuesta").
- Tres pestañas: Inicio, Cortes y Mis barrios. Ajustes se divide: los barrios pasan a Mis barrios y los avisos a "Cómo te avisamos".
- Inicio: chips por municipio ("Todos" + cada uno) que filtran el módulo y la lista; la lista "Después" lleva una columna de fecha a la izquierda (día en Archivo 20, día de la semana abreviado debajo) y el separador empieza donde empieza el texto.
- Cortes: el municipio se elige en un campo con borde y etiqueta sobre el borde; una nota en `surface-container` dice si recibes avisos ("Editar barrios") o si solo miras ("Seguir barrios", botón tonal).
- Detalle: el título de la barra es el municipio; cada sector tiene "Seguir" (borde, campana) o "Siguiendo" (tonal, check); una línea dice cuántos sigues de ese corte.
- Botones de texto sin subrayado: se veían como enlaces web.
- Mismo lenguaje que antes: paleta, Roboto + Archivo, la franja y cero tarjetas.

## Rule exceptions

- `Breaking "accent never as text" because the Undo action needs to stand out inside the ink snackbar`: ámbar sobre tinta tiene 9.8:1 de contraste; solo se permite sobre fondo tinta, nunca sobre la superficie clara.

## Change log

- 2026-12-12: creado por taste-mobile-app-skill (schema 2), dirección B "Franja del día" elegida por el usuario.
- 2026-12-21: varios municipios por usuario, mirar otros municipios sin seguirlos, "Seguir" en el detalle y filas de corte con separación más clara (la franja mínima y el separador ya no comparten color ni posición).
- 2026-12-21: rediseño con pestañas (ver la sección). Tokens nuevos: outline, surface-container, tonal, on-tonal, radios chip/fab/pill y la única elevación (botón flotante). Nav Read reescrito: de 0 a 3 pestañas.
- 2026-12-12: tras la revisión en emulador: título de Mi barrio dividido en fecha atenuada + "Mañana se va la luz"; la franja mínima usa el color de texto para el bloque (legible en oscuro); el ejemplo de la bienvenida oculta la marca "ahora"; se quita la interacción de tocar la franja (la información ya está escrita).
