import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Eleccion } from '@/data/types';

export type Preferencias = {
  /** The user's municipality and places, by catalog id. Names are kept for display. */
  municipio: Eleccion | null;
  sectores: Eleccion[];
  avisosNuevos: boolean;
  recordatorioDia: boolean;
  recordatorioHora: boolean;
};

const INICIAL: Preferencias = {
  municipio: null,
  sectores: [],
  avisosNuevos: true,
  recordatorioDia: true,
  recordatorioHora: true,
};

const CLAVE = 'sinluz.preferencias.v2';
// v1 stored places by name, before the catalog existed. Only the alert switches carry over.
const CLAVE_V1 = 'sinluz.preferencias.v1';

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
    AsyncStorage.multiGet([CLAVE, CLAVE_V1])
      .then(([[, raw], [, rawV1]]) => {
        if (raw) {
          setPrefs({ ...INICIAL, ...JSON.parse(raw) });
        } else if (rawV1) {
          const { avisosNuevos, recordatorioDia, recordatorioHora } = { ...INICIAL, ...JSON.parse(rawV1) };
          setPrefs({ ...INICIAL, avisosNuevos, recordatorioDia, recordatorioHora });
          AsyncStorage.removeItem(CLAVE_V1).catch(() => {});
        }
      })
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

export function usePreferencias(): Ctx {
  const ctx = useContext(PreferenciasContext);
  if (!ctx) throw new Error('usePreferencias outside PreferenciasProvider');
  return ctx;
}

export const nombres = (lista: Eleccion[]) => lista.map((x) => x.nombre);
