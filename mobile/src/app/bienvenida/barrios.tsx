import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal } from '@/components/Botones';
import { SelectorBarrios } from '@/components/SelectorBarrios';
import { T } from '@/components/T';
import { pedirPermiso } from '@/lib/avisos';
import { usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Onboarding step 2: neighborhoods, then the notification permission on "Avisarme". */
export default function BienvenidaBarrios() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { municipio } = useLocalSearchParams<{ municipio: string }>();
  const { actualizar } = usePreferencias();
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

  const avisarme = async () => {
    setGuardando(true);
    const concedido = await pedirPermiso();
    if (concedido) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    actualizar({ municipio, barrios: seleccion });
    router.dismissTo('/');
  };

  const alto = size.row + space.lg + Math.max(insets.bottom, space.lg) + space.xxxl;

  return (
    <View style={{ flex: 1 }}>
      <SelectorBarrios
        municipio={municipio}
        seleccion={seleccion}
        onCambio={setSeleccion}
        espacioInferior={alto + space.lg}
        encabezado={
          <View style={{ gap: space.xs }}>
            <T variant="body" tone="muted">{municipio}</T>
            <T variant="title" weight="600" accessibilityRole="header">¿En qué barrios quieres avisos?</T>
            <T variant="body" tone="muted">Tu casa, tu trabajo, donde viven tus papás.</T>
          </View>
        }
      />
      <View style={[estilos.pie, { paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: colors.surface, borderTopColor: colors.hairline }]}>
        <T variant="body" tone="muted">
          Te avisamos cuando programen un corte, y también un día y una hora antes.
        </T>
        <BotonPrincipal etiqueta="Avisarme" onPress={avisarme} deshabilitado={seleccion.length === 0} cargando={guardando} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md, borderTopWidth: 1 },
});
