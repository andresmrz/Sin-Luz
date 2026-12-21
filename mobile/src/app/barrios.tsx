import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal } from '@/components/Botones';
import { SelectorBarrios } from '@/components/SelectorBarrios';
import { T } from '@/components/T';
import { Eleccion } from '@/data/types';
import { useLugares } from '@/state/lugares';
import { conSectores, sectoresDe, sigueMunicipio, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Edit the neighborhoods followed in one town (modal). ?municipio= picks the town; without it, the
 * first followed one. A town not followed yet is being added (from Ajustes, Cortes or a detail).
 */
export default function EditarBarrios() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { municipio: param } = useLocalSearchParams<{ municipio?: string }>();
  const { prefs, actualizar } = usePreferencias();
  const municipioId = param ?? prefs.municipios[0]?.id ?? null;
  const agrega = !sigueMunicipio(prefs, municipioId);
  const mun = useLugares().municipio(municipioId);
  const nombreMunicipio = mun?.nombre ?? prefs.municipios.find((m) => m.id === municipioId)?.nombre ?? '';
  const original = sectoresDe(prefs, municipioId);
  const [seleccion, setSeleccion] = useState<Eleccion[]>(original);
  // Set when leaving on purpose (saved or discarded) so the guard lets the navigation through.
  const [saliendo, setSaliendo] = useState(false);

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
    if (municipioId) actualizar(conSectores(prefs, { id: municipioId, nombre: nombreMunicipio }, seleccion));
    setSaliendo(true);
    // Let the state settle before leaving so usePreventRemove sees `saliendo`.
    setTimeout(() => router.back(), 0);
  };

  const alto = size.row + space.lg + Math.max(insets.bottom, space.lg);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: `Barrios de ${nombreMunicipio}` }} />
      <SelectorBarrios
        municipioId={municipioId}
        seleccion={seleccion}
        onCambio={setSeleccion}
        espacioInferior={alto + space.lg}
        encabezado={
          agrega ? (
            <T variant="body" tone="muted" style={{ paddingTop: space.sm }}>
              Agregas {nombreMunicipio}. Te avisamos de los cortes en los barrios que elijas, igual que en los otros.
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
