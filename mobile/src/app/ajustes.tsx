import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ReactNode, useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvisoFlotante } from '@/components/AvisoFlotante';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { getModoPrueba, ModoPrueba, setModoPrueba } from '@/data/fuente';
import { EstadoPermiso, estadoPermiso, pedirPermiso } from '@/lib/avisos';
import { useCortes } from '@/state/cortes';
import { Eleccion } from '@/data/types';
import { conSectores, Preferencias, sectoresDe, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const FUENTE = 'https://www.ceoesp.com.co/mantenimientos-programados';

export default function Ajustes() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, actualizar } = usePreferencias();
  const { refrescar } = useCortes();
  const [permiso, setPermiso] = useState<EstadoPermiso>('concedido');
  const [aviso, setAviso] = useState<{ mensaje: string; deshacer?: () => void } | null>(null);
  const [modo, setModo] = useState<ModoPrueba>(getModoPrueba());

  useFocusEffect(useCallback(() => { estadoPermiso().then(setPermiso); }, []));

  // Removing the last place of a town also stops following the town; Undo brings both back.
  const quitar = (m: Eleccion, b: Eleccion) => {
    if (prefs.sectores.length === 1) {
      setAviso({ mensaje: 'Necesitas al menos un barrio para recibir avisos.' });
      return;
    }
    const antes = { municipios: prefs.municipios, sectores: prefs.sectores };
    const quedan = sectoresDe(prefs, m.id).filter((x) => x.id !== b.id);
    actualizar(conSectores(prefs, m, quedan));
    setAviso({
      mensaje: quedan.length === 0 ? `Quitaste ${b.nombre}. Ya no sigues ${m.nombre}.` : `Quitaste ${b.nombre}.`,
      deshacer: () => actualizar(antes),
    });
  };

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
        {prefs.municipios.map((m) => (
          <Seccion key={m.id} titulo={`Tus barrios en ${m.nombre}`}>
            {sectoresDe(prefs, m.id).map((b) => (
              <View key={b.id}>
                <View style={estilos.fila}>
                  <T variant="bodyLarge" style={{ flex: 1 }}>{b.nombre}</T>
                  <Pressable onPress={() => quitar(m, b)} accessibilityRole="button" accessibilityLabel={`Quitar ${b.nombre}`} hitSlop={space.sm} style={estilos.iconoBoton}>
                    <MaterialIcons name="close" size={size.icon} color={colors.textMuted} />
                  </Pressable>
                </View>
                <Separador />
              </View>
            ))}
            <FilaNavegar
              etiqueta="Agregar o cambiar barrios"
              onPress={() => router.push({ pathname: '/barrios', params: { municipio: m.id } })}
            />
          </Seccion>
        ))}
        <View style={estilos.seccion}>
          <Separador sangria={false} />
          <FilaNavegar
            etiqueta="Agregar otro municipio"
            valor="Con avisos y recordatorios, igual que los demás"
            onPress={() => router.push({ pathname: '/municipio', params: { para: 'agregar' } })}
          />
          <Separador sangria={false} />
        </View>

        <Seccion titulo="Avisos">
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

        <Seccion titulo="Datos">
          <FilaNavegar etiqueta="Publicación original" valor="Mantenimientos programados de la electrificadora" onPress={() => WebBrowser.openBrowserAsync(FUENTE)} externo />
          <Separador />
          <View style={[estilos.fila, estilos.filaTexto]}>
            <T variant="body" tone="muted">
              SinLuz es una app independiente y gratuita. No pertenece a la electrificadora. Toma los datos de su programación semanal de mantenimientos y no guarda datos tuyos. Para avisarte, el servicio de notificaciones de Google sabe qué barrios sigue este teléfono, sin tu nombre ni tu número.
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
      {aviso ? (
        <AvisoFlotante
          mensaje={aviso.mensaje}
          accion={aviso.deshacer ? { etiqueta: 'Deshacer', onPress: aviso.deshacer } : undefined}
          onCerrar={() => setAviso(null)}
        />
      ) : null}
    </View>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={estilos.seccion}>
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
  tituloSeccion: { paddingHorizontal: space.lg, marginBottom: space.xs },
  fila: { flexDirection: 'row', alignItems: 'center', minHeight: size.row, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.md },
  filaTexto: { paddingVertical: space.md },
  iconoBoton: { minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center', marginRight: -space.md },
});
