# Publicar SinLuz en Google Play

Todo lo que pide Play Console, listo para copiar. Las imágenes están en esta carpeta.

## Lo que cuesta y cuánto tarda

- **Cuenta de desarrollador:** USD 25, un solo pago. Es el único costo; publicar y actualizar después es gratis.
- **Cuentas personales nuevas:** antes de publicar para todos, Google exige una **prueba cerrada con al menos 12 personas durante 14 días seguidos**. Las personas se inscriben con su correo de Google y deben tener la app instalada esos 14 días. Después de eso se pide el acceso a producción (Google tarda unos días en revisarlo).
- Google verifica la identidad del dueño de la cuenta (documento y, en algunos casos, el teléfono).

## 1. El archivo que se sube (AAB)

Play no acepta APK: pide un **AAB** (Android App Bundle). El workflow `App Android` ya lo compila.

1. Antes de cada versión, sube `android.versionCode` en `mobile/app.json` (hoy: versión 1.1.0, versionCode 3).
2. Crea la etiqueta, por ejemplo `app-v1.1.0`, y súbela. El workflow publica el APK en Releases, como siempre.
3. En la ejecución del workflow (pestaña Actions), descarga el artefacto **SinLuz-aab**: trae `SinLuz-v1.1.0.aab`.

### La clave de firma (importante, se decide una sola vez)

Al crear la primera versión, Play pregunta cómo firmar la app ("Firma de apps de Google Play"):

- **Recomendado:** elige **usar la clave que ya tienes** ("Use a key from Java keystore") y sigue las instrucciones de Play con la herramienta PEPK y el archivo `.jks` de `Documents\SinLuz-firma`. Así la app de Play y el APK de GitHub van firmados con la misma clave, y quien instaló el APK puede actualizar desde Play sin desinstalar.
- Si dejas que Google genere una clave nueva, la app de Play y el APK de GitHub quedan incompatibles entre sí: para pasar de uno al otro hay que desinstalar, y se pierden los barrios guardados.

La contraseña del almacén nunca va en el repositorio ni en este documento.

## 2. Ficha de la tienda

**Nombre de la app** (máx. 30): `SinLuz: cortes de luz Cauca`

**Descripción breve** (máx. 80):
`Avisos de cortes de luz programados en el Cauca. App independiente, no oficial.`

**Descripción completa** (máx. 4000). Google rechazó dos veces la ficha por "Afirmaciones engañosas: falta el enlace a la fuente de la información del gobierno". Por eso el aviso de que no es del gobierno va primero y la fuente oficial va con su enlace completo. Desde la versión 1.1.1, la app muestra lo mismo en la bienvenida, al pie de Inicio y en "Cómo te avisamos".

```
AVISO IMPORTANTE: SinLuz NO es una app del gobierno. Es una app independiente hecha por un desarrollador particular. No representa a ninguna entidad del gobierno ni a la empresa de energía, y no está afiliada ni autorizada por ellas.

FUENTE OFICIAL DE LOS DATOS
La información de los cortes programados viene de la publicación oficial de mantenimientos programados de la Compañía Energética de Occidente (CEO), la empresa de servicios públicos que presta el servicio de energía en el Cauca:
https://www.ceoesp.com.co/mantenimientos-programados
Cada corte en la app tiene un botón que abre esa publicación original. Los horarios los define la empresa y pueden cambiar.

QUÉ HACE SINLUZ
SinLuz te avisa antes de que se vaya la luz en tu barrio o vereda. Revisa por ti la programación semanal publicada, te muestra cuándo y a qué hora se va la luz y te lo recuerda un día antes y una hora antes.

• Ver el próximo corte de tus barrios en grande: el día, la hora a la que se va la luz y cuándo vuelve.
• Seguir barrios de varios municipios: el tuyo, el de tu familia o el de tu trabajo.
• Mirar los cortes de cualquier municipio sin seguirlo.
• Buscar tu barrio o vereda dentro de un corte con muchos sectores.
• Recibir un aviso cuando programan un corte nuevo, cuando cambian el horario o cuando lo cancelan.
• Consultar la última programación sin conexión.

SIN CUENTAS NI PUBLICIDAD
No tienes que registrarte. SinLuz no pide tu nombre, tu número ni tu ubicación, y no tiene anuncios.

Ante cualquier duda sobre un corte, consulta siempre la publicación oficial de la empresa de energía.
```

