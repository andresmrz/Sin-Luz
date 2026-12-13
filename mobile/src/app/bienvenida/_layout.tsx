import { Stack } from 'expo-router';
import { useTheme } from '@/theme/useTheme';

export default function BienvenidaLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.surface },
        title: '',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="barrios" />
    </Stack>
  );
}
