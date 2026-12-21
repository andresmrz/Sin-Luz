import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { fraccionDelDia, rango } from '@/lib/tiempo';
import { motion, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

/**
 * The signature: a 24 h ruler. Lit hours are amber, the outage is an ink block.
 * - "completa": Mi barrio and detail. Tick marks at 6 a. m., 12 m., 6 p. m. and a "now" marker when it is today.
 * - "minima": 4 dp line inside list rows, no ticks.
 * Without inicio/fin it draws a fully lit day (empty state).
 */
type Props = {
  inicio?: Date;
  fin?: Date;
  variante?: 'completa' | 'minima';
  animar?: boolean;
  cancelado?: boolean;
  /** Illustrations (onboarding) hide the "now" marker. */
  mostrarAhora?: boolean;
};

const MARCAS = [
  { f: 0.25, etiqueta: '6 a. m.' },
  { f: 0.5, etiqueta: '12 m.' },
  { f: 0.75, etiqueta: '6 p. m.' },
];

export function FranjaDia({ inicio, fin, variante = 'completa', animar = false, cancelado = false, mostrarAhora = true }: Props) {
  const { colors, scheme } = useTheme();
  const reducir = useReducedMotion();
  const [ancho, setAncho] = useState(0);
  const completa = variante === 'completa';
  const alto = completa ? size.rulerFull : size.rulerMini;

  const desde = inicio ? fraccionDelDia(inicio, inicio) : 0;
  const hasta = inicio && fin ? (fin.getDate() !== inicio.getDate() ? 1 : fraccionDelDia(fin, inicio)) : 0;
  const hayCorte = !!inicio && !!fin && !cancelado;

  const ahora = new Date();
  const esHoy = mostrarAhora && !!inicio && inicio.toDateString() === ahora.toDateString();
  const fAhora = fraccionDelDia(ahora, ahora);

  const escala = useSharedValue(animar && !reducir ? 0 : 1);
  useEffect(() => {
    if (animar && !reducir) {
      escala.set(withTiming(1, { duration: motion.slow, easing: Easing.out(Easing.cubic) }));
    }
  }, [animar, reducir, escala]);
  const estiloBloque = useAnimatedStyle(() => ({ transform: [{ scaleX: escala.get() }] }));

  const onLayout = (e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width);

  const etiquetaA11y = !inicio || !fin
    ? 'Con luz todo el día'
    : cancelado
      ? `Corte cancelado. Era de ${rango(inicio, fin)}`
      : `Sin luz de ${rango(inicio, fin)}`;

  // Mini rows: neutral track so a list of rows is not a wall of amber. surfaceAlt, not hairline,
  // so the track never reads as the divider between rows.
  const pista = completa ? colors.accent : colors.surfaceAlt;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquetaA11y}>
      {completa && esHoy && ancho > 0 ? (
        <T variant="caption" tone="muted" style={[estilos.ahoraEtiqueta, { left: Math.min(Math.max(fAhora * ancho - 20, 0), ancho - 40) }]}>
          Ahora
        </T>
      ) : null}
      <View onLayout={onLayout} style={{ height: alto, backgroundColor: cancelado ? colors.surfaceAlt : pista, overflow: 'visible' }}>
        {hayCorte && ancho > 0 ? (
          <Animated.View
            style={[
              estilos.bloque,
              {
                left: desde * ancho,
                width: Math.max((hasta - desde) * ancho, 2),
                backgroundColor: completa ? colors.outage : colors.text,
                borderColor: colors.outageBorder,
                borderWidth: completa && scheme === 'dark' ? size.hairline : 0,
              },
              estiloBloque,
            ]}
          />
        ) : null}
        {cancelado && inicio && fin && ancho > 0 ? (
          <View
            style={[
              estilos.bloque,
              { left: desde * ancho, width: (hasta - desde) * ancho, borderColor: colors.textMuted, borderWidth: size.hairline, borderStyle: 'dashed' },
            ]}
          />
        ) : null}
        {completa && esHoy && ancho > 0 ? (
          <View style={[estilos.ahora, { left: fAhora * ancho - 2, backgroundColor: colors.text, borderColor: colors.surface }]} />
        ) : null}
      </View>
      {completa ? (
        <View style={estilos.marcas}>
          {MARCAS.map((m) => (
            <View key={m.f} style={[estilos.marca, { left: `${m.f * 100}%` }]}>
              <View style={[estilos.tick, { backgroundColor: colors.textMuted }]} />
              <T variant="caption" tone="muted" style={estilos.marcaTexto}>
                {m.etiqueta}
              </T>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { position: 'absolute', top: 0, bottom: 0, transformOrigin: 'left' },
  ahora: { position: 'absolute', top: -space.xs, bottom: -space.xs, width: 4, borderLeftWidth: 1, borderRightWidth: 1 },
  ahoraEtiqueta: { position: 'absolute', top: -space.xl, width: 40, textAlign: 'center' },
  marcas: { height: space.xl + space.xs, marginTop: space.xs },
  marca: { position: 'absolute', top: 0, alignItems: 'center', width: 60, marginLeft: -30 },
  tick: { width: 1, height: space.xs + 2 },
  marcaTexto: { marginTop: 2 },
});
