import { View } from 'react-native';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export function Separador({ sangria = true }: { sangria?: boolean }) {
  const { colors } = useTheme();
  return <View style={{ height: size.hairline, backgroundColor: colors.hairline, marginLeft: sangria ? space.lg : 0 }} />;
}
