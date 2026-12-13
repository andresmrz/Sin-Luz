// Design tokens. Source of truth: MOBILE-DESIGN.md (front matter). Screens never use raw hex.
import { TextStyle } from 'react-native';

export type Palette = {
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  hairline: string;
  accent: string;
  onAccent: string;
  danger: string;
  outage: string;
  outageBorder: string;
  ripple: string;
  scrim: string;
};

export const light: Palette = {
  surface: '#F5F6F3', // overcast daylight
  surfaceAlt: '#E6E8E3',
  text: '#16181B', // ink
  textMuted: '#585E66',
  hairline: '#D5D8D2',
  accent: '#F2B705', // incandescent bulb; fill only, never text
  onAccent: '#16181B',
  danger: '#B4321F',
  outage: '#16181B', // the outage block is ink
  outageBorder: '#16181B',
  ripple: 'rgba(22,24,27,0.10)',
  scrim: 'rgba(22,24,27,0.40)',
};

export const dark: Palette = {
  surface: '#121416',
  surfaceAlt: '#1C1F22',
  text: '#EDEEEB',
  textMuted: '#A3A9B0',
  hairline: '#2C3135',
  accent: '#E0A800', // lamplight in a dark room
  onAccent: '#121416',
  danger: '#F0705C',
  outage: '#000000', // a void with a hairline outline
  outageBorder: '#5A6066',
  ripple: 'rgba(237,238,235,0.12)',
  scrim: 'rgba(0,0,0,0.55)',
};

export const fonts = {
  numeral: 'Archivo_600SemiBold',
  numeralBold: 'Archivo_700Bold',
} as const;

// Five sizes, app-wide: 12, 14, 16, 20, 40.
export const type = {
  caption: { fontSize: 12, lineHeight: 16 },
  body: { fontSize: 14, lineHeight: 20 },
  bodyLarge: { fontSize: 16, lineHeight: 24 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  display: { fontSize: 40, lineHeight: 44 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { control: 12, ruler: 0 } as const;

export const size = {
  touch: 48, // Android minimum target
  row: 56,
  icon: 24,
  rulerFull: 40,
  rulerMini: 4,
  hairline: 1,
} as const;

export const motion = { fast: 120, base: 200, slow: 250 } as const;
