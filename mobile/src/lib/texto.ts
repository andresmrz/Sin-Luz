/** Lowercase, no accents, collapsed spaces: "Bello  Horizonte" and "bello horizonte" match. */
export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function contiene(texto: string, consulta: string): boolean {
  return normalizar(texto).includes(normalizar(consulta));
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
