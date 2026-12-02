import { colors, typography } from '@vibe/shared';
import { Text as RNText, type TextProps } from 'react-native';
import { fonts } from './theme';

type Variant = 'display' | 'title' | 'section' | 'body' | 'label' | 'caption';

const variantStyle = {
  display: {
    fontFamily: fonts.heading,
    fontSize: typography.display.fontSize,
    lineHeight: typography.display.lineHeight,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
  },
  section: {
    fontFamily: fonts.headingSemi,
    fontSize: typography.section.fontSize,
    lineHeight: typography.section.lineHeight,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: typography.label.fontSize,
    lineHeight: typography.label.lineHeight,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
} as const;

type Props = TextProps & { variant?: Variant; muted?: boolean; color?: string };

/** Text with the design-system type scale. Headings are marked as headers for screen readers. */
export function Text({ variant = 'body', muted, color, style, ...rest }: Props) {
  const isHeading = variant === 'display' || variant === 'title' || variant === 'section';
  return (
    <RNText
      accessibilityRole={isHeading ? 'header' : undefined}
      maxFontSizeMultiplier={2}
      {...rest}
      style={[
        variantStyle[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        style,
      ]}
    />
  );
}
