import { MaterialIcons } from '@expo/vector-icons';
import { ReactElement, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { Eleccion, Lugar, TipoLugar } from '@/data/types';
import { compararNombres, contiene, inicial } from '@/lib/texto';
import { useLugares } from '@/state/lugares';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Buscador } from './Buscador';
import { Presionable } from './Presionable';
import { Segmentos } from './Segmentos';
import { Separador } from './Separador';
import { T } from './T';

type Props = {
  municipioId: string | null;
  seleccion: Eleccion[];
  onCambio: (s: Eleccion[]) => void;
  encabezado?: ReactElement;
  espacioInferior: number;
};

type Filtro = 'todos' | TipoLugar;
type Seccion = { clave: string; titulo: string; elegidos?: boolean; data: Lugar[] };

/**
 * Multi-select list of a municipality's barrios and veredas. Shared by onboarding and the edit modal.
 * Alphabetical with letter headers, a search that matches words in any order, a barrios/veredas filter,
 * and the places already chosen pinned on top so picking 3 or 4 among hundreds never needs a long scroll.
 */
export function SelectorBarrios({ municipioId, seleccion, onCambio, encabezado, espacioInferior }: Props) {
  const { colors } = useTheme();
  const { municipio } = useLugares();
  const [consulta, setConsulta] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const mun = municipio(municipioId);
  const elegidos = useMemo(() => new Set(seleccion.map((s) => s.id)), [seleccion]);

  const ordenados = useMemo(
    () => [...(mun?.sectores ?? [])].sort((a, b) => compararNombres(a.nombre, b.nombre)),
    [mun],
  );
  const cuenta = useMemo(() => {
    const barrios = ordenados.filter((s) => s.tipo === 'barrio').length;
    return { barrios, veredas: ordenados.length - barrios };
  }, [ordenados]);
  const conFiltro = cuenta.barrios > 0 && cuenta.veredas > 0;
  const tipo = conFiltro ? filtro : 'todos';

  const secciones = useMemo<Seccion[]>(() => {
    const visibles = ordenados.filter((s) => (tipo === 'todos' || s.tipo === tipo) && contiene(s.nombre, consulta));
    const out: Seccion[] = [];
    // Without a search, chosen places go on top and leave the alphabetical list, so they are never lost in it.
    let resto = visibles;
    if (!consulta && seleccion.length > 0) {
      const arriba = ordenados.filter((s) => elegidos.has(s.id));
      if (arriba.length > 0) out.push({ clave: 'elegidos', titulo: 'Elegidos', elegidos: true, data: arriba });
      resto = visibles.filter((s) => !elegidos.has(s.id));
    }
    for (const s of resto) {
      const letra = inicial(s.nombre);
      const ultima = out[out.length - 1];
      if (ultima && !ultima.elegidos && ultima.titulo === letra) ultima.data.push(s);
      else out.push({ clave: letra, titulo: letra, data: [s] });
    }
    return out;
  }, [ordenados, tipo, consulta, seleccion.length, elegidos]);

  const resultados = secciones.reduce((n, s) => n + (s.elegidos ? 0 : s.data.length), 0);

  const alternar = (s: Lugar) =>
    onCambio(elegidos.has(s.id) ? seleccion.filter((x) => x.id !== s.id) : [...seleccion, { id: s.id, nombre: s.nombre }]);

  const nombreFiltro = tipo === 'barrio' ? 'barrios' : tipo === 'vereda' ? 'veredas' : 'barrios ni veredas';

  return (
    <SectionList
      sections={secciones}
      keyExtractor={(s, i) => `${s.id}-${i}`}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      stickySectionHeadersEnabled
      initialNumToRender={24}
      contentContainerStyle={{ paddingBottom: espacioInferior }}
      ListHeaderComponent={
        <View style={estilos.cabecera}>
          {encabezado}
          <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar barrio o vereda" etiqueta="Buscar barrio o vereda" />
          {conFiltro ? (
            <Segmentos<Filtro>
              etiqueta="Mostrar"
              valor={filtro}
              onCambio={setFiltro}
              opciones={[
                { clave: 'todos', etiqueta: 'Todos' },
                { clave: 'barrio', etiqueta: 'Barrios', accesible: `Barrios, ${cuenta.barrios}` },
                { clave: 'vereda', etiqueta: 'Veredas', accesible: `Veredas, ${cuenta.veredas}` },
              ]}
            />
          ) : null}
          <T variant="body" tone="muted" style={estilos.conteo} accessibilityLiveRegion="polite">
            {consulta
              ? resultados === 1
                ? '1 resultado.'
                : `${resultados} resultados.`
              : seleccion.length === 0
                ? 'Elige uno o varios.'
                : seleccion.length === 1
                  ? '1 elegido.'
                  : `${seleccion.length} elegidos.`}
          </T>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={[estilos.encabezado, { backgroundColor: colors.surface, borderBottomColor: colors.hairline }]}>
          <T variant="body" weight="700" accessibilityRole="header">
            {section.titulo}
          </T>
        </View>
      )}
      ItemSeparatorComponent={() => <Separador />}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          {consulta ? (
            <>
              <T variant="bodyLarge">No encontramos “{consulta}” en {mun?.nombre ?? 'este municipio'}.</T>
              <T variant="body" tone="muted">
                {tipo === 'todos'
                  ? 'Prueba con otra forma de escribirlo o sin tildes. Si tu barrio no aparece, elige el más cercano.'
                  : `Estás viendo solo ${nombreFiltro}. Prueba con “Todos” o con otra forma de escribirlo.`}
              </T>
            </>
          ) : (
            <T variant="bodyLarge">No hay {nombreFiltro} para mostrar en {mun?.nombre ?? 'este municipio'}.</T>
          )}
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
            {item.tipo === 'vereda' && tipo !== 'vereda' ? <T variant="body" tone="muted">Vereda</T> : null}
          </Presionable>
        );
      }}
    />
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm },
  conteo: { marginTop: space.xs },
  encabezado: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs, borderBottomWidth: size.hairline },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: size.row, paddingHorizontal: space.lg },
  nombre: { flex: 1 },
  vacio: { padding: space.lg, gap: space.sm },
});
