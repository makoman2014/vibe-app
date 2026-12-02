import type { ContentDetail } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { FlatList, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BrowsableType } from '../api/endpoints';
import { useDetail } from '../api/queries';
import { capitalize } from '../lib/format';
import { ContentTile } from '../ui/ContentTile';
import { Icon } from '../ui/Icon';
import { AddToCollectionButton, Reactions, SaveButton } from '../ui/IdeaActions';
import { IconButton } from '../ui/Screen';
import { ErrorState, SkeletonBlock } from '../ui/States';
import { Text } from '../ui/Text';
import { typeColors } from '../ui/theme';

type Props = {
  type: BrowsableType;
  slug: string;
  relatedTitle: string;
  /** Type-specific body under the title. */
  children: (item: ContentDetail) => ReactNode;
};

function Hero({ item }: { item: ContentDetail }) {
  const { width } = useWindowDimensions();
  const palette = typeColors[item.type];
  const media = item.media.length
    ? item.media
    : item.cover
      ? [{ ...item.cover, credit: null }]
      : [];
  const height = Math.round(width * 1.1);
  if (!media.length) {
    return (
      <View style={[styles.heroEmpty, { height, backgroundColor: palette.tint }]}>
        <Icon
          name={item.type === 'beauty' ? 'pose' : item.type}
          size={96}
          color={palette.ink}
          strokeWidth={1.2}
        />
      </View>
    );
  }
  return (
    <FlatList
      horizontal
      pagingEnabled
      data={media}
      keyExtractor={(m, i) => `${m.url}-${i}`}
      showsHorizontalScrollIndicator={false}
      renderItem={({ item: m, index }) => (
        <View style={{ width, height, backgroundColor: palette.tint }}>
          <Image
            source={m.url ?? undefined}
            placeholder={m.blurhash ? { blurhash: m.blurhash } : undefined}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
            accessibilityLabel={m.alt ?? `${item.title}, photo ${index + 1} of ${media.length}`}
          />
          {m.credit ? (
            <Text variant="caption" color={colors.onPrimary} style={styles.credit}>
              {m.credit}
            </Text>
          ) : null}
        </View>
      )}
    />
  );
}

/** Shared layout for Pose / Reel / Outfit detail (UI/UX spec §4.7–4.9). */
export function DetailScaffold({ type, slug, relatedTitle, children }: Props) {
  const q = useDetail(type, slug);
  const insets = useSafeAreaInsets();
  const item = q.data;

  const share = () => {
    if (!item) return;
    void Share.share({ message: `${item.title} on VIBE: vibe://${type}/${item.slug}` });
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.huge }}>
        {item ? <Hero item={item} /> : <SkeletonBlock height={360} />}
        <View style={styles.body}>
          {q.isPending ? (
            <SkeletonBlock height={160} />
          ) : q.isError && !item ? (
            <ErrorState error={q.error} onRetry={() => void q.refetch()} />
          ) : item ? (
            <>
              <View style={styles.tags}>
                <View style={[styles.tag, { backgroundColor: typeColors[item.type].solid }]}>
                  <Text variant="caption">{item.category.name}</Text>
                </View>
                {item.difficulty ? (
                  <View style={styles.tag}>
                    <Text variant="caption">{capitalize(item.difficulty)}</Text>
                  </View>
                ) : null}
                {item.tags.slice(0, 4).map((t) => (
                  <View key={`${t.group}:${t.slug}`} style={styles.tag}>
                    <Text variant="caption">{t.name}</Text>
                  </View>
                ))}
              </View>
              <Text variant="display">{item.title}</Text>
              <Text muted>{item.summary}</Text>
              <AddToCollectionButton contentId={item.id} />
              {children(item)}
              <Reactions card={item} />
              {item.related.length > 0 ? (
                <View style={styles.related}>
                  <Text variant="section">{relatedTitle}</Text>
                  <FlatList
                    horizontal
                    data={item.related}
                    keyExtractor={(c) => c.id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.carousel}
                    renderItem={({ item: card }) => <ContentTile card={card} width={150} />}
                  />
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.topBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <IconButton
          icon="back"
          label="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        />
        <View style={styles.topRight}>
          <IconButton icon="share" label="Share" onPress={share} />
          {item ? <SaveButton card={item} /> : null}
        </View>
      </View>
    </View>
  );
}

/** Numbered tip row: "1 Hands — Rest both forearms…" */
export function StepRow({
  n,
  title,
  body,
  color,
}: {
  n: number;
  title: string;
  body: string;
  color: string;
}) {
  return (
    <View style={styles.step}>
      <View style={[styles.stepNum, { backgroundColor: color }]}>
        <Text variant="label">{n}</Text>
      </View>
      <View style={styles.stepText}>
        <Text variant="label">{title}</Text>
        <Text>{body}</Text>
      </View>
    </View>
  );
}

export const detailStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  heroEmpty: { alignItems: 'center', justifyContent: 'center' },
  credit: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.md,
    textShadowColor: '#0008',
    textShadowRadius: 4,
  },
  body: { padding: spacing.xl, gap: spacing.lg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  related: { gap: spacing.md },
  carousel: { gap: spacing.md },
  topBar: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  topRight: { flexDirection: 'row', gap: spacing.sm },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1, gap: 2 },
});
