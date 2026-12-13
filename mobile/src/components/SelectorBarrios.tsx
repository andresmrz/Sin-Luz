import { MaterialIcons } from '@expo/vector-icons';
import { ReactElement, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { barriosDe } from '@/data/catalogo';
import { contiene } from '@/lib/texto';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Buscador } from './Buscador';
import { Presionable } from './Presionable';
import { Separador } from './Separador';
import { T } from './T';

type Props = {
  municipio: string | null;
  seleccion: string[];
  onCambio: (s: string[]) => void;
  encabezado?: ReactElement;
  espacioInferior: number;
};

/** Multi-select neighborhood list with search. Shared by onboarding and the edit modal. */
export function SelectorBarrios({ municipio, seleccion, onCambio, encabezado, espacioInferior }: Props) {
  const { colors } = useTheme();
  const [consulta, setConsulta] = useState('');
  const barrios = useMemo(() => barriosDe(municipio), [municipio]);
  const visibles = useMemo(() => barrios.filter((b) => contiene(b, consulta)), [barrios, consulta]);

  const alternar = (b: string) =>
    onCambio(seleccion.includes(b) ? seleccion.filter((x) => x !== b) : [...seleccion, b]);

  return (
    <FlatList
      data={visibles}
      keyExtractor={(b) => b}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: espacioInferior }}
      ListHeaderComponent={
        <View style={estilos.cabecera}>
          {encabezado}
          <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar barrio o vereda" etiqueta="Buscar barrio o vereda" />
          <T variant="body" tone="muted" style={estilos.conteo}>
            {seleccion.length === 0
              ? 'Elige uno o varios.'
              : seleccion.length === 1
                ? '1 barrio elegido.'
                : `${seleccion.length} barrios elegidos.`}
          </T>
        </View>
      }
      ItemSeparatorComponent={() => <Separador />}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <T variant="bodyLarge">No encontramos “{consulta}” en {municipio}.</T>
          <T variant="body" tone="muted">
            Prueba con otra forma de escribirlo o sin tildes. Si tu barrio no aparece, elige el más cercano.
          </T>
        </View>
      }
      renderItem={({ item }) => {
        const activo = seleccion.includes(item);
        return (
          <Presionable
            onPress={() => alternar(item)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: activo }}
            accessibilityLabel={item}
            style={estilos.fila}
          >
            <MaterialIcons
              name={activo ? 'check-box' : 'check-box-outline-blank'}
              size={size.icon}
              color={activo ? colors.text : colors.textMuted}
            />
            <T variant="bodyLarge" weight={activo ? '600' : '400'} style={estilos.nombre}>
              {item}
            </T>
          </Presionable>
        );
      }}
    />
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm },
  conteo: { marginTop: space.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: size.row, paddingHorizontal: space.lg },
  nombre: { flex: 1 },
  vacio: { padding: space.lg, gap: space.sm },
});
