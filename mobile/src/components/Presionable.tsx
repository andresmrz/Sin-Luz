import { ReactNode } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Rows use the ripple only; buttons also scale. */
  escalar?: boolean;
};

export function Presionable({ children, style, escalar = false, accessibilityRole = 'button', ...rest }: Props) {
  const { colors } = useTheme();
  const reducir = useReducedMotion();
  const escala = useSharedValue(1);
  const animado = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      android_ripple={{ color: colors.ripple, foreground: true }}
      onPressIn={() => {
        if (escalar && !reducir) escala.set(withTiming(0.97, { duration: motion.fast }));
      }}
      onPressOut={() => {
        if (escalar) escala.set(withSpring(1));
      }}
      style={[style, escalar ? animado : null]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
