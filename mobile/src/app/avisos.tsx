import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ReactNode, useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { getModoPrueba, ModoPrueba, setModoPrueba } from '@/data/fuente';
import { EstadoPermiso, estadoPermiso, pedirPermiso } from '@/lib/avisos';
import { AVISO_COMPLETO, FUENTE_URL, FUENTE_VISIBLE } from '@/lib/legal';
import { useCortes } from '@/state/cortes';
import { Preferencias, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const PRIVACIDAD = 'https://andresmrz.github.io/Sin-Luz/privacidad.html';

/** Cómo te avisamos: which alerts and reminders arrive, and where the data comes from. */
export default function Avisos() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, actualizar } = usePreferencias();
  const { refrescar } = useCortes();
  const [permiso, setPermiso] = useState<EstadoPermiso>('concedido');
  const [modo, setModo] = useState<ModoPrueba>(getModoPrueba());

  useFocusEffect(useCallback(() => { estadoPermiso().then(setPermiso); }, []));

  const interruptor = (clave: keyof Pick<Preferencias, 'avisosNuevos' | 'avisosCambios' | 'recordatorioDia' | 'recordatorioHora'>) => ({
    value: prefs[clave],
    onValueChange: (v: boolean) => actualizar({ [clave]: v }),
    trackColor: { true: colors.accent, false: colors.hairline },
    thumbColor: prefs[clave] ? colors.text : colors.textMuted,
  });

  const activarAvisos = async () => {
    if (permiso === 'negado') return Linking.openSettings();
    setPermiso((await pedirPermiso()) ? 'concedido' : 'negado');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) + space.xxxl }}>
        <Seccion titulo="Avisos" primera>
          {permiso !== 'concedido' ? (
            <>
              <FilaNavegar
                etiqueta="Los avisos están desactivados"
                valor={permiso === 'negado' ? 'Actívalos en los ajustes del teléfono' : 'Toca para activarlos'}
                onPress={activarAvisos}
                peligro
              />
              <Separador />
            </>
          ) : null}
          <FilaInterruptor etiqueta="Cuando programen un corte" detalle="En tus barrios" {...interruptor('avisosNuevos')} />
          <Separador />
          <FilaInterruptor etiqueta="Cuando cambien o cancelen un corte" detalle="De los que te afectan" {...interruptor('avisosCambios')} />
          <Separador />
          <FilaInterruptor etiqueta="Un día antes" {...interruptor('recordatorioDia')} />
          <Separador />
          <FilaInterruptor etiqueta="Una hora antes" {...interruptor('recordatorioHora')} />
        </Seccion>

        <Seccion titulo="Fuente de los datos y aviso">
          <View style={[estilos.fila, estilos.filaTexto]}>
            <T variant="body" weight="600">No es una app del gobierno</T>
          </View>
          <View style={[estilos.fila, estilos.filaTextoSigue]}>
            <T variant="body" tone="muted">{AVISO_COMPLETO}</T>
          </View>
          <Separador />
          <FilaNavegar etiqueta="Fuente oficial: mantenimientos programados" valor={FUENTE_VISIBLE} onPress={() => WebBrowser.openBrowserAsync(FUENTE_URL)} externo />
          <Separador />
          <FilaNavegar etiqueta="Política de privacidad" onPress={() => WebBrowser.openBrowserAsync(PRIVACIDAD)} externo />
          <Separador />
          <View style={[estilos.fila, estilos.filaTexto]}>
            <T variant="body" tone="muted">
              SinLuz no guarda datos tuyos. Para avisarte, el servicio de notificaciones de Google sabe qué barrios sigue este teléfono, sin tu nombre ni tu número.
            </T>
          </View>
        </Seccion>

        {__DEV__ ? (
          <Seccion titulo="Pruebas (solo desarrollo)">
            {(['normal', 'vacio', 'error', 'lento'] as ModoPrueba[]).map((m) => (
              <View key={m}>
                <Presionable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: modo === m }}
                  onPress={() => { setModoPrueba(m); setModo(m); refrescar(); }}
                  style={estilos.fila}
                >
                  <T variant="bodyLarge" style={{ flex: 1 }}>
                    {{ normal: 'Datos normales', vacio: 'Sin cortes', error: 'Sin conexión', lento: 'Conexión lenta' }[m]}
                  </T>
                  {modo === m ? <MaterialIcons name="check" size={size.icon} color={colors.text} /> : null}
                </Presionable>
                <Separador />
              </View>
            ))}
            <FilaNavegar etiqueta="Volver a la bienvenida" onPress={() => { actualizar({ municipios: [], sectores: [] }); router.dismissTo('/'); }} />
          </Seccion>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Seccion({ titulo, children, primera }: { titulo: string; children: ReactNode; primera?: boolean }) {
  return (
    <View style={primera ? estilos.primera : estilos.seccion}>
      <T variant="body" weight="700" tone="muted" accessibilityRole="header" style={estilos.tituloSeccion}>{titulo}</T>
      {children}
    </View>
  );
}

function FilaNavegar({ etiqueta, valor, onPress, externo, peligro }: { etiqueta: string; valor?: string; onPress: () => void; externo?: boolean; peligro?: boolean }) {
  const { colors } = useTheme();
  return (
    <Presionable onPress={onPress} style={estilos.fila} accessibilityRole={externo ? 'link' : 'button'}>
      <View style={{ flex: 1 }}>
        <T variant="bodyLarge" tone={peligro ? 'danger' : 'default'} weight={peligro ? '600' : '400'}>{etiqueta}</T>
        {valor ? <T variant="body" tone="muted">{valor}</T> : null}
      </View>
      <MaterialIcons name={externo ? 'open-in-new' : 'chevron-right'} size={size.icon} color={colors.textMuted} />
    </Presionable>
  );
}

function FilaInterruptor({ etiqueta, detalle, ...switchProps }: { etiqueta: string; detalle?: string } & React.ComponentProps<typeof Switch>) {
  return (
    <View style={estilos.fila}>
      <View style={{ flex: 1 }}>
        <T variant="bodyLarge">{etiqueta}</T>
        {detalle ? <T variant="body" tone="muted">{detalle}</T> : null}
      </View>
      <Switch accessibilityLabel={etiqueta} {...switchProps} />
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { marginTop: space.xl },
  primera: { marginTop: space.sm },
  tituloSeccion: { paddingHorizontal: space.lg, marginBottom: space.xs },
  fila: { flexDirection: 'row', alignItems: 'center', minHeight: size.row, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.md },
  filaTexto: { paddingVertical: space.md },
  filaTextoSigue: { paddingTop: 0, paddingBottom: space.md },
});
