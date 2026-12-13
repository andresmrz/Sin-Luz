import { Text, TextProps, TextStyle } from 'react-native';
import { fonts, type as typeScale, TypeVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Tone = 'default' | 'muted' | 'danger' | 'onAccent';

type Props = TextProps & {
  variant?: TypeVariant;
  tone?: Tone;
  /** Archivo with tabular figures: only for times, dates and durations. */
  numeral?: boolean;
  weight?: '400' | '500' | '600' | '700';
};

export function T({ variant = 'body', tone = 'default', numeral, weight, style, ...rest }: Props) {
  const { colors } = useTheme();
  const color =
    tone === 'muted' ? colors.textMuted : tone === 'danger' ? colors.danger : tone === 'onAccent' ? colors.onAccent : colors.text;
  const base: TextStyle = numeral
    ? {
        ...typeScale[variant],
        color,
        fontFamily: weight === '700' || variant === 'display' ? fonts.numeralBold : fonts.numeral,
        fontVariant: ['tabular-nums'],
        fontWeight: undefined, // weight comes from the font file
      }
    : { ...typeScale[variant], color, ...(weight ? { fontWeight: weight } : null) };
  return <Text style={[base, style]} {...rest} />;
}
