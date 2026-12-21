import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

type Props = {
  mensaje: string;
  accion?: { etiqueta: string; onPress: () => void };
  onCerrar: () => void;
  /** Distance from the bottom when something already covers the inset (tab bar, floating button). */
  inferior?: number;
};

/**
 * One floating message at a time, above the bottom inset. Overlays content (never pushes layout).
 * With an action it stays 8 s; without one, 4 s.
 */
export function AvisoFlotante({ mensaje, accion, onCerrar, inferior }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const t = setTimeout(onCerrar, accion ? 8000 : 4000);
    return () => clearTimeout(t);
  }, [mensaje, accion, onCerrar]);

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, estilos.capa, { paddingBottom: inferior ?? Math.max(insets.bottom, space.lg) }]}>
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(120)}
        accessibilityLiveRegion="polite"
        style={[estilos.caja, { backgroundColor: colors.text }]}
      >
        <T variant="body" style={[estilos.mensaje, { color: colors.surface }]}>
          {mensaje}
        </T>
        {accion ? (
          <Presionable onPress={() => { accion.onPress(); onCerrar(); }} style={estilos.accion}>
            <T variant="body" weight="700" style={{ color: colors.accent }}>
              {accion.etiqueta}
            </T>
          </Presionable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  capa: { justifyContent: 'flex-end', paddingHorizontal: space.lg },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.row,
    borderRadius: radius.control,
    paddingLeft: space.lg,
    paddingRight: space.sm,
  },
  mensaje: { flex: 1, paddingVertical: space.md },
  accion: { minHeight: size.touch, minWidth: size.touch, justifyContent: 'center', paddingHorizontal: space.md },
});
