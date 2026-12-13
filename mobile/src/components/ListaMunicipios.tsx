import { MaterialIcons } from '@expo/vector-icons';
import { ReactElement, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Municipio } from '@/data/types';
import { contiene } from '@/lib/texto';
import { useLugares } from '@/state/lugares';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { BotonPrincipal } from './Botones';
import { Buscador } from './Buscador';
import { Esqueleto } from './Esqueleto';
import { Presionable } from './Presionable';
import { Separador } from './Separador';
import { T } from './T';

type Props = { actual?: string | null; onElegir: (m: Municipio) => void; encabezado?: ReactElement };

/** Single-choice municipality list from the published catalog. `actual` is a municipality id. */
export function ListaMunicipios({ actual, onElegir, encabezado }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { estado, municipios, reintentar } = useLugares();
  const [consulta, setConsulta] = useState('');
  const visibles = useMemo(() => municipios.filter((m) => contiene(m.nombre, consulta)), [municipios, consulta]);
  const sinCatalogo = municipios.length === 0;

  return (
    <FlatList
      data={visibles}
      keyExtractor={(m) => m.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) }}
      ListHeaderComponent={
        <View style={estilos.cabecera}>
          {encabezado}
          {sinCatalogo ? null : (
            <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar municipio" etiqueta="Buscar municipio" />
          )}
        </View>
      }
      ItemSeparatorComponent={() => <Separador />}
      ListEmptyComponent={
        sinCatalogo && estado === 'cargando' ? (
          <View style={estilos.vacio} accessible accessibilityLabel="Cargando municipios">
            {[0, 1, 2, 3].map((i) => <Esqueleto key={i} ancho={`${60 - i * 8}%`} alto={22} />)}
          </View>
        ) : sinCatalogo ? (
          <View style={estilos.vacio}>
            <T variant="bodyLarge">No pudimos cargar los municipios.</T>
            <T variant="body" tone="muted">Revisa tu conexión a internet e inténtalo de nuevo.</T>
            <View style={{ marginTop: space.sm }}>
              <BotonPrincipal etiqueta="Reintentar" onPress={reintentar} cargando={estado === 'cargando'} />
            </View>
          </View>
        ) : (
          <View style={estilos.vacio}>
            <T variant="bodyLarge">Todavía no tenemos datos de “{consulta}”.</T>
            <T variant="body" tone="muted">Por ahora SinLuz cubre los municipios del Cauca que aparecen en esta lista.</T>
          </View>
        )
      }
      renderItem={({ item }) => {
        const elegido = item.id === actual;
        return (
          <Presionable
            onPress={() => onElegir(item)}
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
