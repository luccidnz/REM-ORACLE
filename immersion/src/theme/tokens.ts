export const colours = {
  void: '#050610',
  surface: '#101221',
  surfaceRaised: '#181A30',
  glass: 'rgba(17, 16, 37, 0.78)',
  glassStrong: 'rgba(22, 20, 48, 0.92)',
  border: 'rgba(196, 170, 255, 0.16)',
  borderStrong: 'rgba(196, 170, 255, 0.32)',
  text: '#F7F3FF',
  textSoft: '#DDD8EA',
  textMuted: '#B7B4CC',
  textFaint: '#9491AC',
  violet: '#9D5CFF',
  violetBright: '#C083FF',
  cyan: '#56E8FF',
  mint: '#45E5BE',
  pink: '#FF69C8',
  lunar: '#E9CA91',
  amber: '#FFC86B',
  danger: '#FF6B7D',
  success: '#59E0A5',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const gradients = {
  oracle: ['#462989', '#643C9D', '#364889'] as const,
  aurora: ['#1C0C49', '#1D4D65', '#091126'] as const,
  shadow: ['rgba(3,3,10,0)', 'rgba(3,3,10,0.94)'] as const,
  pro: ['#372442', '#352538', '#172637'] as const,
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  huge: 72,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 42, lineHeight: 48, fontWeight: '800' as const, letterSpacing: -1.4 },
  h1: { fontSize: 32, lineHeight: 38, fontFamily: 'serif', fontWeight: '500' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.4 },
  h3: { fontSize: 18, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '700' as const, letterSpacing: 1.5 },
} as const;

export const shadows = {
  glow: {
    shadowColor: colours.violet,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
} as const;
