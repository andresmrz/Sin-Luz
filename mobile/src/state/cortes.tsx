import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { descargarPublicacion } from '@/data/fuente';
import { Corte, Publicacion } from '@/data/types';
import { normalizar } from '@/lib/texto';

const CLAVE = 'sinluz.publicacion.v1';

export type EstadoCarga = 'cargando' | 'listo' | 'error';

type Ctx = {
  estado: EstadoCarga;
  /** Last good data, kept when a refresh fails. */
  publicacion: Publicacion | null;
  /** True when the last refresh failed but cached data is shown. */
  desactualizado: boolean;
  refrescando: boolean;
  refrescar: () => Promise<void>;
};

const CortesContext = createContext<Ctx | null>(null);

export function CortesProvider({ children }: { children: ReactNode }) {
  const [publicacion, setPublicacion] = useState<Publicacion | null>(null);
  const [estado, setEstado] = useState<EstadoCarga>('cargando');
  const [desactualizado, setDesactualizado] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  const refrescar = useCallback(async () => {
    setRefrescando(true);
    try {
      const pub = await descargarPublicacion();
      setPublicacion(pub);
      setDesactualizado(false);
      setEstado('listo');
      AsyncStorage.setItem(CLAVE, JSON.stringify(pub)).catch(() => {});
    } catch {
      setDesactualizado(true);
      setEstado((prev) => (prev === 'listo' ? 'listo' : 'error'));
    } finally {
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    // Show the cache immediately, then refresh.
    AsyncStorage.getItem(CLAVE)
      .then((raw) => {
        if (raw) {
          setPublicacion(JSON.parse(raw));
          setEstado('listo');
        }
      })
      .catch(() => {})
      .finally(() => {
        refrescar();
      });
  }, [refrescar]);

  const value = useMemo(
    () => ({ estado, publicacion, desactualizado, refrescando, refrescar }),
    [estado, publicacion, desactualizado, refrescando, refrescar],
  );
  return <CortesContext.Provider value={value}>{children}</CortesContext.Provider>;
}

export function useCortes(): Ctx {
  const ctx = useContext(CortesContext);
  if (!ctx) throw new Error('useCortes outside CortesProvider');
  return ctx;
}

/** Outages still to come (or in progress), soonest first. */
export function vigentes(cortes: Corte[], ahora = new Date()): Corte[] {
  return cortes
    .filter((c) => new Date(c.fin).getTime() > ahora.getTime())
    .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime());
}

export function afectaA(corte: Corte, municipio: string | null, barrios: string[]): string[] {
  if (!municipio || corte.municipio !== municipio) return [];
  const mios = new Set(barrios.map(normalizar));
  return corte.sectores.filter((s) => mios.has(normalizar(s)));
}
