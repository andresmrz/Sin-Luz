import { MaterialIcons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

type Opcion = { clave: string; etiqueta: string };

/**
 * Filter chips in one scrolling row. The chosen one is pale amber with a check, so the state does
 * not rest on color alone; the rest are outlined.
 */
export function Chips({ opciones, valor, onCambio, etiqueta }: { opciones: Opcion[]; valor: string; onCambio: (clave: string) => void; etiqueta: string }) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={etiqueta}
      contentContainerStyle={estilos.fila}
    >
      {opciones.map((o) => {
        const activo = o.clave === valor;
        return (
          <Presionable
            key={o.clave}
            onPress={() => onCambio(o.clave)}
            accessibilityRole="radio"
            accessibilityState={{ selected: activo }}
            style={estilos.toque}
          >
            <View
              style={[
                estilos.chip,
                activo
                  ? { backgroundColor: colors.tonal, borderColor: colors.tonal }
                  : { borderColor: colors.outline },
              ]}
            >
              {activo ? <MaterialIcons name="check" size={size.iconSmall} color={colors.onTonal} /> : null}
              <T variant="body" weight="600" style={{ color: activo ? colors.onTonal : colors.text }} numberOfLines={1}>
                {o.etiqueta}
              </T>
            </View>
          </Presionable>
        );
      })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  fila: { paddingHorizontal: space.lg, gap: space.sm },
  toque: { minHeight: size.touch, justifyContent: 'center', borderRadius: radius.chip, overflow: 'hidden' },
  chip: {
    minHeight: size.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.chip,
    borderWidth: size.hairline,
  },
});
