# SinLuz: direcciones de diseño

Fase 3 del skill taste-mobile-app-skill. Se elige una dirección; la elegida pasa a `MOBILE-DESIGN.md` y las otras quedan registradas como alternativas descartadas.

## App Read

```
APP READ: app de servicio público que avisa de cortes de luz programados, para residentes de Popayán y
municipios del Cauca de todas las edades (incluidos adultos mayores), en teléfonos Android de gama media
y baja, con datos móviles limitados. Se abre sobre todo al llegar una notificación, por menos de un
minuto y con una mano. Lenguaje claro, confiable y local. Expo + componentes Android nativos.
platforms: Android de primera clase · iOS después · web no
posture: Android-first (Material en la estructura, identidad propia en el contenido)
inferred: audiencia, contexto de uso, referencias
```

## Supuestos (corrige cualquiera)
1. **Quién y cómo:** residentes del Cauca de todas las edades. Abren la app cuando llega el aviso, la miran unos segundos para saber *cuándo* y *cuánto dura* el corte, y la cierran.
2. **Tono:** claro, confiable, local. **No** alarmista: un corte programado es información para planear el día, no una emergencia.
3. **Referencias:**
   - **Pronóstico por horas del clima de Android/Google** → la información vive en una franja horizontal del día. Se lee de un vistazo sin leer texto.
   - **Horarios impresos de bus intermunicipal** → la hora es el dato principal, con números tabulares grandes; el resto es secundario.
   - **Ajustes de Android** → listas agrupadas y nativas para todo lo que no es el dato principal.

## Dials
`EXPRESSION 5` porque es una utilidad pública que debe sentirse nativa, pero el dato del corte merece identidad propia · `MOTION 3` porque solo anima lo que cambia de estado · `DENSITY 4` porque hay pocas cosas por pantalla y deben leerse con texto grande.

---

### A. Material sereno (estándar de la categoría)
**Idea:** la versión honesta y nativa que haría un buen equipo interno: Material 3 de Android con un acento ámbar tomado de la señalización eléctrica.
**Territorio visual:** app del sistema Android × señal de "riesgo eléctrico"; *no* un dashboard de tarjetas.
**Referencias:** Ajustes de Android → listas agrupadas de 56 dp (Ajustes, Mis barrios) · Clima de Google → el próximo evento arriba, la lista debajo (Mi barrio).
**Composición:** Hero pequeño arriba en Mi barrio, lista en todo lo demás; eje alineado a la izquierda.
**Jerarquía:** título grande de la top app bar, fecha y hora en `titleLarge`, sectores en `bodyMedium` atenuado.
**Tipografía:** Roboto (sistema) para todo; números tabulares en horarios.
**Paleta:** superficie `#FBF8F3` · superficie alt `#EEE9E1` · texto `#1D1B17` · texto atenuado `#5B574F` · acento `#9A6A00` · alerta `#B3261E`
**Imágenes:** ninguna. Íconos Material Symbols Rounded.
**Superficies:** tonales de Material 3, sin sombras; tarjeta tonal solo para el próximo corte.
**Formas:** radios M3 por defecto (botones píldora, campos 4, sheets 28).
**Interacción:** pull-to-refresh, ripple nativo, tabs de navegación inferior.
**Firma:** ninguna fuerte: el ámbar en el próximo corte.
**No hace:** tarjetas por cada corte, degradados, ilustraciones.
**Sirve más para:** quien quiere que se sienta como una app de Google.
**Riesgo:** es correcta pero anónima; podría ser cualquier app de avisos.

---

