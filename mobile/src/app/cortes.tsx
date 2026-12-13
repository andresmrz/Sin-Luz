import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal, BotonTexto } from '@/components/Botones';
import { Buscador } from '@/components/Buscador';
import { Esqueleto } from '@/components/Esqueleto';
import { FilaCorte } from '@/components/FilaCorte';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { Corte } from '@/data/types';
import { contiene } from '@/lib/texto';
import { diaCorto, hace } from '@/lib/tiempo';
import { afectaA, useCortes, vigentes } from '@/state/cortes';
import { useMunicipioLista } from '@/state/filtro';
import { usePreferencias } from '@/state/preferencias';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export default function Cortes() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs } = usePreferencias();
  const { estado, publicacion, refrescando, refrescar } = useCortes();
  const elegido = useMunicipioLista();
  const municipio = elegido ?? prefs.municipio;
  const [consulta, setConsulta] = useState('');

  const secciones = useMemo(() => {
    const lista = (publicacion ? vigentes(publicacion.cortes) : [])
      .filter((c) => c.municipioId === municipio?.id)
      .filter((c) => !consulta || c.sectores.some((s) => contiene(s, consulta)));
    const porDia = new Map<string, Corte[]>();
    for (const c of lista) {
      const clave = new Date(c.inicio).toDateString();
      porDia.set(clave, [...(porDia.get(clave) ?? []), c]);
    }
    return [...porDia.values()].map((data) => ({ titulo: diaCorto(new Date(data[0].inicio)), data }));
  }, [publicacion, municipio, consulta]);

  const encabezado = (
    <View style={estilos.cabecera}>
      <View style={estilos.filaMunicipio}>
        <T variant="title" weight="600" style={{ flex: 1 }}>{municipio?.nombre}</T>
        <BotonTexto etiqueta="Cambiar municipio" onPress={() => router.push({ pathname: '/municipio', params: { para: 'cortes' } })} />
      </View>
      <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar por barrio o vereda" etiqueta="Buscar cortes por barrio o vereda" />
    </View>
  );

  if (estado === 'cargando' && !publicacion) {
    return (
      <View>
        {encabezado}
        {[0, 1, 2].map((i) => (
          <View key={i} style={estilos.filaEsqueleto}>
            <Esqueleto ancho="55%" alto={22} />
            <Esqueleto ancho="85%" alto={18} />
            <Esqueleto ancho="100%" alto={4} />
          </View>
        ))}
      </View>
    );
  }

  if (estado === 'error' && !publicacion) {
    return (
      <View>
        {encabezado}
        <View style={estilos.mensaje}>
          <T variant="bodyLarge">No pudimos revisar los cortes. Revisa tu conexión a internet.</T>
          <BotonPrincipal etiqueta="Reintentar" onPress={refrescar} cargando={refrescando} />
        </View>
      </View>
    );
  }

  return (
    <SectionList
      sections={secciones}
      keyExtractor={(c) => c.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      stickySectionHeadersEnabled
      ListHeaderComponent={encabezado}
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) + space.xl }}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colors.text]} progressBackgroundColor={colors.surfaceAlt} />}
      renderSectionHeader={({ section }) => (
        <View style={[estilos.encabezadoDia, { backgroundColor: colors.surface, borderBottomColor: colors.hairline }]}>
          <T variant="body" weight="700" accessibilityRole="header">{section.titulo}</T>
        </View>
      )}
      ItemSeparatorComponent={() => <Separador />}
      renderItem={({ item }) => <FilaCorte corte={item} mios={afectaA(item, prefs.municipio, prefs.sectores)} />}
      ListEmptyComponent={
        <View style={estilos.mensaje}>
          {consulta ? (
            <>
              <T variant="bodyLarge">Ningún corte programado incluye “{consulta}”.</T>
              <T variant="body" tone="muted">Revisa cómo está escrito o busca sin tildes.</T>
            </>
          ) : (
            <>
              <T variant="bodyLarge">No hay cortes programados en {municipio?.nombre}.</T>
              <T variant="body" tone="muted">La electrificadora publica su programación cada semana.</T>
            </>
          )}
        </View>
      }
      ListFooterComponent={
        publicacion && secciones.length > 0 ? (
          <T variant="caption" tone="muted" style={estilos.pie}>
            Revisado {hace(new Date(publicacion.revisado))}.
          </T>
        ) : undefined
      }
    />
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.lg, gap: space.sm },
  filaMunicipio: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  encabezadoDia: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.sm, borderBottomWidth: 1 },
  filaEsqueleto: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm },
  mensaje: { padding: space.lg, gap: space.md },
  pie: { paddingHorizontal: space.lg, paddingTop: space.lg },
});
