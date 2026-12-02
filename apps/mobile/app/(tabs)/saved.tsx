import type { CollectionSummary } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import type { BrowsableType } from '../../src/api/endpoints';
import { useCollectionMutations, useCollections, useSaves } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { Button } from '../../src/ui/Button';
import { Chip } from '../../src/ui/Chip';
import { ContentTile } from '../../src/ui/ContentTile';
import { NameDialog } from '../../src/ui/NameDialog';
import { IconButton, Screen } from '../../src/ui/Screen';
import { EmptyState, ErrorState, SkeletonGrid, errorMessage } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';

const FILTERS: { type?: BrowsableType; label: string }[] = [
  { label: 'All' },
  { type: 'pose', label: 'Poses' },
  { type: 'reel', label: 'Reels' },
  { type: 'outfit', label: 'Outfits' },
];

const tints = [
  colors.tint.lilac,
  colors.tint.pink,
  colors.tint.peach,
  colors.tint.mint,
  colors.tint.sky,
];

function CollectionCard({ c, index }: { c: CollectionSummary; index: number }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${c.name}, ${c.itemCount} ideas`}
      onPress={() =>
        router.push({ pathname: '/collection/[id]', params: { id: c.id, name: c.name } })
      }
      style={styles.collection}
    >
      <View style={[styles.collectionCover, { backgroundColor: tints[index % tints.length] }]}>
        {c.cover?.url ? (
          <Image source={c.cover.url} contentFit="cover" style={StyleSheet.absoluteFill} />
        ) : null}
      </View>
      <Text variant="label" numberOfLines={1}>
        {c.name}
      </Text>
      <Text variant="caption" muted>
        {c.itemCount} {c.itemCount === 1 ? 'idea' : 'ideas'}
      </Text>
    </Pressable>
  );
}

function SignedInSaved() {
  const [type, setType] = useState<BrowsableType | undefined>();
  const [creating, setCreating] = useState(false);
  const saves = useSaves(type);
  const collections = useCollections();
  const { create } = useCollectionMutations();
  const items = saves.data?.pages.flatMap((p) => p.items) ?? [];

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <Text variant="title">Saved</Text>
        <IconButton icon="plus" label="New collection" onPress={() => setCreating(true)} />
      </View>
      {collections.data && collections.data.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.collections}
        >
          {collections.data.map((c, i) => (
            <CollectionCard key={c.id} c={c} index={i} />
          ))}
        </ScrollView>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((f) => (
          <Chip
            key={f.label}
            label={f.label}
            selected={f.type === type}
            onPress={() => setType(f.type)}
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <>
      <FlatList
        data={items}
        keyExtractor={(c) => c.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.body}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <ContentTile card={item} />
          </View>
        )}
        ListEmptyComponent={
          saves.isPending ? (
            <SkeletonGrid count={4} />
          ) : saves.isError ? (
            <ErrorState error={saves.error} onRetry={() => void saves.refetch()} />
          ) : (
            <EmptyState
              title="Nothing saved yet"
              body="Tap the bookmark on any idea."
              action={{ label: 'Explore ideas', onPress: () => router.push('/explore') }}
            />
          )
        }
        onEndReached={() => {
          if (saves.hasNextPage && !saves.isFetchingNextPage) void saves.fetchNextPage();
        }}
        refreshControl={
          <RefreshControl
            refreshing={saves.isRefetching}
            onRefresh={() => {
              void saves.refetch();
              void collections.refetch();
            }}
            tintColor={colors.primary}
          />
        }
      />
      <NameDialog
        visible={creating}
        title="New collection"
        confirmLabel="Create"
        busy={create.isPending}
        error={create.isError ? errorMessage(create.error) : null}
        onClose={() => {
          setCreating(false);
          create.reset();
        }}
        onSubmit={(name) => create.mutate(name, { onSuccess: () => setCreating(false) })}
      />
    </>
  );
}

export default function Saved() {
  const signedIn = useSession((s) => s.status === 'signedIn');
  return (
    <Screen>
      {signedIn ? (
        <SignedInSaved />
      ) : (
        <View style={styles.guest}>
          <Text variant="title">Saved</Text>
          <EmptyState
            title="Sign in to save ideas"
            body="Keep poses, Reels and outfits for your next shoot, and sort them into collections."
          />
          <Button title="Sign in" onPress={() => router.push('/sign-in')} />
          <Button
            title="Create an account"
            variant="secondary"
            onPress={() => router.push('/register')}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.lg },
  headerBlock: { gap: spacing.lg, paddingTop: spacing.sm },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  collections: { gap: spacing.md },
  collection: { width: 132, gap: spacing.xs },
  collectionCover: { height: 132, borderRadius: radius.card, overflow: 'hidden' },
  filters: { gap: spacing.sm },
  row: { gap: spacing.md },
  cell: { flex: 1, maxWidth: '50%' },
  guest: { padding: spacing.xl, gap: spacing.md },
});
