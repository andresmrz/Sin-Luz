import { DimensionValue, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

/** Static placeholder block. No shimmer: MOTION 3 animates state changes only. */
export function Esqueleto({ ancho, alto }: { ancho: DimensionValue; alto: number }) {
  const { colors } = useTheme();
  return <View style={{ width: ancho, height: alto, backgroundColor: colors.surfaceAlt }} />;
}
