import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';

const tiles = [
  { key: 'pose', label: 'Poses', color: colors.section.pose },
  { key: 'reel', label: 'Reels', color: colors.section.reel },
  { key: 'style', label: 'Style', color: colors.section.style },
  { key: 'beauty', label: 'Beauty', color: colors.section.beauty },
] as const;

type Props = { onStart?: () => void };

export function WelcomeScreen({ onStart }: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.key} style={[styles.tile, { backgroundColor: t.color }]}>
            <Text style={styles.tileLabel}>{t.label}</Text>
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.logo}>
        VIBE<Text style={{ color: colors.primary }}>✦</Text>
      </Text>
      <Text style={styles.tagline}>
        From an idea to ready content. Poses, Reels and outfits in one place.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [
          styles.cta,
          { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
        ]}
      >
        <Text style={styles.ctaText}>Get started</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.xxl,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, width: 260 },
  tile: {
    width: 126,
    height: 96,
    borderRadius: radius.cardLarge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: { color: colors.text, fontWeight: '600', fontSize: 15 },
  logo: { fontSize: 56, fontWeight: '700', color: colors.text },
  tagline: { fontSize: 18, lineHeight: 26, color: colors.textMuted, textAlign: 'center' },
  cta: {
    alignSelf: 'stretch',
    minHeight: Math.max(56, minTouchTarget),
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { color: colors.onPrimary, fontWeight: '600', fontSize: 17 },
});
