/**
 * Push alerts through Firebase Cloud Messaging topics, like following a match in a scores app.
 *
 * Each chosen place is followed on up to two topics:
 * - `n.<placeId>`: a cut was published there (switch "Cuando programen un corte").
 * - `c.<placeId>`: one of those cuts changed time or was cancelled (switch "Cuando cambien…").
 * A GitHub Action compares each publication with the previous one and sends one message per
 * place topic (see scripts/avisos/enviar.py). Messages for the same cut share an Android tag, so
 * a phone that follows two of its places shows a single notification.
 *
 * Expo Go has no Firebase native code: everything here is a no-op there.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { Preferencias } from '@/state/preferencias';

type Modulo = typeof import('@react-native-firebase/messaging');

let modulo: Modulo | null | undefined;

/** The messaging module, or null when the native code is not in this build (Expo Go). */
export function firebase(): Modulo | null {
  if (modulo !== undefined) return modulo;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return (modulo = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must not load in Expo Go
    modulo = require('@react-native-firebase/messaging') as Modulo;
  } catch {
    modulo = null;
  }
  return modulo;
}

const CLAVE_TEMAS = 'sinluz.push.temas';

export function temasDeseados(prefs: Preferencias): string[] {
  const temas: string[] = [];
  for (const s of prefs.sectores) {
    if (prefs.avisosNuevos) temas.push(`n.${s.id}`);
    if (prefs.avisosCambios) temas.push(`c.${s.id}`);
  }
  return temas;
}

let enCurso: Promise<void> = Promise.resolve();

/**
 * Follow exactly the topics the preferences ask for. Remembers what it followed, so only the
 * difference is sent. Calls are queued: a quick series of edits ends in the last state.
 */
export function sincronizarTemas(prefs: Preferencias): Promise<void> {
  enCurso = enCurso.then(() => sincronizar(prefs)).catch(() => {});
  return enCurso;
}

async function sincronizar(prefs: Preferencias) {
  const fb = firebase();
  if (!fb) return;
  const m = fb.getMessaging();
  const deseados = new Set(temasDeseados(prefs));
  const actuales = new Set<string>(JSON.parse((await AsyncStorage.getItem(CLAVE_TEMAS)) ?? '[]'));
  const guardar = () => AsyncStorage.setItem(CLAVE_TEMAS, JSON.stringify([...actuales]));
  try {
    for (const t of actuales) {
      if (deseados.has(t)) continue;
      await fb.unsubscribeFromTopic(m, t);
      actuales.delete(t);
    }
    for (const t of deseados) {
      if (actuales.has(t)) continue;
      await fb.subscribeToTopic(m, t);
      actuales.add(t);
    }
  } finally {
    // Keep what did succeed; the rest is retried on the next change or app start.
    await guardar();
  }
}

/** What a push carries besides the visible text. */
export type DatosAviso = { tipo?: string; corteId?: string; url?: string };
