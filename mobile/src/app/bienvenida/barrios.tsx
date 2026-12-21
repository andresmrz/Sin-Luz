import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal } from '@/components/Botones';
import { SelectorBarrios } from '@/components/SelectorBarrios';
import { T } from '@/components/T';
import { Eleccion } from '@/data/types';
import { pedirPermiso } from '@/lib/avisos';
import { useLugares } from '@/state/lugares';
import { conSectores, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Onboarding step 2: neighborhoods, then the notification permission on "Avisarme". */
export default function BienvenidaBarrios() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { municipio: municipioId } = useLocalSearchParams<{ municipio: string }>();
  const { prefs, actualizar } = usePreferencias();
  const mun = useLugares().municipio(municipioId);
  const [seleccion, setSeleccion] = useState<Eleccion[]>([]);
  const [guardando, setGuardando] = useState(false);

  const avisarme = async () => {
    setGuardando(true);
    const concedido = await pedirPermiso();
    if (concedido) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (mun) actualizar(conSectores(prefs, { id: mun.id, nombre: mun.nombre }, seleccion));
    router.dismissTo('/');
  };

  const alto = size.row + space.lg + Math.max(insets.bottom, space.lg) + space.xxxl;

  return (
    <View style={{ flex: 1 }}>
      <SelectorBarrios
        municipioId={municipioId}
        seleccion={seleccion}
        onCambio={setSeleccion}
        espacioInferior={alto + space.lg}
        encabezado={
          <View style={{ gap: space.xs }}>
            <T variant="body" tone="muted">{mun?.nombre}</T>
            <T variant="title" weight="600" accessibilityRole="header">¿En qué barrios quieres avisos?</T>
            <T variant="body" tone="muted">Tu casa, tu trabajo, donde viven tus papás.</T>
          </View>
        }
      />
      <View style={[estilos.pie, { paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: colors.surface, borderTopColor: colors.hairline }]}>
        <T variant="body" tone="muted">
          Te recordamos un día y una hora antes de cada corte en tus barrios.
        </T>
        <BotonPrincipal etiqueta="Avisarme" onPress={avisarme} deshabilitado={seleccion.length === 0 || !mun} cargando={guardando} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md, borderTopWidth: 1 },
});
