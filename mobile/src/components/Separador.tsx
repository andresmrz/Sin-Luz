import { View } from 'react-native';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Hairline between rows. `sangria` indents it to the text (16 dp) or to a custom start. */
export function Separador({ sangria = true }: { sangria?: boolean | number }) {
  const { colors } = useTheme();
  const izquierda = typeof sangria === 'number' ? sangria : sangria ? space.lg : 0;
  return <View style={{ height: size.hairline, backgroundColor: colors.hairline, marginLeft: izquierda }} />;
}
