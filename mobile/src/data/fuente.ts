import { mockPublicacion } from './mock';
import { Publicacion } from './types';

/**
 * Where outage data comes from. Phase 4 replaces the mock with the cortes.json published on GitHub Pages.
 * In development, `modoPrueba` forces each screen state so it can be reviewed in the emulator.
 */
export type ModoPrueba = 'normal' | 'vacio' | 'error' | 'lento';

let modoPrueba: ModoPrueba = 'normal';
export const getModoPrueba = () => modoPrueba;
export const setModoPrueba = (m: ModoPrueba) => {
  modoPrueba = m;
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function descargarPublicacion(): Promise<Publicacion> {
  await espera(modoPrueba === 'lento' ? 6000 : 500);
  if (modoPrueba === 'error') throw new Error('sin-conexion');
  const pub = mockPublicacion();
  if (modoPrueba === 'vacio') return { ...pub, cortes: [] };
  return pub;
}
