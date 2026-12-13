import { router } from 'expo-router';
import { View } from 'react-native';
import { BotonPrincipal } from '@/components/Botones';
import { T } from '@/components/T';
import { space } from '@/theme/tokens';

export default function NoEncontrado() {
  return (
    <View style={{ padding: space.lg, gap: space.md }}>
      <T variant="title" weight="600">Esta página no existe</T>
      <T variant="bodyLarge" tone="muted">Puede que el enlace esté incompleto o que el corte ya no esté publicado.</T>
      <View style={{ marginTop: space.md }}>
        <BotonPrincipal etiqueta="Ir a Mi barrio" onPress={() => router.dismissTo('/')} />
      </View>
    </View>
  );
}
