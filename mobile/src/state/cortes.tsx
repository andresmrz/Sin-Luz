import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { descargarPublicacion } from '@/data/fuente';
import { Corte, Eleccion, Publicacion } from '@/data/types';

// v2: cuts carry catalog ids (sectorIds). A v1 cache from the sample data is ignored.
export const CLAVE_PUBLICACION = 'sinluz.publicacion.v2';
const CLAVE = CLAVE_PUBLICACION;
// Coming back to the app refreshes the cuts if the last try is older than this. GitHub Pages
// caches for about 10 minutes, so asking more often than this would only return the same file.
const REFRESCO_AL_VOLVER_MS = 5 * 60 * 1000;

export type EstadoCarga = 'cargando' | 'listo' | 'error';

type Ctx = {
  estado: EstadoCarga;
  /** Last good data, kept when a refresh fails. */
  publicacion: Publicacion | null;
  /** True when the last refresh failed but cached data is shown. */
  desactualizado: boolean;
  refrescando: boolean;
  /** `fresco` bypasses caches (used when a push announces new data). */
  refrescar: (fresco?: boolean) => Promise<void>;
};

const CortesContext = createContext<Ctx | null>(null);

export function CortesProvider({ children }: { children: ReactNode }) {
  const [publicacion, setPublicacion] = useState<Publicacion | null>(null);
  const [estado, setEstado] = useState<EstadoCarga>('cargando');
  const [desactualizado, setDesactualizado] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  const ultimoIntento = useRef(0);

  const refrescar = useCallback(async (fresco = false) => {
    ultimoIntento.current = Date.now();
    setRefrescando(true);
    try {
      const pub = await descargarPublicacion(fresco);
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

  // The app may sit in the background for days; returning to it must not show last week's cuts.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estadoApp) => {
      if (estadoApp === 'active' && Date.now() - ultimoIntento.current > REFRESCO_AL_VOLVER_MS) refrescar();
    });
    return () => sub.remove();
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

/**
 * Names of the user's places that this outage reaches, as the outage shows them.
 * Matching is by catalog id, so "SANTA INES" in the file still finds the user's "Santa Inés".
 */
export function afectaA(corte: Corte, municipio: Eleccion | null, sectores: Eleccion[]): string[] {
  if (!municipio || corte.municipioId !== municipio.id) return [];
  const mios = new Set(sectores.map((s) => s.id));
  return corte.sectores.filter((_, i) => {
    const id = corte.sectorIds[i];
    return id != null && mios.has(id);
  });
}
