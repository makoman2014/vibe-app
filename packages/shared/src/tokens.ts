/**
 * VIBE design tokens v0.2 (colorful palette, approved 2026-12-02).
 * Source: docs/UI_UX_DESIGN.md §2. All text/background pairs used in the
 * design meet WCAG AA (≥ 4.5:1); see the contrast test in tokens.test.ts.
 */
export const colors = {
  bg: '#FFF8F0',
  surface: '#FFFFFF',
  surfaceAlt: '#FFE9D6',
  text: '#1F1B24',
  textMuted: '#5E5866',
  primary: '#6B3FD4',
  primaryPressed: '#4A2A9E',
  onPrimary: '#FFFFFF',
  saved: '#C2185B',
  border: '#E9E2DA',
  error: '#B3261E',
  section: {
    pose: '#B8A4FF',
    reel: '#FF6FA8',
    style: '#FF9F43',
    beauty: '#4FD1A5',
    travel: '#5AB8FF',
    highlight: '#FFD84D',
  },
  tint: {
    lilac: '#E3D7FF',
    pink: '#FFD6E6',
    peach: '#FFE1CC',
    mint: '#D4F5E9',
    sky: '#D9EEFF',
    butter: '#FFF1B8',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = { input: 14, card: 20, cardLarge: 24, pill: 999 } as const;

export const typography = {
  fontFamily: { heading: 'BricolageGrotesque', body: 'Inter' },
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  section: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
} as const;

export const motion = { durationMs: 200, pressScale: 0.98 } as const;

export const minTouchTarget = 44;

/** WCAG 2.x contrast ratio between two #RRGGBB colors. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string): number => {
    const h = hex.replace('#', '');
    const ch = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const [r, g, bl] = ch.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
      number,
      number,
      number,
    ];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
