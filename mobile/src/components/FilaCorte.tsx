import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Corte } from '@/data/types';
import { listaCompleta } from '@/lib/texto';
import { diaCorto, rango } from '@/lib/tiempo';
import { size, space } from '@/theme/tokens';
import { FranjaDia } from './FranjaDia';
import { Presionable } from './Presionable';
import { T } from './T';

type Props = { corte: Corte; mios: string[]; conFecha?: boolean; conMunicipio?: boolean };

/**
 * Timetable row: the time window (title size, tabular), the 4 dp ruler right under it so it
 * reads as part of the time and never as the row's border, then the sectors. No card, no icon.
 */
export function FilaCorte({ corte, mios, conFecha = false, conMunicipio = false }: Props) {
  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const cancelado = corte.estado === 'cancelado';
  const estado = cancelado ? 'Cancelado' : corte.estado === 'modificado' ? 'Horario modificado' : null;

  const cuando = [conFecha ? diaCorto(inicio) : null, conMunicipio ? corte.municipio : null].filter(Boolean).join(' en ');

  const a11y = [
    cuando || null,
    cancelado ? `Cancelado: era de ${rango(inicio, fin)}` : `Sin luz de ${rango(inicio, fin)}`,
    estado && !cancelado ? estado : null,
    mios.length ? 'Incluye tu barrio' : null,
    listaCompleta(corte.sectores),
  ].filter(Boolean).join('. ');

  return (
    <Presionable
      onPress={() => router.push(`/corte/${corte.id}`)}
      accessibilityLabel={a11y}
      accessibilityHint="Abre el detalle del corte"
      style={estilos.fila}
    >
      {cuando ? (
        <T variant="body" weight="600" tone="muted">
          {cuando}
        </T>
      ) : null}
      <View style={estilos.cabecera}>
        <T
          variant="title"
          numeral
          style={[estilos.hora, cancelado ? estilos.tachado : undefined]}
          tone={cancelado ? 'muted' : 'default'}
        >
          {rango(inicio, fin)}
        </T>
        {estado ? (
          <T variant="caption" weight="700" tone="danger">
            {estado}
          </T>
        ) : null}
      </View>
      <FranjaDia inicio={inicio} fin={fin} variante="minima" cancelado={cancelado} />
      <T variant="body" tone="muted" numberOfLines={2}>
        {mios.length ? <T variant="body" weight="700">{listaCompleta(mios)}</T> : null}
        {mios.length && corte.sectores.length > mios.length ? ', ' : null}
        {listaCompleta(corte.sectores.filter((s) => !mios.includes(s)))}
      </T>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { paddingHorizontal: space.lg, paddingVertical: space.lg, gap: space.sm, minHeight: size.row },
  cabecera: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  hora: { flexShrink: 1 },
  tachado: { textDecorationLine: 'line-through' },
});
