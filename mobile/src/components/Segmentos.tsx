import { StyleSheet, View } from 'react-native';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

type Opcion<K extends string> = { clave: K; etiqueta: string; accesible?: string };

type Props<K extends string> = {
  opciones: Opcion<K>[];
  valor: K;
  onCambio: (k: K) => void;
  etiqueta: string;
};

/** One-of-several filter. The chosen option is a raised surface inside the track; no accent color. */
export function Segmentos<K extends string>({ opciones, valor, onCambio, etiqueta }: Props<K>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={etiqueta} style={[estilos.pista, { backgroundColor: colors.surfaceAlt }]}>
      {opciones.map((o) => {
        const activo = o.clave === valor;
        return (
          <Presionable
            key={o.clave}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={o.accesible ?? o.etiqueta}
            onPress={() => onCambio(o.clave)}
            style={[
              estilos.opcion,
              activo && { backgroundColor: colors.surface, borderColor: colors.hairline },
            ]}
          >
            <T variant="body" weight={activo ? '700' : '400'} tone={activo ? 'default' : 'muted'} numberOfLines={1}>
              {o.etiqueta}
            </T>
          </Presionable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  pista: { flexDirection: 'row', borderRadius: radius.control, padding: space.xs, gap: space.xs },
  opcion: {
    flex: 1,
    minHeight: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control - space.xs,
    borderWidth: size.hairline,
    borderColor: 'transparent',
    paddingHorizontal: space.sm,
    overflow: 'hidden',
  },
});
