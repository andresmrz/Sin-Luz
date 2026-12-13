import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FranjaDia } from '@/components/FranjaDia';
import { ListaMunicipios } from '@/components/ListaMunicipios';
import { T } from '@/components/T';
import { space } from '@/theme/tokens';

/** Onboarding step 1: no slides, it collects the municipality right away. */
export default function Bienvenida() {
  const insets = useSafeAreaInsets();
  const ejemploInicio = new Date();
  ejemploInicio.setHours(8, 0, 0, 0);
  const ejemploFin = new Date();
  ejemploFin.setHours(14, 0, 0, 0);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.xl }}>
      <ListaMunicipios
        onElegir={(m) => router.push({ pathname: '/bienvenida/barrios', params: { municipio: m.id } })}
        encabezado={
          <View style={estilos.intro}>
            <T variant="title" weight="600">SinLuz</T>
            <T variant="bodyLarge" tone="muted">
              Te avisamos cuando programen un corte de luz en tu barrio, con el horario exacto.
            </T>
            <View style={estilos.franja} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <FranjaDia inicio={ejemploInicio} fin={ejemploFin} mostrarAhora={false} />
            </View>
            <T variant="title" weight="600" style={estilos.pregunta} accessibilityRole="header">
              ¿En qué municipio vives?
            </T>
          </View>
        }
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  intro: { gap: space.sm, paddingBottom: space.sm },
  franja: { marginTop: space.xl, marginBottom: space.sm },
  pregunta: { marginTop: space.lg },
});
