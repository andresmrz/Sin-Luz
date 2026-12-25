import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FranjaDia } from '@/components/FranjaDia';
import { ListaMunicipios } from '@/components/ListaMunicipios';
import { BotonTexto } from '@/components/Botones';
import { T } from '@/components/T';
import { AVISO_CORTO, EMPRESA, FUENTE_URL } from '@/lib/legal';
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
            <T variant="body" tone="muted">
              {AVISO_CORTO} Los cortes vienen de la publicación oficial de la {EMPRESA}.
            </T>
            <View style={estilos.enlace}>
              <BotonTexto etiqueta="Ver la fuente oficial" icono="open-in-new" onPress={() => WebBrowser.openBrowserAsync(FUENTE_URL)} />
            </View>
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
  enlace: { alignItems: 'flex-start' },
  franja: { marginTop: space.lg, marginBottom: space.sm },
  pregunta: { marginTop: space.lg },
});
