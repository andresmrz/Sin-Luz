import { Archivo_600SemiBold, Archivo_700Bold, useFonts } from '@expo-google-fonts/archivo';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PantallaInicio } from '@/components/PantallaInicio';
import { asegurarCanal, CANAL } from '@/lib/avisos';
import { recordatoriosPara } from '@/lib/fondo';
import { DatosAviso, firebase, sincronizarTemas } from '@/lib/push';
import { CortesProvider, useCortes } from '@/state/cortes';
import { LugaresProvider, useLugares } from '@/state/lugares';
import { PreferenciasProvider, usePreferencias } from '@/state/preferencias';
import { useTheme } from '@/theme/useTheme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PreferenciasProvider>
        <LugaresProvider>
          <CortesProvider>
            <Navegacion />
          </CortesProvider>
        </LugaresProvider>
      </PreferenciasProvider>
    </GestureHandlerRootView>
  );
}

function Navegacion() {
  const { colors, scheme } = useTheme();
  const { listo } = usePreferencias();
  const [fuentes, errorFuentes] = useFonts({ Archivo_600SemiBold, Archivo_700Bold });
  const preparado = listo && (fuentes || !!errorFuentes);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.surface).catch(() => {});
  }, [colors.surface]);

  // PantallaInicio hides the native splash once its copy is drawn; this is only a fallback.
  useEffect(() => {
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 3000);
    return () => clearTimeout(t);
  }, []);

  useAbrirDesdeNotificacion();
  useRecordatorios();
  useAvisosPush();
  useNombresAlDia();

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {preparado ? <Pantallas /> : null}
      <PantallaInicio listo={preparado} />
    </>
  );
}

function Pantallas() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '600' },
        contentStyle: { backgroundColor: colors.surface },
        animation: 'default',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Mi barrio' }} />
      <Stack.Screen name="corte/[id]" options={{ title: '' }} />
      <Stack.Screen name="cortes" options={{ title: 'Cortes programados' }} />
      <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="bienvenida" options={{ headerShown: false }} />
      <Stack.Screen name="barrios" options={{ title: 'Tus barrios', presentation: 'modal' }} />
      <Stack.Screen name="municipio" options={{ title: 'Municipio', presentation: 'modal' }} />
      <Stack.Screen name="+not-found" options={{ title: 'No encontrado' }} />
    </Stack>
  );
}

/** Tapping a reminder opens the outage detail (data.url = sinluz://corte/<id>). */
function useAbrirDesdeNotificacion() {
  useEffect(() => {
    const abrir = (r: Notifications.NotificationResponse | null) => {
      const url = r?.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('sinluz://corte/')) {
        router.push(`/corte/${url.replace('sinluz://corte/', '')}`);
      }
    };
    try {
      abrir(Notifications.getLastNotificationResponse());
      const sub = Notifications.addNotificationResponseReceivedListener(abrir);
      return () => sub.remove();
    } catch {
      return undefined;
    }
  }, []);
}

/** Re-schedule local reminders whenever the data or the preferences change. */
function useRecordatorios() {
  const { publicacion } = useCortes();
  const { prefs } = usePreferencias();
  useEffect(() => {
    if (!publicacion) return;
    recordatoriosPara(publicacion, prefs);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the fields that change reminders
  }, [publicacion, prefs.sectores, prefs.recordatorioDia, prefs.recordatorioHora]);
}

const abrirCorte = (datos: DatosAviso | undefined) => {
  if (datos?.corteId) router.push(`/corte/${datos.corteId}`);
};

/**
 * Push alerts (Firebase): follow the topics of the chosen places, show alerts that arrive with
 * the app open (Android only draws them by itself when the app is in the background), refresh
 * the data they announce, and open the cut when one is tapped.
 */
function useAvisosPush() {
  const { prefs, listo } = usePreferencias();
  const { refrescar } = useCortes();

  useEffect(() => {
    if (!listo) return;
    asegurarCanal().catch(() => {});
    sincronizarTemas(prefs);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the fields that change topics
  }, [listo, prefs.sectores, prefs.avisosNuevos, prefs.avisosCambios]);

  useEffect(() => {
    const fb = firebase();
    if (!fb) return;
    const m = fb.getMessaging();
    fb.getInitialNotification(m).then((msg) => abrirCorte(msg?.data as DatosAviso)).catch(() => {});
    const quitarAbierta = fb.onNotificationOpenedApp(m, (msg) => abrirCorte(msg.data as DatosAviso));
    const quitarMensaje = fb.onMessage(m, (msg) => {
      refrescar(true);
      const n = msg.notification;
      if (!n?.title) return;
      const datos = msg.data as DatosAviso | undefined;
      Notifications.scheduleNotificationAsync({
        // Same id for the same cut (or the same test): a phone following two affected places
        // gets one message per place, and the second replaces the first instead of stacking.
        identifier: `push.${datos?.corteId || datos?.tipo || 'aviso'}`,
        content: {
          title: n.title,
          body: n.body ?? '',
          data: datos?.corteId ? { url: `sinluz://corte/${datos.corteId}` } : {},
        },
        trigger: { channelId: CANAL },
      }).catch(() => {});
    });
    return () => {
      quitarAbierta();
      quitarMensaje();
    };
  }, [refrescar]);
}

/** When the admin renames a place, the saved copy of its name follows (ids never change). */
function useNombresAlDia() {
  const { prefs, actualizar } = usePreferencias();
  const { municipio, lugar, estado } = useLugares();
  useEffect(() => {
    if (estado !== 'listo' || prefs.municipios.length === 0) return;
    const municipios = prefs.municipios.map((m) => ({ id: m.id, nombre: municipio(m.id)?.nombre ?? m.nombre }));
    const sectores = prefs.sectores.map((s) => ({ ...s, nombre: lugar(s.id)?.nombre ?? s.nombre }));
    const cambioMunicipios = municipios.some((m, i) => m.nombre !== prefs.municipios[i].nombre);
    const cambioSectores = sectores.some((s, i) => s.nombre !== prefs.sectores[i].nombre);
    if (cambioMunicipios || cambioSectores) actualizar({ municipios, sectores });
  }, [estado, municipio, lugar, prefs.municipios, prefs.sectores, actualizar]);
}
