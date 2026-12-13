import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Corte } from '@/data/types';
import { listaCorta } from './texto';
import { diaRelativo, frase, rango } from './tiempo';

// Local reminders (1 day and 1 hour before). Push alerts for new or changed cuts: lib/push.ts.
export const CANAL = 'cortes';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** The Android channel for every SinLuz notification, local or push. */
export async function asegurarCanal() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Cortes de luz',
    // eslint-disable-next-line import/namespace -- re-exported enum the plugin cannot follow; it exists at runtime
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export type EstadoPermiso = 'concedido' | 'negado' | 'sin-preguntar';

export async function estadoPermiso(): Promise<EstadoPermiso> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'concedido';
    if (status === 'denied') return 'negado';
    return 'sin-preguntar';
  } catch {
    return 'sin-preguntar';
  }
}

export async function pedirPermiso(): Promise<boolean> {
  try {
    // Android 13+ only shows the prompt once a channel exists.
    await asegurarCanal();
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

type Opciones = { dia: boolean; hora: boolean };

export async function programarRecordatorios(cortes: { corte: Corte; mios: string[] }[], op: Opciones) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if ((await estadoPermiso()) !== 'concedido') return;
    await asegurarCanal();
    const ahora = Date.now();
    for (const { corte, mios } of cortes) {
      if (corte.estado === 'cancelado') continue;
      const inicio = new Date(corte.inicio);
      const fin = new Date(corte.fin);
      const donde = listaCorta(mios);
      const avisos: { cuando: number; titulo: string }[] = [];
      if (op.dia) avisos.push({ cuando: inicio.getTime() - 86_400_000, titulo: `Mañana se va la luz en ${donde}` });
      if (op.hora) avisos.push({ cuando: inicio.getTime() - 3_600_000, titulo: `En una hora se va la luz en ${donde}` });
      for (const a of avisos) {
        if (a.cuando <= ahora) continue;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: a.titulo,
            body: frase(`${diaRelativo(inicio)}, de ${rango(inicio, fin)}`),
            data: { url: `sinluz://corte/${corte.id}` },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(a.cuando), channelId: CANAL },
        });
      }
    }
  } catch {
    // Scheduling is best effort; the app still shows every outage.
  }
}
