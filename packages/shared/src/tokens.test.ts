import { colors, contrastRatio } from './tokens';

const AA = 4.5;

describe('design tokens contrast (WCAG AA)', () => {
  it.each([
    ['text on bg', colors.text, colors.bg],
    ['muted on bg', colors.textMuted, colors.bg],
    ['white on primary', colors.onPrimary, colors.primary],
    ['white on primaryPressed', colors.onPrimary, colors.primaryPressed],
    ['white on saved', colors.onPrimary, colors.saved],
    ['primary on bg (links)', colors.primary, colors.bg],
    ['error on surface', colors.error, colors.surface],
  ])('%s ≥ 4.5:1', (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(Object.entries({ ...colors.section, ...colors.tint }))(
    'charcoal text on %s ≥ 4.5:1',
    (_name, bg) => {
      expect(contrastRatio(colors.text, bg)).toBeGreaterThanOrEqual(AA);
    },
  );

  it.each(Object.entries(colors.tint))('muted text on %s tint ≥ 4.5:1', (_name, bg) => {
    expect(contrastRatio(colors.textMuted, bg)).toBeGreaterThanOrEqual(AA);
  });

  it('computes known reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
});
