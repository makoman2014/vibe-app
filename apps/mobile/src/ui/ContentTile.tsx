import type { ContentCard } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { contentHref, cardSubtitle } from '../lib/format';
import { Icon } from './Icon';
import { Text } from './Text';
import { typeColors } from './theme';

type Props = { card: ContentCard; width?: number | `${number}%` };

/** Idea card: cover (or a colored placeholder), title and a short meta line. */
export function ContentTile({ card, width }: Props) {
  const palette = typeColors[card.type];
  const subtitle = cardSubtitle(card);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${card.title}. ${subtitle}${card.isSaved ? '. Saved' : ''}`}
      onPress={() => router.push(contentHref(card))}
      style={({ pressed }) => [
        styles.tile,
        width !== undefined ? { width } : null,
        pressed ? { opacity: 0.85 } : null,
      ]}
    >
      <View style={[styles.cover, { backgroundColor: palette.tint }]}>
        {card.cover?.url ? (
          <Image
            source={card.cover.url}
            placeholder={card.cover.blurhash ? { blurhash: card.cover.blurhash } : undefined}
            accessibilityLabel={card.cover.alt ?? undefined}
            contentFit="cover"
            transition={150}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Icon
            name={card.type === 'beauty' ? 'pose' : card.type}
            size={44}
            color={palette.ink}
            strokeWidth={1.5}
          />
        )}
        {card.isSaved ? (
          <View style={styles.savedBadge}>
            <Icon name="bookmarkFilled" size={14} color={colors.saved} />
          </View>
        ) : null}
      </View>
      <Text variant="label" numberOfLines={2} style={styles.title}>
        {card.title}
      </Text>
      <Text variant="caption" muted numberOfLines={1}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { gap: spacing.xs + 2 },
  cover: {
    aspectRatio: 3 / 4,
    borderRadius: radius.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15 },
  savedBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
