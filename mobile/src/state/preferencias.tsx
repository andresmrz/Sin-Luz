import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Eleccion } from '@/data/types';

/** A followed place. `municipioId` groups places by town without parsing the id. */
export type Seguido = Eleccion & { municipioId: string };

export type Preferencias = {
  /** Towns the user follows, in the order they were added. Names are kept for display. */
  municipios: Eleccion[];
  /** Followed places across all those towns, by catalog id. Every one gets alerts and reminders. */
  sectores: Seguido[];
  /** Push when a cut is published in the user's places. */
  avisosNuevos: boolean;
  /** Push when one of those cuts changes time or is cancelled. */
  avisosCambios: boolean;
  recordatorioDia: boolean;
  recordatorioHora: boolean;
};

const INICIAL: Preferencias = {
  municipios: [],
  sectores: [],
  avisosNuevos: true,
  avisosCambios: true,
  recordatorioDia: true,
  recordatorioHora: true,
};

export const CLAVE_PREFERENCIAS = 'sinluz.preferencias.v3';
const CLAVE = CLAVE_PREFERENCIAS;
// v2 had one municipality; its places all belong to it. Carried over whole.
const CLAVE_V2 = 'sinluz.preferencias.v2';
// v1 stored places by name, before the catalog existed. Only the alert switches carry over.
const CLAVE_V1 = 'sinluz.preferencias.v1';

type PreferenciasV2 = Omit<Preferencias, 'municipios' | 'sectores'> & { municipio: Eleccion | null; sectores: Eleccion[] };

function desdeV2(v2: PreferenciasV2): Preferencias {
  const { municipio = null, sectores = [], ...resto } = v2;
  return {
    ...INICIAL,
    ...resto,
    municipios: municipio ? [municipio] : [],
    sectores: municipio ? sectores.map((s) => ({ id: s.id, nombre: s.nombre, municipioId: municipio.id })) : [],
  };
}

/** Saved preferences in the current shape, from whichever version is stored. Saves the upgrade. */
async function cargar(): Promise<Preferencias> {
  const [[, raw], [, rawV2], [, rawV1]] = await AsyncStorage.multiGet([CLAVE, CLAVE_V2, CLAVE_V1]);
  if (raw) return { ...INICIAL, ...JSON.parse(raw) };
  let prefs = INICIAL;
  if (rawV2) {
    prefs = desdeV2(JSON.parse(rawV2));
  } else if (rawV1) {
    const { avisosNuevos, recordatorioDia, recordatorioHora } = { ...INICIAL, ...JSON.parse(rawV1) };
    prefs = { ...INICIAL, avisosNuevos, recordatorioDia, recordatorioHora };
  } else {
    return INICIAL;
  }
  await AsyncStorage.setItem(CLAVE, JSON.stringify(prefs));
  await AsyncStorage.multiRemove([CLAVE_V2, CLAVE_V1]);
  return prefs;
}

type Ctx = {
  listo: boolean;
  prefs: Preferencias;
  actualizar: (cambio: Partial<Preferencias>) => void;
};

const PreferenciasContext = createContext<Ctx | null>(null);

export function PreferenciasProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferencias>(INICIAL);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    cargar()
      .then(setPrefs)
      .catch(() => {})
      .finally(() => setListo(true));
  }, []);

  const actualizar = useCallback((cambio: Partial<Preferencias>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...cambio };
      AsyncStorage.setItem(CLAVE, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ listo, prefs, actualizar }), [listo, prefs, actualizar]);
  return <PreferenciasContext.Provider value={value}>{children}</PreferenciasContext.Provider>;
}

/** Saved preferences outside React (background message handler). */
export async function leerPreferencias(): Promise<Preferencias> {
  try {
    return await cargar();
  } catch {
    return INICIAL;
  }
}

export function usePreferencias(): Ctx {
  const ctx = useContext(PreferenciasContext);
  if (!ctx) throw new Error('usePreferencias outside PreferenciasProvider');
  return ctx;
}

export const nombres = (lista: Eleccion[]) => lista.map((x) => x.nombre);

/** Places followed in one town. */
export const sectoresDe = (prefs: Preferencias, municipioId: string | null | undefined) =>
  prefs.sectores.filter((s) => s.municipioId === municipioId);

export const sigueMunicipio = (prefs: Preferencias, municipioId: string | null | undefined) =>
  prefs.municipios.some((m) => m.id === municipioId);

/**
 * The change that sets the places followed in one town. With places, the town joins the list
 * (at the end) if it was not there; with none, it leaves it.
 */
export function conSectores(prefs: Preferencias, municipio: Eleccion, elegidos: Eleccion[]): Partial<Preferencias> {
  const otros = prefs.sectores.filter((s) => s.municipioId !== municipio.id);
  const sectores = [...otros, ...elegidos.map((e) => ({ id: e.id, nombre: e.nombre, municipioId: municipio.id }))];
  const sigue = prefs.municipios.some((m) => m.id === municipio.id);
  const municipios = elegidos.length === 0
    ? prefs.municipios.filter((m) => m.id !== municipio.id)
    : sigue ? prefs.municipios : [...prefs.municipios, municipio];
  return { municipios, sectores };
}
