import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const claro = require('../../assets/splash-icon.png');
const oscuro = require('../../assets/splash-icon-dark.png');

// Same size and position as the native splash (expo-splash-screen imageWidth 200, centred),
// so the hand-off is invisible.
const ANCHO = 200;
const ALTO = (ANCHO * 760) / 600;
// Long enough to read the name on a fast phone; never added on top of a slow start.
const MINIMO_MS = 700;

/**
 * The launch screen inside the app: takes over from the native splash, stays until the app is
 * ready (and at least MINIMO_MS), then fades out once. The only launch motion in the app.
 */
export function PantallaInicio({ listo }: { listo: boolean }) {
  const { colors, scheme } = useTheme();
  const reducir = useReducedMotion();
  const inicio = useRef(0);
  const [visible, setVisible] = useState(true);
  const opacidad = useSharedValue(1);
  const escala = useSharedValue(1);

  useEffect(() => {
    inicio.current = Date.now();
  }, []);

  useEffect(() => {
    if (!listo) return;
    const espera = Math.max(0, MINIMO_MS - (Date.now() - inicio.current));
    const t = setTimeout(() => {
      const duracion = reducir ? motion.fast : motion.slow;
      if (!reducir) escala.set(withTiming(1.04, { duration: duracion }));
      opacidad.set(
        withTiming(0, { duration: duracion }, (fin) => {
          if (fin) runOnJS(setVisible)(false);
        }),
      );
    }, espera);
    return () => clearTimeout(t);
  }, [listo, reducir, opacidad, escala]);

  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.get() }));
  const estiloMarca = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));

  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents={listo ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, estilo, estilos.centro, { backgroundColor: colors.surface }]}
      accessible
      accessibilityLabel="SinLuz, cargando"
    >
      <Animated.View style={estiloMarca}>
        <Image
          source={scheme === 'dark' ? oscuro : claro}
          style={{ width: ANCHO, height: ALTO }}
          onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})}
        />
      </Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  centro: { alignItems: 'center', justifyContent: 'center', zIndex: 10 },
});
