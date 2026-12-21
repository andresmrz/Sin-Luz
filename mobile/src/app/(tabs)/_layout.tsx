import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { BarraPestanas } from '@/components/BarraPestanas';
import { usePreferencias } from '@/state/preferencias';
import { useTheme } from '@/theme/useTheme';

/** Three destinations: what is coming to my places, every cut in a town, the places I follow. */
export default function PestanasLayout() {
  const { colors } = useTheme();
  const { prefs } = usePreferencias();
  if (prefs.sectores.length === 0) return <Redirect href="/bienvenida" />;

  return (
    <Tabs
      tabBar={(props) => <BarraPestanas {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '600' },
        headerTitleAlign: 'left',
        sceneStyle: { backgroundColor: colors.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="cortes" options={{ title: 'Cortes' }} />
      <Tabs.Screen name="mis-barrios" options={{ title: 'Mis barrios' }} />
    </Tabs>
  );
}
