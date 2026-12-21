import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ListaMunicipios } from '@/components/ListaMunicipios';
import { setMunicipioLista, useMunicipioLista } from '@/state/filtro';
import { usePreferencias } from '@/state/preferencias';
import { space } from '@/theme/tokens';

/**
 * Single-choice municipality picker.
 * para=cortes: changes only the list being browsed (read-only, no alerts).
 * para=mirar: same, opened from Mi barrio, so it continues to the list.
 * para=agregar: continues to the neighborhood picker of that town; nothing is saved until "Guardar barrios".
 */
export default function ElegirMunicipio() {
  const { para } = useLocalSearchParams<{ para?: 'cortes' | 'mirar' | 'agregar' }>();
  const { prefs } = usePreferencias();
  const lista = useMunicipioLista();
  const actual = para === 'cortes' ? (lista ?? prefs.municipios[0])?.id ?? null : null;

  return (
    <View style={{ flex: 1, paddingTop: space.sm }}>
      <ListaMunicipios
        actual={actual}
        onElegir={(m) => {
          if (para === 'agregar') {
            router.replace({ pathname: '/barrios', params: { municipio: m.id } });
            return;
          }
          setMunicipioLista({ id: m.id, nombre: m.nombre });
          if (para === 'mirar') router.replace('/cortes');
          else router.back();
        }}
      />
    </View>
  );
}
