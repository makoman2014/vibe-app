import { colors, spacing, radius } from '@vibe/shared';
import { Text as RNText, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from './ui/Button';
import { Text } from './ui/Text';
import { fonts } from './ui/theme';

const tiles = [
  { key: 'pose', label: 'Poses', color: colors.section.pose },
  { key: 'reel', label: 'Reels', color: colors.section.reel },
  { key: 'style', label: 'Style', color: colors.section.style },
  { key: 'beauty', label: 'Beauty', color: colors.section.beauty },
] as const;

type Props = { onStart?: () => void; onSignIn?: () => void };

export function WelcomeScreen({ onStart, onSignIn }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.key} style={[styles.tile, { backgroundColor: t.color }]}>
            <Text variant="label" style={styles.tileLabel}>
              {t.label}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="display" style={styles.logo}>
        VIBE<RNText style={{ color: colors.primary }}>✦</RNText>
      </Text>
      <Text muted style={styles.tagline}>
        From an idea to ready content. Poses, Reels and outfits in one place.
      </Text>
      <View style={styles.actions}>
        <Button title="Get started" onPress={onStart} />
        <Button title="I already have an account" variant="text" onPress={onSignIn} />
      </View>
    </SafeAreaView>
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
  tileLabel: { fontSize: 15 },
  logo: { fontSize: 56, lineHeight: 64, fontFamily: fonts.heading },
  tagline: { fontSize: 18, lineHeight: 26, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.sm },
});
