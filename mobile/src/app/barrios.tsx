import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal } from '@/components/Botones';
import { SelectorBarrios } from '@/components/SelectorBarrios';
import { T } from '@/components/T';
import { Eleccion } from '@/data/types';
import { useLugares } from '@/state/lugares';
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
  const cambiaMunicipio = !!nuevo && nuevo !== prefs.municipio?.id;
  const municipioId = cambiaMunicipio ? nuevo : (prefs.municipio?.id ?? null);
  const mun = useLugares().municipio(municipioId);
  const nombreMunicipio = mun?.nombre ?? prefs.municipio?.nombre ?? '';
  const [seleccion, setSeleccion] = useState<Eleccion[]>(cambiaMunicipio ? [] : prefs.sectores);
  // Set when leaving on purpose (saved or discarded) so the guard lets the navigation through.
  const [saliendo, setSaliendo] = useState(false);

  const original = cambiaMunicipio ? [] : prefs.sectores;
  const sucio = seleccion.length !== original.length || seleccion.some((b) => !original.some((o) => o.id === b.id));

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
    if (municipioId) actualizar({ municipio: { id: municipioId, nombre: nombreMunicipio }, sectores: seleccion });
    setSaliendo(true);
    // Let the state settle before leaving so usePreventRemove sees `saliendo`.
    setTimeout(() => router.back(), 0);
  };

  const alto = size.row + space.lg + Math.max(insets.bottom, space.lg);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: cambiaMunicipio ? `Barrios de ${nombreMunicipio}` : 'Tus barrios' }} />
      <SelectorBarrios
        municipioId={municipioId}
        seleccion={seleccion}
        onCambio={setSeleccion}
        espacioInferior={alto + space.lg}
        encabezado={
          cambiaMunicipio ? (
            <T variant="body" tone="muted" style={{ paddingTop: space.sm }}>
              Cambias de municipio a {nombreMunicipio}. Elige tus barrios ahí para seguir recibiendo avisos.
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
