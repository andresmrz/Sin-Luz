/** Lowercase, no accents, collapsed spaces: "Bello  Horizonte" and "bello horizonte" match. */
export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every word of the query, in any order: "rioja campestre" finds "Campestre La Rioja". */
export function contiene(texto: string, consulta: string): boolean {
  const t = normalizar(texto);
  return normalizar(consulta).split(' ').filter(Boolean).every((p) => t.includes(p));
}

const colador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

/** Spanish alphabetical order, with numbers by value: "2 De Mayo" before "13 De Octubre". */
export function compararNombres(a: string, b: string): number {
  return colador.compare(a, b);
}

/** Index letter for a name: "Ñ" stays, accents drop ("Á" is "A"), anything else is "#". */
export function inicial(nombre: string): string {
  const c = nombre.trim().charAt(0).toUpperCase();
  if (c === 'Ñ') return c;
  const base = c.normalize('NFD').charAt(0);
  return base >= 'A' && base <= 'Z' ? base : '#';
}

/** "Bello Horizonte", "Bello Horizonte y La Paz", "Bello Horizonte, La Paz y 2 más" */
export function listaCorta(items: string[], max = 2): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length <= max) return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
  return `${items.slice(0, max).join(', ')} y ${items.length - max} más`;
}

/** "Bello Horizonte, La Paz y Pandiguando" */
export function listaCompleta(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

/**
 * A sector list cut to `max` names, the user's own first and never cut: the rest closes with
 * "y 70 más" instead of an ellipsis, so the reader knows how many are left out.
 */
export function partesSectores(mios: string[], todos: string[], max = 4): { items: { nombre: string; mio: boolean }[]; mas: number } {
  const otros = todos.filter((s) => !mios.includes(s));
  const cupo = Math.max(0, max - mios.length);
  const visibles = otros.length <= cupo + 1 ? otros : otros.slice(0, cupo);
  return {
    items: [...mios.map((nombre) => ({ nombre, mio: true })), ...visibles.map((nombre) => ({ nombre, mio: false }))],
    mas: otros.length - visibles.length,
  };
}

/** Plain-text version of partesSectores, for accessibility labels and previews. */
export function textoSectores(mios: string[], todos: string[], max = 4): string {
  const { items, mas } = partesSectores(mios, todos, max);
  const nombres = items.map((i) => i.nombre);
  return mas > 0 ? `${nombres.join(', ')} y ${mas} más` : listaCompleta(nombres);
}