**Imágenes:**

| Campo de Play | Archivo |
|---|---|
| Ícono de la app (512 × 512) | `icono-512.png` |
| Gráfico destacado (1024 × 500) | `grafico-destacado-1024x500.png` |
| Capturas de teléfono (de 2 a 8, 9:16) | `capturas/1-inicio.png` a `capturas/5-oscuro.png` (1080 × 1920), en ese orden |

**Categoría:** Herramientas. **Etiquetas sugeridas:** Servicios públicos, Notificaciones.

**Datos de contacto:** el correo de soporte es obligatorio y se muestra en la tienda. Usa uno que quieras hacer público. Sitio web opcional: `https://github.com/andresmrz/Sin-Luz`.

## 3. Contenido de la app (sección "Política de la app")

**Política de privacidad:** `https://andresmrz.github.io/Sin-Luz/privacidad.html`
La página es `privacidad.html` en la raíz del repositorio. Queda publicada cuando esta rama se una a `main` (GitHub Pages publica `main`). Ábrela en el navegador antes de enviarla a revisión.

**Acceso a la app:** Toda la funcionalidad está disponible sin acceso especial (no hay inicio de sesión).

**Anuncios:** No, la app no contiene anuncios.

**Clasificación del contenido** (cuestionario IARC): categoría "Todas las demás apps" (utilidad). Responde **No** a todo: violencia, sexualidad, lenguaje, drogas, juegos de azar, compras, interacción entre usuarios, compartir ubicación. Resultado esperado: apta para todos (PEGI 3 / Para todos).

**Público objetivo:** 18 años o más (también puedes marcar 13 a 17). No marques menores de 13: la app no está pensada para niños y así no aplica la política de familias.

**App de noticias:** No. **App de gobierno:** No (es independiente). **Funciones financieras:** Ninguna. **Salud:** Ninguna.

**ID de publicidad:** No. La app no usa el ID de publicidad (está bloqueado en `app.json`).

### Seguridad de los datos

Respuestas, basadas en lo que hace la app:

- **¿La app recopila o comparte alguno de los tipos de datos requeridos?** Sí.
- **¿Todos los datos se encriptan en tránsito?** Sí.
- **¿Ofreces una forma de solicitar que se borren los datos?** No hace falta cuenta; se borran al desinstalar. Marca que los usuarios pueden borrarlos desinstalando la app (o "No" a la solicitud, según lo ofrezca el formulario).

Tipo de dato declarado:

| Tipo | Recopilado | Compartido | ¿Opcional? | Finalidad |
|---|---|---|---|---|
| Identificadores del dispositivo u otros (token de Firebase Cloud Messaging) | Sí | No | No | Funcionalidad de la app (entregar avisos) |

Todo lo demás: **no se recopila** (ubicación, información personal, contactos, actividad en la app, fotos, archivos, salud, finanzas, etc.). Los barrios que sigues se guardan solo en el teléfono, y Play no los considera recopilados porque no salen del dispositivo. Las suscripciones a temas de Firebase van ligadas al token, no a una persona.

## 4. Versiones

1. **Prueba cerrada:** crea una pista, agrega la lista de correos de los 12 o más probadores y sube el AAB. Comparte el enlace de inscripción que da Play. Espera los 14 días.
2. **Producción:** pide el acceso en el panel, sube el mismo AAB (o uno nuevo con versionCode mayor) y envía a revisión.

Notas de la versión 1.1.0, para copiar:

```
Nuevo diseño con tres pestañas: Inicio, Cortes y Mis barrios.
Sigue barrios de varios municipios y mira los cortes de cualquier municipio sin seguirlo.
Desde un corte puedes seguir un sector con un toque.
```

## Lo que ya está hecho en el código

- SDK objetivo 36 (Android 16), el que Play exige hoy para apps nuevas y actualizaciones.
- Permisos que no se usan bloqueados: ventana superpuesta, almacenamiento e ID de publicidad.
- Enlace a la política de privacidad dentro de la app, en Mis barrios > Cómo te avisamos > Datos.
- El workflow compila el APK y el AAB firmados con la clave de SinLuz.
