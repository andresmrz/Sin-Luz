// Colombian date and time formatting, written by hand so it does not depend on Intl support in Hermes.
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "8:00" and "a. m." separately, so the display style can size them differently. */
export function horaPartes(d: Date): { hora: string; sufijo: string } {
  const h = d.getHours();
  const m = d.getMinutes();
  if (h === 12 && m === 0) return { hora: '12:00', sufijo: 'm.' };
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { hora: `${h12}:${String(m).padStart(2, '0')}`, sufijo: h < 12 ? 'a. m.' : 'p. m.' };
}

export function hora(d: Date): string {
  const { hora: h, sufijo } = horaPartes(d);
  return `${h} ${sufijo}`;
}

export function rango(inicio: Date, fin: Date): string {
  return `${hora(inicio)} a ${hora(fin)}`;
}

function inicioDelDia(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function diasDesdeHoy(d: Date, ahora = new Date()): number {
  return Math.round((inicioDelDia(d).getTime() - inicioDelDia(ahora).getTime()) / 86_400_000);
}

/** "martes 15 de diciembre" */
export function fechaLarga(d: Date): string {
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "Hoy", "Mañana, martes 15 de diciembre", "Jueves 17 de diciembre" */
export function diaRelativo(d: Date, ahora = new Date()): string {
  const n = diasDesdeHoy(d, ahora);
  if (n === 0) return 'Hoy';
  if (n === 1) return `Mañana, ${fechaLarga(d)}`;
  return capital(fechaLarga(d));
}

/** Headline subject: "Hoy", "Mañana", "El martes", or "El martes 22" when it is more than a week away. */
export function diaTitulo(d: Date, ahora = new Date()): string {
  const n = diasDesdeHoy(d, ahora);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  return n < 7 ? `El ${DIAS[d.getDay()]}` : `El ${DIAS[d.getDay()]} ${d.getDate()}`;
}

/** "Domingo 13 de diciembre" */
export function fechaTitulo(d: Date): string {
  return capital(fechaLarga(d));
}

/** Ends a sentence without doubling the period of "a. m." / "p. m." / "m.". */
export function frase(s: string): string {
  return s.endsWith('.') ? s : `${s}.`;
}

/** Short day label for list section headers: "Hoy", "Mañana", "Jueves 17". */
export function diaCorto(d: Date, ahora = new Date()): string {
  const n = diasDesdeHoy(d, ahora);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  return `${capital(DIAS[d.getDay()])} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "6 horas", "4 horas y 30 minutos", "45 minutos" */
export function duracion(inicio: Date, fin: Date): string {
  const total = Math.max(0, Math.round((fin.getTime() - inicio.getTime()) / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hs = h === 1 ? '1 hora' : `${h} horas`;
  if (h === 0) return `${m} minutos`;
  if (m === 0) return hs;
  return `${hs} y ${m} minutos`;
}

/** "hace 12 minutos", "hace 3 horas", "hace 2 días" */
export function hace(d: Date, ahora = new Date()): string {
  const min = Math.max(0, Math.round((ahora.getTime() - d.getTime()) / 60_000));
  if (min < 1) return 'hace un momento';
  if (min < 60) return min === 1 ? 'hace 1 minuto' : `hace ${min} minutos`;
  const h = Math.round(min / 60);
  if (h < 24) return h === 1 ? 'hace 1 hora' : `hace ${h} horas`;
  const dd = Math.round(h / 24);
  return dd === 1 ? 'hace 1 día' : `hace ${dd} días`;
}

/** Fraction of the day [0..1] for a date, clipped to the day of `dia`. */
export function fraccionDelDia(d: Date, dia: Date): number {
  const base = inicioDelDia(dia).getTime();
  return Math.min(1, Math.max(0, (d.getTime() - base) / 86_400_000));
}

const DIAS_CORTOS = ['dom.', 'lun.', 'mar.', 'mié.', 'jue.', 'vie.', 'sáb.'];

/** Weekday for the date column of a row: "mar." */
export function diaSemanaCorto(d: Date): string {
  return DIAS_CORTOS[d.getDay()];
}

/** Inside a sentence: "hoy", "mañana", "martes 22". */
export function diaBreve(d: Date, ahora = new Date()): string {
  const n = diasDesdeHoy(d, ahora);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  return `${DIAS[d.getDay()]} ${d.getDate()}`;
}
