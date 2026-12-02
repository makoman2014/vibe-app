import { colors, minTouchTarget, spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useCollectionItems, useCollectionMutations, useCollections } from '../../src/api/queries';
import { Button } from '../../src/ui/Button';
import { ContentTile } from '../../src/ui/ContentTile';
import { Icon } from '../../src/ui/Icon';
import { NameDialog } from '../../src/ui/NameDialog';
import { Header, Screen } from '../../src/ui/Screen';
import { EmptyState, ErrorState, SkeletonGrid, errorMessage } from '../../src/ui/States';
import { useToast } from '../../src/ui/Toast';

export default function CollectionDetail() {
  const { id, name: initialName } = useLocalSearchParams<{ id: string; name?: string }>();
  const collections = useCollections();
  const name = collections.data?.find((c) => c.id === id)?.name ?? initialName ?? 'Collection';
  const items = useCollectionItems(id);
  const { rename, remove, removeItem } = useCollectionMutations();
  const [renaming, setRenaming] = useState(false);
  const toast = useToast();
  const list = items.data?.pages.flatMap((p) => p.items) ?? [];

  const confirmDelete = () =>
    Alert.alert('Delete collection?', `“${name}” will be deleted. The ideas stay in Saved.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(id, {
            onSuccess: () => {
              toast('Collection deleted');
              router.back();
            },
            onError: (e) => toast(errorMessage(e)),
          }),
      },
    ]);

  return (
    <Screen>
      <Header
        title={name}
        right={<Button title="Rename" variant="text" onPress={() => setRenaming(true)} />}
      />
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.body}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <ContentTile card={item} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.title} from ${name}`}
              onPress={() =>
                removeItem.mutate(
                  { id, contentId: item.id },
                  { onSuccess: () => toast('Removed from collection') },
                )
              }
              style={styles.remove}
            >
              <Icon name="close" size={16} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          items.isPending ? (
            <SkeletonGrid count={4} />
          ) : items.isError ? (
            <ErrorState error={items.error} onRetry={() => void items.refetch()} />
          ) : (
            <EmptyState
              title="This collection is empty"
              body="Long-press the bookmark on any idea to add it here."
            />
          )
        }
        ListFooterComponent={
          <Button
            title="Delete collection"
            variant="danger"
            onPress={confirmDelete}
            style={styles.delete}
          />
        }
        onEndReached={() => {
          if (items.hasNextPage && !items.isFetchingNextPage) void items.fetchNextPage();
        }}
      />
      <NameDialog
        visible={renaming}
        title="Rename collection"
        initial={name}
        confirmLabel="Save"
        busy={rename.isPending}
        error={rename.isError ? errorMessage(rename.error) : null}
        onClose={() => {
          setRenaming(false);
          rename.reset();
        }}
        onSubmit={(next) =>
          rename.mutate({ id, name: next }, { onSuccess: () => setRenaming(false) })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.lg },
  row: { gap: spacing.md },
  cell: { flex: 1, maxWidth: '50%' },
  remove: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    width: minTouchTarget - 8,
    height: minTouchTarget - 8,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delete: { marginTop: spacing.xxl },
});
