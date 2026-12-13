import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Corte } from '@/data/types';
import { listaCompleta } from '@/lib/texto';
import { diaCorto, rango } from '@/lib/tiempo';
import { size, space } from '@/theme/tokens';
import { FranjaDia } from './FranjaDia';
import { Presionable } from './Presionable';
import { T } from './T';

type Props = { corte: Corte; mios: string[]; conFecha?: boolean };

/** Timetable row: time first (tabular), sectors second, the 4 dp ruler last. No card, no icon. */
export function FilaCorte({ corte, mios, conFecha = false }: Props) {
  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const cancelado = corte.estado === 'cancelado';
  const estado = cancelado ? 'Cancelado' : corte.estado === 'modificado' ? 'Horario modificado' : null;

  const a11y = [
    conFecha ? diaCorto(inicio) : null,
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
      {conFecha ? (
        <T variant="body" weight="600" tone="muted">
          {diaCorto(inicio)}
        </T>
      ) : null}
      <View style={estilos.cabecera}>
        <T
          variant="bodyLarge"
          numeral
          style={cancelado ? estilos.tachado : undefined}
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
      <T variant="body" tone="muted" numberOfLines={2}>
        {mios.length ? <T variant="body" weight="700">{listaCompleta(mios)}</T> : null}
        {mios.length && corte.sectores.length > mios.length ? ', ' : null}
        {listaCompleta(corte.sectores.filter((s) => !mios.includes(s)))}
      </T>
      <View style={estilos.franja}>
        <FranjaDia inicio={inicio} fin={fin} variante="minima" cancelado={cancelado} />
      </View>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs, minHeight: size.row },
  cabecera: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  tachado: { textDecorationLine: 'line-through' },
  franja: { marginTop: space.sm },
});