### B. Franja del día ⭐ recomendada
**Idea:** el corte se *ve* como lo que es: un tramo oscuro dentro del día. Cada corte se dibuja sobre una regla de 24 horas; la parte con luz es clara y el tramo sin luz es un bloque de tinta.
**Territorio visual:** horario impreso de bus intermunicipal × una casa a oscuras al atardecer; *no* un dashboard de servicios públicos, *no* una app de emergencias.
**Referencias:**
- Pronóstico por horas → la franja horizontal es el dato. Se aplica en Mi barrio y en Detalle. No se copian los íconos del clima ni el scroll horizontal.
- Horario de bus → la hora es enorme y tabular, y el lugar va debajo. Se aplica en todas las filas de corte. No se copia el aspecto de tabla impresa.
- Ajustes de Android → listas agrupadas para Ajustes y Mis barrios. No se copia el azul del sistema.
**Composición:** Hero en Mi barrio (próximo corte con la franja ocupando el ancho), Focused Task en Bienvenida, List en Todos los cortes y Ajustes, Editorial corto en Detalle. Eje a la izquierda, ancla en el tercio superior, aire generoso solo en Mi barrio.
**Jerarquía:** nivel 1 el horario `8:00 – 14:00` por tamaño; nivel 2 la franja por posición; nivel 3 fecha y barrio por peso; el resto en color atenuado. Sin cajas para jerarquizar.
**Tipografía:** Roboto (sistema) para la interfaz · **Archivo** semicondensada solo para horarios y fechas, con números tabulares. Archivo es una familia diseñada en Argentina, con cifras muy legibles y anchos variables.
**Paleta:** superficie `#F5F6F3` (día nublado) · superficie alt `#E6E8E3` · tinta `#16181B` (texto y el bloque del corte) · texto atenuado `#585E66` · acento bombillo `#F2B705` (solo rellenos: la hora "con luz" y la acción principal, nunca texto) · cambio/cancelación `#B4321F`
**Modo oscuro:** se invierte el sentido: la noche es la superficie (`#121416`), las horas con luz se dibujan en ámbar tenue y el corte es un vacío con borde.
**Imágenes:** ninguna foto ni ilustración: la franja *es* la imagen.
**Superficies:** lienzo abierto; separadores finos; ninguna tarjeta, ni siquiera para el corte destacado.
**Formas:** controles 12; la franja y su bloque con esquinas rectas, como una regla; sheets nativos.
**Interacción:** al tocar la franja se muestra la hora exacta; deslizar un barrio en Mis barrios lo quita, con opción de deshacer; una vibración corta al activar los recordatorios.
**Movimiento:** el bloque del corte se "apaga" de izquierda a derecha una sola vez al abrir el detalle (250 ms); nada más se anima, aparte de los estados presionados.
**Firma:** la franja de 24 h en Mi barrio y Detalle, apoyada por el horario grande en Archivo. Fuera de esas dos pantallas, las filas solo usan una versión mínima de 4 px.
**No hace:** tarjetas apiladas con sombra (C-AI-02), ilustraciones de rayos o bombillos, rojo de emergencia para un corte normal.
**Sirve más para:** el vistazo de 5 segundos tras la notificación: cuándo, cuánto dura y si es hoy.
**Riesgo:** el ámbar sobre claro no tiene contraste para texto, así que solo se usa en rellenos y la información también va escrita.

---

### C. Poste y aviso
**Idea:** el lenguaje del tendido eléctrico de la calle: números estarcidos en los postes, placas de transformador, cinta amarillo y negro. Cada barrio se muestra como una placa.
**Territorio visual:** poste de concreto con placa estarcida × aviso público pegado en la tienda del barrio; *no* una app corporativa de la electrificadora.
**Referencias:** señalética vial colombiana → placas de alto contraste y tipografía condensada (nombres de barrio) · listas de Android → todo lo demás.
**Composición:** Hero con la placa del barrio en Mi barrio; listas densas en Todos los cortes; eje a la izquierda.
**Jerarquía:** nombre del barrio estarcido enorme, horario debajo en negrita, el resto atenuado.
**Tipografía:** **Big Shoulders Stencil** solo para nombres de barrio · Roboto para todo lo demás.
**Paleta:** superficie `#F2F2EF` (concreto) · superficie alt `#DADBD6` · texto `#1A1B1C` · atenuado `#5E6266` · acento amarillo seguridad `#FFC400` (rellenos) · alerta `#C62F1F`
**Imágenes:** textura sutil de concreto solo en la placa; nada más.
**Superficies:** la placa es el único bloque; listas con separadores.
**Formas:** placa con esquinas de 2 y remaches visuales; controles 8.
**Interacción:** nativa; vibración al guardar un barrio.
**Firma:** la placa estarcida del barrio en Mi barrio y en la notificación expandida.
**No hace:** degradados, tarjetas, rayos animados.
**Sirve más para:** una identidad muy local y memorable.
**Riesgo:** puede parecer industrial o de advertencia, y acercarse demasiado a material oficial de la empresa. La tipografía estarcida se lee peor para adultos mayores.

---

## Recomendación
**B. Franja del día**: responde la pregunta real ("¿cuándo y cuánto tiempo?") sin necesidad de leer, funciona con texto grande, y su identidad no depende del color: si se cambia el ámbar, la franja sigue siendo la app.
