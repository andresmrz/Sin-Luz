import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AvisoFlotante } from '@/components/AvisoFlotante';
import { BotonFlotante, BotonTexto } from '@/components/Botones';
import { Presionable } from '@/components/Presionable';
import { Separador } from '@/components/Separador';
import { T } from '@/components/T';
import { Corte, Eleccion } from '@/data/types';
import { diaBreve, hora } from '@/lib/tiempo';
import { useCortes, vigentes } from '@/state/cortes';
import { conSectores, sectoresDe, usePreferencias } from '@/state/preferencias';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** The places this phone follows, grouped by town, each with its next cut. */
export default function MisBarrios() {
  const { colors } = useTheme();
  const { prefs, actualizar } = usePreferencias();
  const { publicacion } = useCortes();
  const [aviso, setAviso] = useState<{ mensaje: string; deshacer?: () => void } | null>(null);

  // First upcoming (or ongoing) cut per followed place id.
  const proximos = useMemo(() => {
    const mapa = new Map<string, Corte>();
    for (const c of publicacion ? vigentes(publicacion.cortes) : []) {
      if (c.estado === 'cancelado') continue;
      for (const id of c.sectorIds) if (id && !mapa.has(id)) mapa.set(id, c);
    }
    return mapa;
  }, [publicacion]);

  const total = prefs.sectores.length;
  const municipios = prefs.municipios.length;
  const resumen = `Recibes avisos de ${total === 1 ? '1 barrio' : `${total} barrios`}${municipios > 1 ? ` en ${municipios} municipios` : ` en ${prefs.municipios[0]?.nombre ?? ''}`}.`;

  // Removing the last place of a town also stops following the town; Undo brings both back.
  const quitar = (m: Eleccion, b: Eleccion) => {
    if (total === 1) {
      setAviso({ mensaje: 'Necesitas al menos un barrio para recibir avisos.' });
      return;
    }
    const antes = { municipios: prefs.municipios, sectores: prefs.sectores };
    const quedan = sectoresDe(prefs, m.id).filter((x) => x.id !== b.id);
    actualizar(conSectores(prefs, m, quedan));
    setAviso({
      mensaje: quedan.length === 0 ? `Quitaste ${b.nombre}. Ya no sigues ${m.nombre}.` : `Quitaste ${b.nombre}.`,
      deshacer: () => actualizar(antes),
    });
  };

  const inferiorFlotante = space.lg;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: inferiorFlotante + size.row + space.xl }}>
        <T variant="body" tone="muted" style={estilos.resumen}>{resumen}</T>

        <Separador sangria={false} />
        <Presionable onPress={() => router.push('/avisos')} style={estilos.filaAvisos}>
          <MaterialIcons name="notifications-none" size={size.icon} color={colors.textMuted} />
          <View style={{ flex: 1 }}>
            <T variant="bodyLarge">Cómo te avisamos</T>
            <T variant="body" tone="muted">{textoAvisos(prefs)}</T>
          </View>
          <MaterialIcons name="chevron-right" size={size.icon} color={colors.textMuted} />
        </Presionable>
        <Separador sangria={false} />

        {prefs.municipios.map((m) => (
          <View key={m.id} style={estilos.grupo}>
            <View style={estilos.cabeceraGrupo}>
              <T variant="bodyLarge" weight="600" accessibilityRole="header" style={{ flex: 1 }}>{m.nombre}</T>
              <BotonTexto
                etiqueta="Editar"
                accesible={`Editar barrios de ${m.nombre}`}
                onPress={() => router.push({ pathname: '/barrios', params: { municipio: m.id } })}
              />
            </View>
            {sectoresDe(prefs, m.id).map((b) => {
              const corte = proximos.get(b.id);
              return (
                <View key={b.id}>
                  <View style={estilos.fila}>
                    <View style={{ flex: 1 }}>
                      <T variant="bodyLarge">{b.nombre}</T>
                      <T variant="body" tone="muted">{textoProximo(corte)}</T>
                    </View>
                    <Pressable
                      onPress={() => quitar(m, b)}
                      accessibilityRole="button"
                      accessibilityLabel={`Dejar de seguir ${b.nombre}`}
                      hitSlop={space.sm}
                      android_ripple={{ color: colors.ripple, borderless: true }}
                      style={estilos.iconoBoton}
                    >
                      <MaterialIcons name="close" size={size.icon} color={colors.textMuted} />
                    </Pressable>
                  </View>
                  <Separador />
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <BotonFlotante
        etiqueta="Agregar municipio"
        icono="add-location-alt"
        inferior={inferiorFlotante}
        onPress={() => router.push({ pathname: '/municipio', params: { para: 'agregar' } })}
      />

      {aviso ? (
        <AvisoFlotante
          mensaje={aviso.mensaje}
          inferior={inferiorFlotante + size.row + space.md}
          accion={aviso.deshacer ? { etiqueta: 'Deshacer', onPress: aviso.deshacer } : undefined}
          onCerrar={() => setAviso(null)}
        />
      ) : null}
    </View>
  );
}

function textoProximo(corte: Corte | undefined): string {
  if (!corte) return 'Sin cortes programados';
  const inicio = new Date(corte.inicio);
  const fin = new Date(corte.fin);
  const ahora = new Date();
  if (inicio <= ahora && ahora < fin) return `Sin luz ahora, vuelve a las ${hora(fin)}`;
  return `Próximo corte: ${diaBreve(inicio)}, ${hora(inicio)}`;
}

function textoAvisos(p: { avisosNuevos: boolean; avisosCambios: boolean; recordatorioDia: boolean; recordatorioHora: boolean }): string {
  const partes = [
    p.avisosNuevos ? 'cortes nuevos' : null,
    p.avisosCambios ? 'cambios' : null,
    p.recordatorioDia && p.recordatorioHora ? 'un día y una hora antes' : null,
    p.recordatorioDia && !p.recordatorioHora ? 'un día antes' : null,
    p.recordatorioHora && !p.recordatorioDia ? 'una hora antes' : null,
  ].filter(Boolean) as string[];
  if (partes.length === 0) return 'Todos los avisos están apagados';
  const texto = partes.join(', ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const estilos = StyleSheet.create({
  resumen: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md },
  filaAvisos: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: size.row, paddingHorizontal: space.lg, paddingVertical: space.sm },
  grupo: { marginTop: space.md },
  cabeceraGrupo: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, paddingRight: space.lg },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: size.row + space.sm, paddingLeft: space.lg, paddingRight: space.xs, paddingVertical: space.sm },
  iconoBoton: { minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
