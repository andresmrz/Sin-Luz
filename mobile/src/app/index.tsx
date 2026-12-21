import { MaterialIcons } from '@expo/vector-icons';
import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal, BotonTexto } from '@/components/Botones';
import { Esqueleto } from '@/components/Esqueleto';
import { FilaCorte } from '@/components/FilaCorte';
import { FranjaDia } from '@/components/FranjaDia';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { Corte } from '@/data/types';
import { EstadoPermiso, estadoPermiso, pedirPermiso } from '@/lib/avisos';
import { listaCompleta, listaCorta } from '@/lib/texto';
import { diaTitulo, duracion, fechaTitulo, frase, hace, hora, horaPartes } from '@/lib/tiempo';
import { afectaA, useCortes, vigentes } from '@/state/cortes';
import { setMunicipioLista } from '@/state/filtro';
import { nombres, sectoresDe, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export default function MiBarrio() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs } = usePreferencias();
  const { estado, publicacion, desactualizado, refrescando, refrescar } = useCortes();
  const [permiso, setPermiso] = useState<EstadoPermiso>('concedido');

  useFocusEffect(
    useCallback(() => {
      estadoPermiso().then(setPermiso);
    }, []),
  );

  const varios = prefs.municipios.length > 1;
  const { proximo, otros, totales } = useMemo(() => {
    const lista = publicacion ? vigentes(publicacion.cortes) : [];
    const mios = lista
      .map((corte) => ({ corte, mios: afectaA(corte, prefs.sectores) }))
      .filter((x) => x.mios.length > 0);
    const primero = mios.find((x) => x.corte.estado !== 'cancelado') ?? null;
    const totales = new Map<string, number>();
    for (const c of lista) if (c.estado !== 'cancelado') totales.set(c.municipioId, (totales.get(c.municipioId) ?? 0) + 1);
    return { proximo: primero, otros: mios.filter((x) => x !== primero), totales };
  }, [publicacion, prefs.sectores]);

  // "Centro y Bolívar, Popayán" with one town; "Centro y Bolívar en Popayán. La Plaza en Timbío." with several.
  const resumen = varios
    ? prefs.municipios.map((m) => `${listaCorta(nombres(sectoresDe(prefs, m.id)))} en ${m.nombre}.`).join(' ')
    : `${listaCorta(nombres(prefs.sectores))}, ${prefs.municipios[0]?.nombre ?? ''}`;

  const verCortes = (m: { id: string; nombre: string }) => {
    setMunicipioLista(m);
    router.push('/cortes');
  };

  if (prefs.sectores.length === 0) return <Redirect href="/bienvenida" />;

  const activarAvisos = async () => {
    if (permiso === 'negado') {
      Linking.openSettings();
      return;
    }
    const ok = await pedirPermiso();
    setPermiso(ok ? 'concedido' : 'negado');
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/ajustes')}
              accessibilityRole="button"
              accessibilityLabel="Ajustes"
              hitSlop={space.md}
              style={estilos.iconoCabecera}
            >
              <MaterialIcons name="settings" size={size.icon} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) + space.xl }}
        refreshControl={
          <RefreshControl refreshing={refrescando && estado === 'listo'} onRefresh={refrescar} colors={[colors.text]} progressBackgroundColor={colors.surfaceAlt} />
        }
      >
        {permiso !== 'concedido' ? (
          <FilaAviso texto="Los avisos están desactivados. No te llegará nada cuando programen un corte." accion="Activar" onAccion={activarAvisos} />
        ) : null}
        {desactualizado && publicacion ? (
          <FilaAviso texto={`No se pudo actualizar. Estos datos son de ${hace(new Date(publicacion.revisado))}.`} accion="Reintentar" onAccion={refrescar} />
        ) : null}

        <View style={estilos.contenido}>
          <T variant="body" tone="muted">
            {resumen}
          </T>

          {estado === 'cargando' && !publicacion ? (
            <ModuloCargando />
          ) : estado === 'error' && !publicacion ? (
            <ModuloError onReintentar={refrescar} cargando={refrescando} />
          ) : proximo ? (
            <ModuloProximo corte={proximo.corte} mios={proximo.mios} conMunicipio={varios} />
          ) : (
            <ModuloSinCortes />
          )}
        </View>

        {otros.length > 0 ? (
          <View style={estilos.seccion}>
            <T variant="bodyLarge" weight="600" style={estilos.tituloSeccion}>
              También en tus barrios
            </T>
            {otros.map(({ corte, mios }, i) => (
              <View key={corte.id}>
                {i > 0 ? <Separador sangria={false} /> : null}
                <FilaCorte corte={corte} mios={mios} conFecha conMunicipio={varios} />
              </View>
            ))}
          </View>
        ) : null}

        {publicacion ? (
          <>
            <View style={estilos.seccion}>
              <Separador sangria={false} />
              {prefs.municipios.map((m) => {
                const total = totales.get(m.id) ?? 0;
                return (
                  <View key={m.id}>
                    <FilaEnlace
                      titulo={`Todos los cortes de ${m.nombre}`}
                      detalle={total === 0 ? 'Ninguno programado' : total === 1 ? '1 programado' : `${total} programados`}
                      onPress={() => verCortes(m)}
                    />
                    <Separador />
                  </View>
                );
              })}
              <FilaEnlace
                titulo="Mirar otro municipio"
                detalle="Solo para ver, sin avisos"
                onPress={() => router.push({ pathname: '/municipio', params: { para: 'mirar' } })}
              />
              <Separador sangria={false} />
            </View>
            <T variant="caption" tone="muted" style={estilos.fuente}>
              Revisado {hace(new Date(publicacion.revisado))} en la publicación de mantenimientos programados de la electrificadora. SinLuz es una app independiente.
            </T>
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

function FilaEnlace({ titulo, detalle, onPress }: { titulo: string; detalle: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Presionable onPress={onPress} style={estilos.filaEnlace} accessibilityRole="link">
      <View style={{ flex: 1 }}>
        <T variant="bodyLarge">{titulo}</T>
        <T variant="body" tone="muted">{detalle}</T>
      </View>
      <MaterialIcons name="chevron-right" size={size.icon} color={colors.textMuted} />
    </Presionable>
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
        En {listaCompleta(mios)}
        {conMunicipio ? `, ${corte.municipio}` : ''}
        <T variant="bodyLarge" tone="muted">
          {otrosSectores > 0 ? ` y ${otrosSectores === 1 ? 'otro sector' : `${otrosSectores} sectores más`}` : ''}.
        </T>
      </T>
      <T variant="body" weight="600" style={estilos.verDetalle}>Ver todos los sectores</T>
    </Presionable>
  );
}

function ModuloSinCortes() {
  return (
    <View style={estilos.modulo}>
      <T variant="title" weight="600">Sin cortes programados en tus barrios</T>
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
  iconoCabecera: { minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
  contenido: { paddingHorizontal: space.lg, paddingTop: space.sm },
  modulo: { paddingTop: space.lg, paddingBottom: space.xl, gap: space.sm },
  bloqueHora: { gap: space.xs },
  filaDisplay: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  prefijo: { marginRight: space.xs },
  sufijo: { marginLeft: space.sm },
  franja: { marginTop: space.xxl, marginBottom: space.xs },
  verDetalle: { textDecorationLine: 'underline', marginTop: space.xs },
  seccion: { marginTop: space.lg },
  tituloSeccion: { paddingHorizontal: space.lg, marginBottom: space.xs },
  filaEnlace: { flexDirection: 'row', alignItems: 'center', minHeight: size.row + space.lg, paddingHorizontal: space.lg, gap: space.md },
  fuente: { paddingHorizontal: space.lg, marginTop: space.lg },
  filaAviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: size.hairline,
  },
});
