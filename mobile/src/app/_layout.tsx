import { Archivo_600SemiBold, Archivo_700Bold, useFonts } from '@expo-google-fonts/archivo';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PantallaInicio } from '@/components/PantallaInicio';
import { programarRecordatorios } from '@/lib/avisos';
import { afectaA, CortesProvider, useCortes, vigentes } from '@/state/cortes';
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
    if (!publicacion || prefs.sectores.length === 0) return;
    const mios = vigentes(publicacion.cortes)
      .map((corte) => ({ corte, mios: afectaA(corte, prefs.municipio, prefs.sectores) }))
      .filter((x) => x.mios.length > 0);
    programarRecordatorios(mios, { dia: prefs.recordatorioDia, hora: prefs.recordatorioHora });
  }, [publicacion, prefs.municipio, prefs.sectores, prefs.recordatorioDia, prefs.recordatorioHora]);
}

/** When the admin renames a place, the saved copy of its name follows (ids never change). */
function useNombresAlDia() {
  const { prefs, actualizar } = usePreferencias();
  const { municipio, lugar, estado } = useLugares();
  useEffect(() => {
    if (estado !== 'listo' || !prefs.municipio) return;
    const m = municipio(prefs.municipio.id);
    const sectores = prefs.sectores.map((s) => ({ id: s.id, nombre: lugar(s.id)?.nombre ?? s.nombre }));
    const cambioMunicipio = !!m && m.nombre !== prefs.municipio.nombre;
    const cambioSectores = sectores.some((s, i) => s.nombre !== prefs.sectores[i].nombre);
    if (cambioMunicipio || cambioSectores) {
      actualizar({ municipio: m ? { id: m.id, nombre: m.nombre } : prefs.municipio, sectores });
    }
  }, [estado, municipio, lugar, prefs.municipio, prefs.sectores, actualizar]);
}
