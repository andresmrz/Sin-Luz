import { Archivo_600SemiBold, Archivo_700Bold, useFonts } from '@expo-google-fonts/archivo';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { programarRecordatorios } from '@/lib/avisos';
import { afectaA, CortesProvider, useCortes, vigentes } from '@/state/cortes';
import { PreferenciasProvider, usePreferencias } from '@/state/preferencias';
import { useTheme } from '@/theme/useTheme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PreferenciasProvider>
        <CortesProvider>
          <Navegacion />
        </CortesProvider>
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

  useEffect(() => {
    if (preparado) SplashScreen.hideAsync().catch(() => {});
  }, [preparado]);

  useAbrirDesdeNotificacion();
  useRecordatorios();

  if (!preparado) return null;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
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
    </>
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
    if (!publicacion || prefs.barrios.length === 0) return;
    const mios = vigentes(publicacion.cortes)
      .map((corte) => ({ corte, mios: afectaA(corte, prefs.municipio, prefs.barrios) }))
      .filter((x) => x.mios.length > 0);
    programarRecordatorios(mios, { dia: prefs.recordatorioDia, hora: prefs.recordatorioHora });
  }, [publicacion, prefs.municipio, prefs.barrios, prefs.recordatorioDia, prefs.recordatorioHora]);
}
