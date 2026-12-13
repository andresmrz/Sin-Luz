import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Preferencias = {
  municipio: string | null;
  barrios: string[];
  avisosNuevos: boolean;
  recordatorioDia: boolean;
  recordatorioHora: boolean;
};

const INICIAL: Preferencias = {
  municipio: null,
  barrios: [],
  avisosNuevos: true,
  recordatorioDia: true,
  recordatorioHora: true,
};

const CLAVE = 'sinluz.preferencias.v1';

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
    AsyncStorage.getItem(CLAVE)
      .then((raw) => {
        if (raw) setPrefs({ ...INICIAL, ...JSON.parse(raw) });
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
