import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { BotonPrincipal, BotonTonal } from '@/components/Botones';
import { Buscador } from '@/components/Buscador';
import { Esqueleto } from '@/components/Esqueleto';
import { FilaCorte } from '@/components/FilaCorte';
import { Nota } from '@/components/Nota';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { Corte } from '@/data/types';
import { contiene, listaCompleta } from '@/lib/texto';
import { diaCorto, hace } from '@/lib/tiempo';
import { afectaA, useCortes, vigentes } from '@/state/cortes';
import { useMunicipioLista } from '@/state/filtro';
import { nombres, sectoresDe, usePreferencias } from '@/state/preferencias';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Every cut in one town, by day. Any town can be browsed; only followed places send alerts. */
export default function Cortes() {
  const { colors } = useTheme();
  const { prefs } = usePreferencias();
  const { estado, publicacion, refrescando, refrescar } = useCortes();
  const elegido = useMunicipioLista();
  const municipio = elegido ?? prefs.municipios[0] ?? null;
  const mios = sectoresDe(prefs, municipio?.id);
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
    return [...porDia.values()].map((data) => {
      const activos = data.filter((c) => c.estado !== 'cancelado').length;
      return { titulo: diaCorto(new Date(data[0].inicio)), cuenta: activos === 1 ? '1 corte' : `${activos} cortes`, data };
    });
  }, [publicacion, municipio, consulta]);

  const editarBarrios = () => {
    if (municipio) router.push({ pathname: '/barrios', params: { municipio: municipio.id } });
  };

  const encabezado = (
    <View style={estilos.cabecera}>
      <Presionable
        onPress={() => router.push({ pathname: '/municipio', params: { para: 'cortes' } })}
        accessibilityLabel={`Municipio: ${municipio?.nombre ?? 'ninguno'}. Cambiar`}
        style={[estilos.campo, { borderColor: colors.outline }]}
      >
        <View style={[estilos.rotulo, { backgroundColor: colors.surface }]}>
          <T variant="caption" tone="muted">Municipio</T>
        </View>
        <T variant="bodyLarge" style={{ flex: 1 }} numberOfLines={1}>{municipio?.nombre}</T>
        <MaterialIcons name="arrow-drop-down" size={size.icon} color={colors.textMuted} />
      </Presionable>

      {mios.length > 0 ? (
        <Nota
          icono="notifications-active"
          texto={`Recibes avisos de ${listaCompleta(nombres(mios))}.`}
          accion={<BotonTonal etiqueta="Editar barrios" icono="edit" onPress={editarBarrios} />}
        />
      ) : (
        <Nota
          icono="visibility"
          texto={`Solo para mirar. No recibes avisos de ${municipio?.nombre ?? 'este municipio'}.`}
          accion={municipio ? <BotonTonal etiqueta="Seguir barrios" icono="add-alert" onPress={editarBarrios} /> : undefined}
        />
      )}

      <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar barrio o vereda" etiqueta="Buscar cortes por barrio o vereda" />
    </View>
  );

  if (estado === 'cargando' && !publicacion) {
    return (
      <View>
        {encabezado}
        {[0, 1, 2].map((i) => (
          <View key={i} style={estilos.filaEsqueleto}>
            <Esqueleto ancho="55%" alto={22} />
            <Esqueleto ancho="100%" alto={4} />
            <Esqueleto ancho="85%" alto={18} />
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
      contentContainerStyle={estilos.lista}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colors.text]} progressBackgroundColor={colors.surfaceAlt} />}
      renderSectionHeader={({ section }) => (
        <View style={[estilos.encabezadoDia, { backgroundColor: colors.surface, borderBottomColor: colors.text }]}>
          <T variant="bodyLarge" weight="700" accessibilityRole="header" style={{ flex: 1 }}>{section.titulo}</T>
          <T variant="body" tone="muted">{section.cuenta}</T>
        </View>
      )}
      ItemSeparatorComponent={() => <Separador sangria={false} />}
      renderItem={({ item }) => <FilaCorte corte={item} mios={afectaA(item, prefs.sectores)} />}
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
          <View>
            <Separador sangria={false} />
            <T variant="caption" tone="muted" style={estilos.pie}>
              Revisado {hace(new Date(publicacion.revisado))} en la publicación de mantenimientos programados.
            </T>
          </View>
        ) : undefined
      }
    />
  );
}

const estilos = StyleSheet.create({
  lista: { paddingBottom: space.xl },
  cabecera: { paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md },
  // Outlined field with its label sitting on the border, as Android's text fields do.
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.row,
    borderWidth: size.hairline,
    borderRadius: radius.control,
    paddingLeft: space.lg,
    paddingRight: space.md,
  },
  rotulo: { position: 'absolute', top: -space.sm - 1, left: space.md, paddingHorizontal: space.xs },
  // Days separate more than rows: more space above and an ink rule; rows only a hairline.
  encabezadoDia: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: space.sm, borderBottomWidth: 1 },
  filaEsqueleto: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm },
  mensaje: { padding: space.lg, gap: space.md },
  pie: { paddingHorizontal: space.lg, paddingTop: space.lg },
});
