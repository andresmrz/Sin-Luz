import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { radius, size, space, type } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Props = { valor: string; onCambio: (v: string) => void; placeholder: string; etiqueta: string };

export function Buscador({ valor, onCambio, placeholder, etiqueta }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[estilos.campo, { backgroundColor: colors.surfaceAlt }]}>
      <MaterialIcons name="search" size={size.icon} color={colors.textMuted} />
      <TextInput
        value={valor}
        onChangeText={onCambio}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={etiqueta}
        autoCorrect={false}
        spellCheck={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[estilos.input, type.bodyLarge, { color: colors.text }]}
      />
      {valor ? (
        <Pressable onPress={() => onCambio('')} accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={space.md} style={estilos.borrar}>
          <MaterialIcons name="close" size={size.icon} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    borderRadius: radius.control,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  input: { flex: 1, paddingVertical: space.sm },
  borrar: { minWidth: size.icon, alignItems: 'center' },
});
