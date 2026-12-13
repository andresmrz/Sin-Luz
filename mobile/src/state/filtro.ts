import { useSyncExternalStore } from 'react';
import { Eleccion } from '@/data/types';

// Municipality shown on the Cortes list. Independent from the user's own municipality,
// so browsing another town does not change their alerts.
let actual: Eleccion | null = null;
const oyentes = new Set<() => void>();

export function setMunicipioLista(m: Eleccion) {
  actual = m;
  oyentes.forEach((o) => o());
}

export function useMunicipioLista(): Eleccion | null {
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => actual,
  );
}
