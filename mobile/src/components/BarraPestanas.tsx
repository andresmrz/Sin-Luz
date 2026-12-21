import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Presionable } from './Presionable';
import { T } from './T';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Filled icon when active, outlined otherwise, as Android's navigation bar does. */
const ICONOS: Record<string, [Icono, Icono]> = {
  index: ['home', 'home-outline'],
  cortes: ['calendar-month', 'calendar-month-outline'],
  'mis-barrios': ['map-marker', 'map-marker-outline'],
};

/**
 * Android navigation bar: three destinations, the active one marked by a pale amber pill behind
 * its icon and a bolder label. Labels always visible.
 */
export function BarraPestanas({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[estilos.barra, { backgroundColor: colors.surfaceContainer, paddingBottom: insets.bottom, height: size.tabBar + insets.bottom }]}
    >
      {state.routes.map((route, index) => {
        const activo = index === state.index;
        const { options } = descriptors[route.key];
        const titulo = options.title ?? route.name;
        const [lleno, vacio] = ICONOS[route.name] ?? ['circle', 'circle-outline'];
        const presionar = () => {
          const evento = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!activo && !evento.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Presionable
            key={route.key}
            onPress={presionar}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={titulo}
            style={estilos.destino}
          >
            <View style={[estilos.indicador, { backgroundColor: activo ? colors.tonal : 'transparent' }]}>
              <MaterialCommunityIcons name={activo ? lleno : vacio} size={size.icon} color={activo ? colors.onTonal : colors.textMuted} />
            </View>
            <T variant="caption" weight={activo ? '700' : '600'} tone={activo ? 'default' : 'muted'} numberOfLines={1}>
              {titulo}
            </T>
          </Presionable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: 'row' },
  destino: { flex: 1, alignItems: 'center', paddingTop: space.md, gap: space.xs },
  indicador: {
    width: size.tabIndicatorW,
    height: size.tabIndicatorH,
    borderRadius: size.tabIndicatorH / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
