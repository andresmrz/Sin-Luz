import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ListaMunicipios } from '@/components/ListaMunicipios';
import { setMunicipioLista, useMunicipioLista } from '@/state/filtro';
import { usePreferencias } from '@/state/preferencias';
import { space } from '@/theme/tokens';

/**
 * Single-choice municipality picker.
 * para=cortes: changes only the list being browsed.
 * para=ajustes: continues to the neighborhood picker; nothing is saved until "Guardar barrios".
 */
export default function ElegirMunicipio() {
  const { para } = useLocalSearchParams<{ para?: string }>();
  const { prefs } = usePreferencias();
  const lista = useMunicipioLista();
  const actual = (para === 'cortes' ? (lista ?? prefs.municipio) : prefs.municipio)?.id ?? null;

  return (
    <View style={{ flex: 1, paddingTop: space.sm }}>
      <ListaMunicipios
        actual={actual}
        onElegir={(m) => {
          if (para === 'ajustes') {
            if (m.id === prefs.municipio?.id) router.back();
            else router.replace({ pathname: '/barrios', params: { municipio: m.id } });
            return;
          }
          setMunicipioLista({ id: m.id, nombre: m.nombre });
          router.back();
        }}
      />
    </View>
  );
}
