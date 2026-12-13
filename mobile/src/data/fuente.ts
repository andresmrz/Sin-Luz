import { Catalogo, Publicacion } from './types';

/**
 * Where the data comes from: the files the admin panel publishes to the project's repository,
 * served by GitHub Pages. GitHub Pages caches for about 10 minutes, so a fresh publish takes
 * that long to reach phones.
 */
// EXPO_PUBLIC_DATOS_URL points a development build at other data (e.g. files served from the PC).
const BASE = process.env.EXPO_PUBLIC_DATOS_URL || 'https://andresmrz.github.io/Sin-Luz/data/cauca';
export const URL_CORTES = `${BASE}/cortes.json`;
export const URL_LUGARES = `${BASE}/lugares.json`;

/** In development, `modoPrueba` forces each screen state so it can be reviewed in the emulator. */
export type ModoPrueba = 'normal' | 'vacio' | 'error' | 'lento';

let modoPrueba: ModoPrueba = 'normal';
export const getModoPrueba = () => modoPrueba;
export const setModoPrueba = (m: ModoPrueba) => {
  modoPrueba = m;
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function traerJson<T>(url: string, limiteMs = 20000): Promise<T> {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), limiteMs);
  try {
    const r = await fetch(url, { signal: control.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`http-${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(reloj);
  }
}

/**
 * `fresco` skips caches on the way (a push that says "new data" must not get the old file).
 */
export async function descargarPublicacion(fresco = false): Promise<Publicacion> {
  if (modoPrueba === 'lento') await espera(6000);
  if (modoPrueba === 'error') throw new Error('sin-conexion');
  const pub = await traerJson<Publicacion>(fresco ? `${URL_CORTES}?t=${Date.now()}` : URL_CORTES);
  if (!pub || !Array.isArray(pub.cortes) || typeof pub.revisado !== 'string') throw new Error('formato');
  // A cut without the fields the screens rely on is skipped rather than breaking the app.
  const cortes = pub.cortes
    .filter((c) => c && c.id && c.inicio && c.fin && Array.isArray(c.sectores))
    // Files from panel 1.0.0 carry ids not aligned with `sectores`: never guess a match from them.
    .map((c) => (Array.isArray(c.sectorIds) && c.sectorIds.length === c.sectores.length
      ? c
      : { ...c, sectorIds: c.sectores.map(() => null) }));
  return { revisado: pub.revisado, cortes: modoPrueba === 'vacio' ? [] : cortes };
}

export async function descargarCatalogo(): Promise<Catalogo> {
  if (modoPrueba === 'error') throw new Error('sin-conexion');
  const cat = await traerJson<Catalogo>(URL_LUGARES, 30000);
  if (!cat || !Array.isArray(cat.municipios)) throw new Error('formato');
  return cat;
}
