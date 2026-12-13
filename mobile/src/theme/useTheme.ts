import { useColorScheme } from 'react-native';
import { dark, light, Palette } from './tokens';

export function useTheme(): { colors: Palette; scheme: 'light' | 'dark' } {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { colors: scheme === 'dark' ? dark : light, scheme };
}
