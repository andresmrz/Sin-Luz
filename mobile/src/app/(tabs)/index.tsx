import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useMemo, useState } from 'react';
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { BotonPrincipal, BotonTexto } from '@/components/Botones';
import { Chips } from '@/components/Chips';
import { Esqueleto } from '@/components/Esqueleto';
import { FilaCorte, SANGRIA_CON_FECHA } from '@/components/FilaCorte';
import { FranjaDia } from '@/components/FranjaDia';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { Corte } from '@/data/types';
import { EstadoPermiso, estadoPermiso, pedirPermiso } from '@/lib/avisos';
import { AVISO_CORTO, EMPRESA, FUENTE_URL, FUENTE_VISIBLE } from '@/lib/legal';
import { listaCompleta } from '@/lib/texto';
import { diaTitulo, duracion, fechaTitulo, frase, hace, hora, horaPartes } from '@/lib/tiempo';
import { afectaA, useCortes, vigentes } from '@/state/cortes';
import { usePreferencias } from '@/state/preferencias';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const LOGO = require('../../../assets/logo-cabecera.png');

/** Inicio: the next cut in the places I follow, big, then the ones after it by date. */
export default function Inicio() {
  const { colors } = useTheme();
  const { prefs } = usePreferencias();
  const { estado, publicacion, desactualizado, refrescando, refrescar } = useCortes();
  const [permiso, setPermiso] = useState<EstadoPermiso>('concedido');
  const [filtroElegido, setFiltro] = useState('todos');

  useFocusEffect(
    useCallback(() => {
      estadoPermiso().then(setPermiso);
    }, []),
  );

  const varios = prefs.municipios.length > 1;
  // A town removed in Mis barrios drops the filter back to all of them.
  const filtro = prefs.municipios.some((m) => m.id === filtroElegido) ? filtroElegido : 'todos';
  const nombreFiltro = prefs.municipios.find((m) => m.id === filtro)?.nombre ?? null;
  const conMunicipio = varios && filtro === 'todos';

  const { proximo, despues } = useMemo(() => {
    const mios = (publicacion ? vigentes(publicacion.cortes) : [])
      .filter((c) => filtro === 'todos' || c.municipioId === filtro)
      .map((corte) => ({ corte, mios: afectaA(corte, prefs.sectores) }))
      .filter((x) => x.mios.length > 0);
    const primero = mios.find((x) => x.corte.estado !== 'cancelado') ?? null;
    return { proximo: primero, despues: mios.filter((x) => x !== primero) };
  }, [publicacion, prefs.sectores, filtro]);

  const activarAvisos = async () => {
    if (permiso === 'negado') {
      Linking.openSettings();
      return;
    }
    const ok = await pedirPermiso();
    setPermiso(ok ? 'concedido' : 'negado');
  };

  const listo = !!publicacion;

  return (
    <>
      <Tabs.Screen
        options={{
          headerTitle: () => (
            <View style={estilos.marca} accessible accessibilityRole="header" accessibilityLabel="SinLuz">
              <Image source={LOGO} style={estilos.logo} />
              <T variant="title" weight="600">SinLuz</T>
            </View>
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/avisos')}
              accessibilityRole="button"
              accessibilityLabel="Cómo te avisamos"
              hitSlop={space.md}
              style={estilos.iconoCabecera}
            >
              <MaterialIcons name="notifications-none" size={size.icon} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={estilos.scroll}
        refreshControl={
          <RefreshControl refreshing={refrescando && estado === 'listo'} onRefresh={refrescar} colors={[colors.text]} progressBackgroundColor={colors.surfaceAlt} />
        }
      >
        {varios ? (
          <Chips
            etiqueta="Filtrar por municipio"
            valor={filtro}
            onCambio={setFiltro}
            opciones={[{ clave: 'todos', etiqueta: 'Todos' }, ...prefs.municipios.map((m) => ({ clave: m.id, etiqueta: m.nombre }))]}
          />
        ) : null}

        {permiso !== 'concedido' ? (
          <FilaAviso texto="Los avisos están desactivados. No te llegará nada cuando programen un corte." accion="Activar" onAccion={activarAvisos} />
        ) : null}
        {desactualizado && publicacion ? (
          <FilaAviso texto={`No se pudo actualizar. Estos datos son de ${hace(new Date(publicacion.revisado))}.`} accion="Reintentar" onAccion={refrescar} />
        ) : null}

        <View style={estilos.contenido}>
          {estado === 'cargando' && !listo ? (
            <ModuloCargando />
          ) : estado === 'error' && !listo ? (
            <ModuloError onReintentar={refrescar} cargando={refrescando} />
          ) : proximo ? (
            <ModuloProximo corte={proximo.corte} mios={proximo.mios} conMunicipio={conMunicipio} />
          ) : (
            <ModuloSinCortes municipio={nombreFiltro} />
          )}
        </View>

        {listo && proximo ? (
          <View>
            <View style={[estilos.encabezado, { borderTopColor: colors.hairline }]}>
              <T variant="bodyLarge" weight="600" accessibilityRole="header" style={{ flex: 1 }}>
                Después
              </T>
              {despues.length > 0 ? (
                <T variant="body" tone="muted">{despues.length === 1 ? '1 corte' : `${despues.length} cortes`}</T>
              ) : null}
            </View>
            {despues.length === 0 ? (
              <T variant="body" tone="muted" style={estilos.nada}>
                No hay más cortes programados en tus barrios{nombreFiltro ? ` de ${nombreFiltro}` : ''}.
              </T>
            ) : (
              despues.map(({ corte, mios }, i) => (
                <View key={corte.id}>
                  {i > 0 ? <Separador sangria={SANGRIA_CON_FECHA} /> : null}
                  <FilaCorte corte={corte} mios={mios} conFecha conMunicipio={conMunicipio} />
                </View>
              ))
            )}
          </View>
        ) : null}

        {publicacion ? (
          <View style={estilos.fuente}>
            <T variant="caption" tone="muted">
              Revisado {hace(new Date(publicacion.revisado))} en la publicación oficial de mantenimientos programados de la {EMPRESA}: {FUENTE_VISIBLE}. {AVISO_CORTO}
            </T>
            <BotonTexto etiqueta="Ver la fuente oficial" icono="open-in-new" onPress={() => WebBrowser.openBrowserAsync(FUENTE_URL)} />
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}

function ModuloProximo({ corte, mios, conMunicipio }: { corte: Corte; mios: string[]; conMunicipio: boolean }) {
  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const ahora = new Date();
  const enCurso = inicio <= ahora && ahora < fin;
  const grande = horaPartes(enCurso ? fin : inicio);
  const otrosSectores = corte.sectores.length - mios.length;

  return (
    <Presionable
      onPress={() => router.push(`/corte/${corte.id}`)}
      accessibilityHint="Abre el detalle del corte"
      style={estilos.modulo}
    >
      <View style={estilos.bloqueHora}>
        {corte.estado === 'modificado' ? (
          <T variant="body" weight="700" tone="danger">Horario modificado</T>
        ) : null}
        <T variant="body" tone="muted">{fechaTitulo(inicio)}</T>
        <T variant="title" weight="600">
          {enCurso ? 'Ahora estás sin luz' : `${diaTitulo(inicio)} se va la luz`}
        </T>
        <View style={estilos.filaDisplay} accessible accessibilityLabel={enCurso ? `Vuelve a las ${hora(fin)}` : `A las ${hora(inicio)}`}>
          {enCurso ? <T variant="title" tone="muted" style={estilos.prefijo}>Vuelve a las </T> : null}
          <T variant="display" numeral>{grande.hora}</T>
          <T variant="title" numeral style={estilos.sufijo}>{grande.sufijo}</T>
        </View>
        <T variant="bodyLarge" tone="muted">
          {enCurso
            ? frase(`Se fue a las ${hora(inicio)}`)
            : `Hasta las ${hora(fin)}, son ${duracion(inicio, fin)} sin luz.`}
        </T>
      </View>

      <View style={estilos.franja}>
        <FranjaDia inicio={inicio} fin={fin} />
      </View>

      <T variant="bodyLarge">
        <T variant="bodyLarge" weight="700">{listaCompleta(mios)}</T>
        {conMunicipio ? `, ${corte.municipio}` : ''}
        <T variant="bodyLarge" tone="muted">
          {otrosSectores > 0 ? ` y ${otrosSectores === 1 ? 'otro sector' : `${otrosSectores} sectores más`}` : ''}.
        </T>
      </T>
    </Presionable>
  );
}

function ModuloSinCortes({ municipio }: { municipio: string | null }) {
  return (
    <View style={estilos.modulo}>
      <T variant="title" weight="600">
        Sin cortes programados en tus barrios{municipio ? ` de ${municipio}` : ''}
      </T>
      <View style={estilos.franja}>
        <FranjaDia />
      </View>
      <T variant="bodyLarge" tone="muted">
        La electrificadora publica su programación cada semana. Si programan un corte en tus barrios, aparece aquí y te lo recordamos un día y una hora antes.
      </T>
    </View>
  );
}

function ModuloCargando() {
  return (
    <View style={estilos.modulo} accessibilityLabel="Cargando cortes" accessible>
      <Esqueleto ancho="70%" alto={28} />
      <Esqueleto ancho="45%" alto={44} />
      <Esqueleto ancho="60%" alto={24} />
      <View style={estilos.franja}>
        <Esqueleto ancho="100%" alto={size.rulerFull} />
      </View>
    </View>
  );
}

function ModuloError({ onReintentar, cargando }: { onReintentar: () => void; cargando: boolean }) {
  return (
    <View style={[estilos.modulo, { gap: space.md }]}>
      <T variant="title" weight="600">No pudimos revisar los cortes</T>
      <T variant="bodyLarge" tone="muted">
        Revisa tu conexión a internet e inténtalo de nuevo. Cuando lo logremos, guardamos los datos para que los veas sin conexión.
      </T>
      <View style={{ marginTop: space.sm }}>
        <BotonPrincipal etiqueta="Reintentar" onPress={onReintentar} cargando={cargando} />
      </View>
    </View>
  );
}

function FilaAviso({ texto, accion, onAccion }: { texto: string; accion: string; onAccion: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[estilos.filaAviso, { borderBottomColor: colors.hairline }]}>
      <T variant="body" style={{ flex: 1 }}>{texto}</T>
      <BotonTexto etiqueta={accion} onPress={onAccion} />
    </View>
  );
}

const estilos = StyleSheet.create({
  scroll: { paddingBottom: space.xl },
  marca: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  logo: { width: size.logo, height: size.logo, borderRadius: radius.chip },
  iconoCabecera: { minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center', marginRight: space.xs },
  contenido: { paddingHorizontal: space.lg },
  modulo: { paddingTop: space.md, paddingBottom: space.xl, gap: space.sm },
  bloqueHora: { gap: space.xs },
  filaDisplay: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  prefijo: { marginRight: space.xs },
  sufijo: { marginLeft: space.sm },
  franja: { marginTop: space.xl, marginBottom: space.xs },
  encabezado: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs, borderTopWidth: size.hairline },
  nada: { paddingHorizontal: space.lg, paddingVertical: space.md },
  fuente: { paddingHorizontal: space.lg, marginTop: space.xl, alignItems: 'flex-start', gap: space.xs },
  filaAviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: size.hairline,
  },
});
