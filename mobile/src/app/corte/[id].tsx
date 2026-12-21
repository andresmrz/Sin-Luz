import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal, BotonTexto } from '@/components/Botones';
import { Buscador } from '@/components/Buscador';
import { Esqueleto } from '@/components/Esqueleto';
import { FranjaDia } from '@/components/FranjaDia';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { compararNombres, contiene } from '@/lib/texto';
import { diaRelativo, duracion, frase, hace, hora, horaPartes } from '@/lib/tiempo';
import { afectaA, useCortes } from '@/state/cortes';
import { conSectores, sectoresDe, usePreferencias } from '@/state/preferencias';
import { radius, size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export default function DetalleCorte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { estado, publicacion } = useCortes();
  const { prefs, actualizar } = usePreferencias();
  const corte = publicacion?.cortes.find((c) => c.id === id);
  const [consulta, setConsulta] = useState('');
  const mios = useMemo(() => (corte ? afectaA(corte, prefs.sectores) : []), [corte, prefs.sectores]);
  // The places followed when the screen opened go first. Frozen, so a place followed here stays
  // where it was tapped instead of jumping to the top out of sight.
  const [arriba, setArriba] = useState<string[] | null>(null);
  if (corte && arriba === null) setArriba(mios); // once, during render (no effect needed)
  const primeros = arriba ?? mios;

  // Each name once, with its catalog id when known. The user's places first, then alphabetical.
  const sectores = useMemo(() => {
    const vistos = new Map<string, string | null>();
    corte?.sectores.forEach((nombre, i) => {
      if (!vistos.has(nombre) || vistos.get(nombre) == null) vistos.set(nombre, corte.sectorIds[i] ?? null);
    });
    return [...vistos]
      .map(([nombre, lugarId]) => ({ nombre, lugarId }))
      .sort((a, b) => Number(primeros.includes(b.nombre)) - Number(primeros.includes(a.nombre)) || compararNombres(a.nombre, b.nombre));
  }, [corte, primeros]);
  const visibles = sectores.filter((s) => contiene(s.nombre, consulta));

  // Follow or stop following one place of this cut, from here, without going through Ajustes.
  const alternar = (lugarId: string, nombre: string) => {
    if (!corte) return;
    const municipio = { id: corte.municipioId, nombre: corte.municipio };
    const actuales = sectoresDe(prefs, municipio.id);
    const sigue = actuales.some((s) => s.id === lugarId);
    if (sigue && prefs.sectores.length === 1) return; // the last place stays: alerts need at least one
    actualizar(conSectores(prefs, municipio, sigue ? actuales.filter((s) => s.id !== lugarId) : [...actuales, { id: lugarId, nombre }]));
  };

  if (!corte) {
    if (estado === 'cargando') {
      return (
        <View style={estilos.contenido} accessible accessibilityLabel="Cargando corte">
          <Esqueleto ancho="60%" alto={28} />
          <Esqueleto ancho="45%" alto={44} />
          <View style={{ marginTop: space.xxl }}>
            <Esqueleto ancho="100%" alto={size.rulerFull} />
          </View>
        </View>
      );
    }
    return (
      <View style={[estilos.contenido, { gap: space.md }]}>
        <T variant="title" weight="600">Este corte ya no está publicado</T>
        <T variant="bodyLarge" tone="muted">
          Puede que lo hayan retirado de la publicación o que ya haya pasado.
        </T>
        <View style={{ marginTop: space.md }}>
          <BotonPrincipal etiqueta="Ir al inicio" onPress={() => router.dismissTo('/')} />
        </View>
      </View>
    );
  }

  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const cancelado = corte.estado === 'cancelado';
  const grande = horaPartes(inicio);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) + space.xl }}>
      <Stack.Screen options={{ title: corte.municipio }} />
      <View style={estilos.contenido}>
        {cancelado ? (
          <T variant="bodyLarge" weight="700" tone="danger">Cancelado. Habrá luz normalmente.</T>
        ) : corte.estado === 'modificado' ? (
          <T variant="bodyLarge" weight="700" tone="danger">El horario de este corte cambió.</T>
        ) : null}
        <T variant="title" weight="600">{diaRelativo(inicio)}</T>
        <View style={estilos.filaDisplay} accessible accessibilityLabel={`${cancelado ? 'Era a las' : 'Se va a las'} ${hora(inicio)}`}>
          <T variant="display" numeral tone={cancelado ? 'muted' : 'default'} style={cancelado ? estilos.tachado : undefined}>
            {grande.hora}
          </T>
          <T variant="title" numeral tone={cancelado ? 'muted' : 'default'} style={estilos.sufijo}>{grande.sufijo}</T>
        </View>
        <T variant="bodyLarge" tone="muted">
          {cancelado
            ? frase(`Iba a durar hasta las ${hora(fin)}`)
            : `Vuelve a las ${hora(fin)}, son ${duracion(inicio, fin)} sin luz.`}
        </T>

        <View style={estilos.franja}>
          <FranjaDia inicio={inicio} fin={fin} animar cancelado={cancelado} />
        </View>
      </View>

      <View style={estilos.seccion}>
        <View style={[estilos.tituloSeccion, estilos.filaTitulo]}>
          <T variant="bodyLarge" weight="600" accessibilityRole="header" style={{ flex: 1 }}>
            {sectores.length === 1 ? 'Sector afectado' : 'Sectores afectados'}
          </T>
          <T variant="body" tone="muted">{sectores.length}</T>
        </View>
        {!cancelado ? (
          <T variant="body" tone="muted" style={estilos.tituloSeccion}>
            {mios.length === 0
              ? 'No sigues ninguno. Sigue el de tu familia o tu trabajo para recibir avisos.'
              : mios.length === 1
                ? 'Sigues 1 sector de este corte.'
                : `Sigues ${mios.length} sectores de este corte.`}
          </T>
        ) : null}
        {sectores.length > MIN_BUSCADOR ? (
          <View style={estilos.buscador}>
            <Buscador valor={consulta} onCambio={setConsulta} placeholder="Buscar en este corte" etiqueta="Buscar un sector en este corte" />
          </View>
        ) : null}
        {consulta && visibles.length === 0 ? (
          <T variant="bodyLarge" style={estilos.sinResultados}>Este corte no incluye “{consulta}”.</T>
        ) : null}
        {visibles.map((s, i) => {
          const mio = mios.includes(s.nombre);
          const ultimo = mio && prefs.sectores.length === 1;
          return (
            <View key={s.nombre}>
              {i > 0 ? <Separador /> : null}
              <View style={estilos.filaSector}>
                <T variant="bodyLarge" weight={mio ? '700' : '400'} style={{ flex: 1 }}>{s.nombre}</T>
                {s.lugarId && !ultimo ? (
                  <BotonSeguir
                    nombre={s.nombre}
                    siguiendo={mio}
                    onPress={() => alternar(s.lugarId as string, s.nombre)}
                  />
                ) : mio ? (
                  <T variant="body" tone="muted">Tu barrio</T>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={[estilos.contenido, estilos.seccion, { gap: space.xs }]}>
        <T variant="bodyLarge" weight="600">Motivo</T>
        <T variant="bodyLarge">{corte.motivo}</T>
        {corte.circuito ? <T variant="body" tone="muted">{corte.circuito}</T> : null}
      </View>

      <View style={[estilos.contenido, estilos.seccion]}>
        <BotonTexto etiqueta="Ver la publicación original" icono="open-in-new" onPress={() => WebBrowser.openBrowserAsync(corte.fuenteUrl)} />
        {publicacion ? (
          <T variant="caption" tone="muted">
            Revisado {hace(new Date(publicacion.revisado))}. Los horarios los define la electrificadora y pueden cambiar.
          </T>
        ) : null}
      </View>
    </ScrollView>
  );
}

/**
 * Outlined "Seguir" with a bell; once followed, pale amber "Siguiendo" with a check. The state
 * shows in the fill, the icon and the word, never in color alone.
 */
function BotonSeguir({ nombre, siguiendo, onPress }: { nombre: string; siguiendo: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: siguiendo }}
      accessibilityLabel={`Seguir ${nombre}`}
      accessibilityHint={siguiendo ? 'Dejas de recibir avisos de este barrio' : 'Recibes avisos y recordatorios de este barrio'}
      style={estilos.seguir}
    >
      <View
        style={[
          estilos.pildora,
          siguiendo ? { backgroundColor: colors.tonal, borderColor: colors.tonal } : { borderColor: colors.outline },
        ]}
      >
        <MaterialIcons
          name={siguiendo ? 'check' : 'notifications-none'}
          size={size.iconSmall}
          color={siguiendo ? colors.onTonal : colors.text}
        />
        <T variant="body" weight="600" style={{ color: siguiendo ? colors.onTonal : colors.text }}>
          {siguiendo ? 'Siguiendo' : 'Seguir'}
        </T>
      </View>
    </Presionable>
  );
}

/** Above this many sectors the list gets its own search. */
const MIN_BUSCADOR = 8;

const estilos = StyleSheet.create({
  contenido: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs },
  filaDisplay: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  sufijo: { marginLeft: space.sm },
  tachado: { textDecorationLine: 'line-through' },
  franja: { marginTop: space.xxl },
  seccion: { marginTop: space.xl },
  buscador: { paddingHorizontal: space.lg, paddingVertical: space.sm },
  sinResultados: { paddingHorizontal: space.lg, paddingVertical: space.md },
  tituloSeccion: { paddingHorizontal: space.lg, marginBottom: space.xs },
  filaSector: { flexDirection: 'row', alignItems: 'center', minHeight: size.row, paddingHorizontal: space.lg, gap: space.md },
  filaTitulo: { flexDirection: 'row', alignItems: 'baseline' },
  seguir: { minHeight: size.touch, justifyContent: 'center', borderRadius: radius.full, overflow: 'hidden' },
  pildora: {
    minHeight: size.chip + space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: space.md - space.xs,
    paddingRight: space.md,
    borderRadius: radius.full,
    borderWidth: size.hairline,
  },
});
