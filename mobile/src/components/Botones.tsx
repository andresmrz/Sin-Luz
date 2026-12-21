import { MaterialIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

type Icono = ComponentProps<typeof MaterialIcons>['name'];
type Props = { etiqueta: string; onPress: () => void; deshabilitado?: boolean; cargando?: boolean };

/** The one filled amber action per screen. */
export function BotonPrincipal({ etiqueta, onPress, deshabilitado, cargando }: Props) {
  const { colors } = useTheme();
  const inactivo = deshabilitado || cargando;
  return (
    <Presionable
      escalar
      onPress={onPress}
      disabled={inactivo}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      style={[estilos.principal, { backgroundColor: colors.accent, opacity: deshabilitado ? 0.45 : 1 }]}
    >
      {cargando ? <ActivityIndicator color={colors.onAccent} /> : <T variant="bodyLarge" weight="600" tone="onAccent">{etiqueta}</T>}
    </Presionable>
  );
}

/**
 * Low-emphasis action: ink text in a pill, no underline (that read as a web link), full touch
 * target. Optional leading icon, e.g. open-in-new for links that leave the app.
 */
export function BotonTexto({
  etiqueta,
  onPress,
  tono = 'default',
  icono,
  accesible,
}: {
  etiqueta: string;
  onPress: () => void;
  tono?: 'default' | 'danger';
  icono?: Icono;
  accesible?: string;
}) {
  const { colors } = useTheme();
  return (
    <Presionable onPress={onPress} style={estilos.texto} accessibilityLabel={accesible}>
      <View style={estilos.contenido}>
        {icono ? <MaterialIcons name={icono} size={size.iconSmall} color={tono === 'danger' ? colors.danger : colors.text} /> : null}
        <T variant="body" weight="600" tone={tono === 'danger' ? 'danger' : 'default'}>
          {etiqueta}
        </T>
      </View>
    </Presionable>
  );
}

/** Medium emphasis: pale amber pill. For the action that turns browsing into following. */
export function BotonTonal({ etiqueta, onPress, icono }: { etiqueta: string; onPress: () => void; icono?: Icono }) {
  const { colors } = useTheme();
  return (
    <Presionable onPress={onPress} style={estilos.toque}>
      <View style={[estilos.tonal, { backgroundColor: colors.tonal }]}>
        {icono ? <MaterialIcons name={icono} size={size.iconSmall} color={colors.onTonal} /> : null}
        <T variant="body" weight="600" style={{ color: colors.onTonal }}>
          {etiqueta}
        </T>
      </View>
    </Presionable>
  );
}

/** Extended floating action button: the one way to add a town, above the tab bar. */
export function BotonFlotante({ etiqueta, onPress, icono, inferior }: { etiqueta: string; onPress: () => void; icono: Icono; inferior: number }) {
  const { colors } = useTheme();
  return (
    <Presionable
      escalar
      onPress={onPress}
      style={[estilos.flotante, { backgroundColor: colors.accent, bottom: inferior, shadowColor: colors.text }]}
    >
      <MaterialIcons name={icono} size={size.icon} color={colors.onAccent} />
      <T variant="body" weight="600" tone="onAccent">
        {etiqueta}
      </T>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  principal: {
    minHeight: size.row,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    overflow: 'hidden',
  },
  texto: {
    minHeight: size.touch,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    marginHorizontal: -space.md, // the label lines up with the text around it
    overflow: 'hidden',
  },
  contenido: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  toque: { minHeight: size.touch, justifyContent: 'center', alignSelf: 'flex-start', borderRadius: radius.full, overflow: 'hidden' },
  tonal: {
    minHeight: size.tonalButton,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.lg - space.xs,
    paddingRight: space.lg,
    borderRadius: radius.full,
  },
  flotante: {
    position: 'absolute',
    right: space.lg,
    minHeight: size.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.lg + space.xs,
    borderRadius: radius.fab,
    elevation: 3,
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});
