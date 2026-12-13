import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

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

/** Secondary action: text only, ink, with a full touch target. */
export function BotonTexto({ etiqueta, onPress, tono = 'default' }: { etiqueta: string; onPress: () => void; tono?: 'default' | 'danger' }) {
  return (
    <Presionable onPress={onPress} style={estilos.texto} hitSlop={space.sm}>
      <View>
        <T variant="body" weight="600" tone={tono === 'danger' ? 'danger' : 'default'} style={estilos.subrayado}>
          {etiqueta}
        </T>
      </View>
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
  texto: { minHeight: size.touch, justifyContent: 'center', alignSelf: 'flex-start' },
  subrayado: { textDecorationLine: 'underline' },
});
