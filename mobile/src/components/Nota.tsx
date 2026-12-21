import { MaterialIcons } from '@expo/vector-icons';
import { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

/** Inline banner on the container surface: an icon, one sentence and an optional action below. */
export function Nota({ icono, texto, accion }: { icono: ComponentProps<typeof MaterialIcons>['name']; texto: string; accion?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[estilos.caja, { backgroundColor: colors.surfaceContainer }]}>
      <View style={estilos.fila}>
        <MaterialIcons name={icono} size={size.icon} color={colors.textMuted} />
        <T variant="body" style={{ flex: 1 }}>
          {texto}
        </T>
      </View>
      {accion ? <View style={estilos.accion}>{accion}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { borderRadius: radius.control, paddingVertical: space.md, paddingLeft: space.lg, paddingRight: space.md, gap: space.xs },
  fila: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  accion: { alignSelf: 'flex-end' },
});
