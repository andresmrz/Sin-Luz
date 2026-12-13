import { MaterialIcons } from '@expo/vector-icons';
import { ReactElement, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Eleccion, Lugar } from '@/data/types';
import { contiene } from '@/lib/texto';
import { useLugares } from '@/state/lugares';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Buscador } from './Buscador';
import { Presionable } from './Presionable';
import { Separador } from './Separador';
import { T } from './T';

type Props = {
  municipioId: string | null;
  seleccion: Eleccion[];
  onCambio: (s: Eleccion[]) => void;
  encabezado?: ReactElement;
  espacioInferior: number;
};

/** Multi-select list of a municipality's barrios and veredas, with search. Shared by onboarding and the edit modal. */
export function SelectorBarrios({ municipioId, seleccion, onCambio, encabezado, espacioInferior }: Props) {
  const { colors } = useTheme();
  const { municipio } = useLugares();
  const [consulta, setConsulta] = useState('');
  const mun = municipio(municipioId);
  const visibles = useMemo(
    () => (mun?.sectores ?? [])
      .filter((s) => contiene(s.nombre, consulta))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [mun, consulta],
  );
  const elegidos = useMemo(() => new Set(seleccion.map((s) => s.id)), [seleccion]);

  const alternar = (s: Lugar) =>
    onCambio(elegidos.has(s.id) ? seleccion.filter((x) => x.id !== s.id) : [...seleccion, { id: s.id, nombre: s.nombre }]);

  return (
    <FlatList
      data={visibles}
      keyExtractor={(s) => s.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={20}
      contentContainerStyle={{ paddingBottom: espacioInferior }}
      ListHeaderComponent={
        <View style={estilos.cabecera}>
          {encabezado}
          <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar barrio o vereda" etiqueta="Buscar barrio o vereda" />
          <T variant="body" tone="muted" style={estilos.conteo}>
            {seleccion.length === 0
              ? 'Elige uno o varios.'
              : seleccion.length === 1
                ? '1 elegido.'
                : `${seleccion.length} elegidos.`}
          </T>
        </View>
      }
      ItemSeparatorComponent={() => <Separador />}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <T variant="bodyLarge">No encontramos “{consulta}” en {mun?.nombre ?? 'este municipio'}.</T>
          <T variant="body" tone="muted">
            Prueba con otra forma de escribirlo o sin tildes. Si tu barrio no aparece, elige el más cercano.
          </T>
        </View>
      }
      renderItem={({ item }) => {
        const activo = elegidos.has(item.id);
        return (
          <Presionable
            onPress={() => alternar(item)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: activo }}
            accessibilityLabel={item.tipo === 'vereda' ? `${item.nombre}, vereda` : item.nombre}
            style={estilos.fila}
          >
            <MaterialIcons
              name={activo ? 'check-box' : 'check-box-outline-blank'}
              size={size.icon}
              color={activo ? colors.text : colors.textMuted}
            />
            <T variant="bodyLarge" weight={activo ? '600' : '400'} style={estilos.nombre}>
              {item.nombre}
            </T>
            {item.tipo === 'vereda' ? <T variant="body" tone="muted">Vereda</T> : null}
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
