import { useSyncExternalStore } from 'react';

// Municipality shown on the Cortes list. Independent from the user's own municipality,
// so browsing another town does not change their alerts.
let actual: string | null = null;
const oyentes = new Set<() => void>();

export function setMunicipioLista(m: string) {
  actual = m;
  oyentes.forEach((o) => o());
}

export function useMunicipioLista(): string | null {
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => actual,
  );
}
