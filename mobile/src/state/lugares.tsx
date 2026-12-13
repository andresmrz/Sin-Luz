import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { descargarCatalogo } from '@/data/fuente';
import { Catalogo, Lugar, Municipio } from '@/data/types';
import { compararNombres } from '@/lib/texto';

const CLAVE = 'sinluz.lugares.v1';
const CLAVE_FECHA = 'sinluz.lugares.fecha';
// The catalog changes when the admin adds places, not every hour: refresh at most once a day
// unless there is no copy yet.
const VIGENCIA_MS = 24 * 60 * 60 * 1000;

export type EstadoLugares = 'cargando' | 'listo' | 'error';

type Ctx = {
  estado: EstadoLugares;
  /** Municipalities that have at least one place, alphabetical. */
  municipios: Municipio[];
  municipio: (id: string | null | undefined) => Municipio | undefined;
  lugar: (id: string) => Lugar | undefined;
  reintentar: () => void;
};

const LugaresContext = createContext<Ctx | null>(null);

export function LugaresProvider({ children }: { children: ReactNode }) {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [estado, setEstado] = useState<EstadoLugares>('cargando');
  const tieneCopia = useRef(false);
  const fechaCopia = useRef(0);

  const descargar = useCallback(async () => {
    try {
      const cat = await descargarCatalogo();
      setCatalogo(cat);
      setEstado('listo');
      tieneCopia.current = true;
      fechaCopia.current = Date.now();
      AsyncStorage.multiSet([[CLAVE, JSON.stringify(cat)], [CLAVE_FECHA, String(Date.now())]]).catch(() => {});
    } catch {
      if (!tieneCopia.current) setEstado('error');
    }
  }, []);

  useEffect(() => {
    AsyncStorage.multiGet([CLAVE, CLAVE_FECHA])
      .then(([[, raw], [, fecha]]) => {
        if (raw) {
          setCatalogo(JSON.parse(raw));
          setEstado('listo');
          tieneCopia.current = true;
          fechaCopia.current = Number(fecha) || 0;
        }
        if (!raw || !fecha || Date.now() - Number(fecha) > VIGENCIA_MS) descargar();
      })
      .catch(() => descargar());
  }, [descargar]);

  // Same daily rule when the app comes back from the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estadoApp) => {
      if (estadoApp === 'active' && tieneCopia.current && Date.now() - fechaCopia.current > VIGENCIA_MS) descargar();
    });
    return () => sub.remove();
  }, [descargar]);

  const value = useMemo<Ctx>(() => {
    const municipios = (catalogo?.municipios ?? [])
      .filter((m) => m.sectores.length > 0)
      .sort((a, b) => compararNombres(a.nombre, b.nombre));
    const porMunicipio = new Map(municipios.map((m) => [m.id, m]));
    const porLugar = new Map<string, Lugar>();
    for (const m of municipios) for (const s of m.sectores) porLugar.set(s.id, s);
    return {
      estado,
      municipios,
      municipio: (id) => (id ? porMunicipio.get(id) : undefined),
      lugar: (id) => porLugar.get(id),
      reintentar: () => {
        setEstado('cargando');
        descargar();
      },
    };
  }, [catalogo, estado, descargar]);

  return <LugaresContext.Provider value={value}>{children}</LugaresContext.Provider>;
}

export function useLugares(): Ctx {
  const ctx = useContext(LugaresContext);
  if (!ctx) throw new Error('useLugares outside LugaresProvider');
  return ctx;
}
