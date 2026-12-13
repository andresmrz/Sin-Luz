/**
 * Work that also runs without the app on screen: when a push arrives with the app closed,
 * Android wakes the JS just long enough to run `actualizarEnFondo`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { descargarPublicacion } from '@/data/fuente';
import { Publicacion } from '@/data/types';
import { afectaA, CLAVE_PUBLICACION, vigentes } from '@/state/cortes';
import { leerPreferencias, Preferencias } from '@/state/preferencias';
import { programarRecordatorios } from './avisos';

/** Schedule the day-before and hour-before reminders for the user's places. */
/** With no places left this clears every pending reminder. */
export function recordatoriosPara(pub: Publicacion, prefs: Preferencias) {
  const mios = vigentes(pub.cortes)
    .map((corte) => ({ corte, mios: afectaA(corte, prefs.municipio, prefs.sectores) }))
    .filter((x) => x.mios.length > 0);
  return programarRecordatorios(mios, { dia: prefs.recordatorioDia, hora: prefs.recordatorioHora });
}

/** New data was announced: fetch it, keep it for the next app start, redo the reminders. */
export async function actualizarEnFondo() {
  try {
    const [prefs, pub] = await Promise.all([leerPreferencias(), descargarPublicacion(true)]);
    await AsyncStorage.setItem(CLAVE_PUBLICACION, JSON.stringify(pub));
    await recordatoriosPara(pub, prefs);
  } catch {
    // Offline or the data is not there yet: the next app start or push tries again.
  }
}
