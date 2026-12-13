import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal } from '@/components/Botones';
import { SelectorBarrios } from '@/components/SelectorBarrios';
import { T } from '@/components/T';
import { usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Edit neighborhoods (modal). With ?municipio= it is the second step of changing municipality. */
export default function EditarBarrios() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { municipio: nuevo } = useLocalSearchParams<{ municipio?: string }>();
  const { prefs, actualizar } = usePreferencias();
  const municipio = nuevo ?? prefs.municipio;
  const cambiaMunicipio = !!nuevo && nuevo !== prefs.municipio;
  const [seleccion, setSeleccion] = useState<string[]>(cambiaMunicipio ? [] : prefs.barrios);
  // Set when leaving on purpose (saved or discarded) so the guard lets the navigation through.
  const [saliendo, setSaliendo] = useState(false);

  const original = cambiaMunicipio ? [] : prefs.barrios;
  const sucio = seleccion.length !== original.length || seleccion.some((b) => !original.includes(b));

  usePreventRemove(sucio && !saliendo, ({ data }) => {
    Alert.alert('¿Descartar los cambios?', 'Tus barrios quedarán como estaban.', [
      { text: 'Seguir editando', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          setSaliendo(true);
          setTimeout(() => navigation.dispatch(data.action), 0);
        },
      },
    ]);
  });

  const guardar = () => {
    actualizar({ municipio, barrios: seleccion });
    setSaliendo(true);
    // Let the state settle before leaving so usePreventRemove sees `saliendo`.
    setTimeout(() => router.back(), 0);
  };

  const alto = size.row + space.lg + Math.max(insets.bottom, space.lg);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: cambiaMunicipio ? `Barrios de ${municipio}` : 'Tus barrios' }} />
      <SelectorBarrios
        municipio={municipio}
        seleccion={seleccion}
        onCambio={setSeleccion}
        espacioInferior={alto + space.lg}
        encabezado={
          cambiaMunicipio ? (
            <T variant="body" tone="muted" style={{ paddingTop: space.sm }}>
              Cambias de municipio a {municipio}. Elige tus barrios ahí para seguir recibiendo avisos.
            </T>
          ) : undefined
        }
      />
      <View style={[estilos.pie, { paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: colors.surface, borderTopColor: colors.hairline }]}>
        <BotonPrincipal etiqueta="Guardar barrios" onPress={guardar} deshabilitado={seleccion.length === 0 || !sucio} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: 1 },
});
