import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Corte } from '@/data/types';
import { listaCompleta, partesSectores } from '@/lib/texto';
import { diaCorto, diaSemanaCorto, rango } from '@/lib/tiempo';
import { size, space } from '@/theme/tokens';
import { FranjaDia } from './FranjaDia';
import { Presionable } from './Presionable';
import { T } from './T';

type Props = {
  corte: Corte;
  mios: string[];
  /** Leading date column (day number over weekday), for lists that mix days without day headers. */
  conFecha?: boolean;
  /** Names the town before the sectors, when the list mixes towns. */
  conMunicipio?: boolean;
};

/**
 * Timetable row: the time window (tabular), the 4 dp ruler right under it so it reads as part of
 * the time and never as the row's border, then the sectors, closed with "y N más". No card.
 */
export function FilaCorte({ corte, mios, conFecha = false, conMunicipio = false }: Props) {
  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const cancelado = corte.estado === 'cancelado';
  const estado = cancelado ? 'Cancelado' : corte.estado === 'modificado' ? 'Horario modificado' : null;
  const { items, mas } = partesSectores(mios, corte.sectores);

  const a11y = [
    conFecha ? diaCorto(inicio) : null,
    conMunicipio ? corte.municipio : null,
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
      style={[estilos.fila, conFecha ? estilos.conFecha : null]}
    >
      {conFecha ? (
        <View style={estilos.fecha}>
          <T variant="title" numeral weight="700">{inicio.getDate()}</T>
          <T variant="caption" tone="muted">{diaSemanaCorto(inicio)}</T>
        </View>
      ) : null}
      <View style={estilos.cuerpo}>
        <View style={estilos.cabecera}>
          <T
            variant={conFecha ? 'bodyLarge' : 'title'}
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
        <T variant="body" tone="muted">
          {conMunicipio ? `${corte.municipio}: ` : null}
          {items.map((it, i) => (
            <T key={it.nombre} variant="body" tone="muted">
              {i === 0 ? '' : mas === 0 && i === items.length - 1 ? ' y ' : ', '}
              <T variant="body" weight={it.mio ? '700' : undefined} tone={it.mio ? 'default' : 'muted'}>
                {it.nombre}
              </T>
            </T>
          ))}
          {mas > 0 ? ` y ${mas} más` : null}
        </T>
      </View>
    </Presionable>
  );
}

/** Left inset of the hairline under a row with the date column: it starts where the text does. */
export const SANGRIA_CON_FECHA = space.lg + size.dateColumn + space.lg;

const estilos = StyleSheet.create({
  fila: { paddingHorizontal: space.lg, paddingVertical: space.lg, minHeight: size.row },
  conFecha: { flexDirection: 'row', gap: space.lg, paddingVertical: space.md },
  fecha: { width: size.dateColumn, alignItems: 'center' },
  cuerpo: { flex: 1, minWidth: 0, gap: space.sm },
  cabecera: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  hora: { flexShrink: 1 },
  tachado: { textDecorationLine: 'line-through' },
});
