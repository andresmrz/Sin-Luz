import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotonPrincipal, BotonTexto } from '@/components/Botones';
import { Esqueleto } from '@/components/Esqueleto';
import { FranjaDia } from '@/components/FranjaDia';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { diaRelativo, duracion, frase, hace, hora, horaPartes } from '@/lib/tiempo';
import { afectaA, useCortes } from '@/state/cortes';
import { usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';

export default function DetalleCorte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { estado, publicacion } = useCortes();
  const { prefs } = usePreferencias();
  const corte = publicacion?.cortes.find((c) => c.id === id);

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
          <BotonPrincipal etiqueta="Ir a Mi barrio" onPress={() => router.dismissTo('/')} />
        </View>
      </View>
    );
  }

  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const mios = afectaA(corte, prefs.municipio, prefs.sectores);
  const cancelado = corte.estado === 'cancelado';
  const grande = horaPartes(inicio);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space.lg) + space.xl }}>
      <View style={estilos.contenido}>
        {cancelado ? (
          <T variant="bodyLarge" weight="700" tone="danger">Cancelado. Habrá luz normalmente.</T>
        ) : corte.estado === 'modificado' ? (
          <T variant="bodyLarge" weight="700" tone="danger">El horario de este corte cambió.</T>
        ) : null}
        <T variant="body" tone="muted">{corte.municipio}</T>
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
        <T variant="bodyLarge" weight="600" style={estilos.tituloSeccion}>
          {corte.sectores.length === 1 ? 'Sector afectado' : `${corte.sectores.length} sectores afectados`}
        </T>
        {corte.sectores.map((s, i) => {
          const mio = mios.includes(s);
          return (
            <View key={s}>
              {i > 0 ? <Separador /> : null}
              <View style={estilos.filaSector} accessible accessibilityLabel={mio ? `${s}, tu barrio` : s}>
                <T variant="bodyLarge" weight={mio ? '700' : '400'} style={{ flex: 1 }}>{s}</T>
                {mio ? <T variant="body" tone="muted">Tu barrio</T> : null}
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
        <BotonTexto etiqueta="Ver la publicación original" onPress={() => WebBrowser.openBrowserAsync(corte.fuenteUrl)} />
        {publicacion ? (
          <T variant="caption" tone="muted">
            Revisado {hace(new Date(publicacion.revisado))}. Los horarios los define la electrificadora y pueden cambiar.
          </T>
        ) : null}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs },
  filaDisplay: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  sufijo: { marginLeft: space.sm },
  tachado: { textDecorationLine: 'line-through' },
  franja: { marginTop: space.xxl },
  seccion: { marginTop: space.xl },
  tituloSeccion: { paddingHorizontal: space.lg, marginBottom: space.xs },
  filaSector: { flexDirection: 'row', alignItems: 'center', minHeight: size.row, paddingHorizontal: space.lg, gap: space.md },
});
