import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import type { ContentType } from '@vibe/shared';
import { colors } from '@vibe/shared';

/** Fonts loaded at startup (design tokens: Bricolage Grotesque for headings, Inter for text). */
export const fontAssets = {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
};

export const fonts = {
  heading: 'BricolageGrotesque_700Bold',
  headingSemi: 'BricolageGrotesque_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

/** Section color and tint per content type (cards, placeholders, chips). */
export const typeColors: Record<ContentType, { solid: string; tint: string; ink: string }> = {
  pose: { solid: colors.section.pose, tint: colors.tint.lilac, ink: colors.primary },
  reel: { solid: colors.section.reel, tint: colors.tint.pink, ink: colors.saved },
  outfit: { solid: colors.section.style, tint: colors.tint.peach, ink: colors.text },
  beauty: { solid: colors.section.beauty, tint: colors.tint.mint, ink: colors.text },
};

export const typeLabel: Record<ContentType, string> = {
  pose: 'Pose',
  reel: 'Reel',
  outfit: 'Outfit',
  beauty: 'Beauty',
};
