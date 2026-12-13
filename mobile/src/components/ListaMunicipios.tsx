import { MaterialIcons } from '@expo/vector-icons';
import { ReactElement, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MUNICIPIOS } from '@/data/catalogo';
import { contiene } from '@/lib/texto';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Buscador } from './Buscador';
import { Presionable } from './Presionable';
import { Separador } from './Separador';
import { T } from './T';

type Props = { actual?: string | null; onElegir: (m: string) => void; encabezado?: ReactElement };

export function ListaMunicipios({ actual, onElegir, encabezado }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [consulta, setConsulta] = useState('');
  const visibles = useMemo(() => MUNICIPIOS.filter((m) => contiene(m.nombre, consulta)), [consulta]);

  return (
    <FlatList
      data={visibles}
      keyExtractor={(m) => m.nombre}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) }}
      ListHeaderComponent={
        <View style={estilos.cabecera}>
          {encabezado}
          <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar municipio" etiqueta="Buscar municipio" />
        </View>
      }
      ItemSeparatorComponent={() => <Separador />}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <T variant="bodyLarge">Todavía no tenemos datos de “{consulta}”.</T>
          <T variant="body" tone="muted">Por ahora SinLuz cubre estos municipios del Cauca. Vamos sumando más.</T>
        </View>
      }
      renderItem={({ item }) => {
        const elegido = item.nombre === actual;
        return (
          <Presionable
            onPress={() => onElegir(item.nombre)}
            accessibilityRole="radio"
            accessibilityState={{ selected: elegido }}
            accessibilityLabel={item.nombre}
            style={estilos.fila}
          >
            <T variant="bodyLarge" weight={elegido ? '600' : '400'} style={{ flex: 1 }}>{item.nombre}</T>
            {elegido ? <MaterialIcons name="check" size={size.icon} color={colors.text} /> : null}
          </Presionable>
        );
      }}
    />
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: space.lg, paddingBottom: space.sm, gap: space.md },
  fila: { flexDirection: 'row', alignItems: 'center', minHeight: size.row, paddingHorizontal: space.lg },
  vacio: { padding: space.lg, gap: space.sm },
});
