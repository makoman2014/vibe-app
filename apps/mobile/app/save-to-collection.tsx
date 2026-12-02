import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useCollectionMutations, useCollections } from '../src/api/queries';
import { Button } from '../src/ui/Button';
import { Icon } from '../src/ui/Icon';
import { NameDialog } from '../src/ui/NameDialog';
import { EmptyState, SkeletonBlock, errorMessage } from '../src/ui/States';
import { Text } from '../src/ui/Text';
import { useToast } from '../src/ui/Toast';

/** "Save to collection" sheet, opened by long-pressing the bookmark. */
export default function SaveToCollection() {
  const { contentId } = useLocalSearchParams<{ contentId: string }>();
  const collections = useCollections();
  const { addItem, create } = useCollectionMutations();
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  const addTo = (id: string, name: string) =>
    addItem.mutate(
      { id, contentId },
      {
        onSuccess: () => {
          toast(`Saved to ${name}`);
          router.back();
        },
        onError: (e) => toast(errorMessage(e)),
      },
    );

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text variant="section">Save to collection</Text>
        <Button
          title="New"
          variant="text"
          icon={<Icon name="plus" size={18} color={colors.primary} />}
          onPress={() => setCreating(true)}
        />
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {collections.isPending ? (
          <SkeletonBlock height={120} />
        ) : collections.data && collections.data.length === 0 ? (
          <EmptyState title="No collections yet" body="Create one for a shoot, a trip or a mood." />
        ) : (
          collections.data?.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`Save to ${c.name}`}
              disabled={addItem.isPending}
              onPress={() => addTo(c.id, c.name)}
              style={({ pressed }) => [
                styles.item,
                pressed ? { backgroundColor: colors.surfaceAlt } : null,
              ]}
            >
              <Text variant="label" style={styles.flex}>
                {c.name}
              </Text>
              <Text variant="caption" muted>
                {c.itemCount}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>
      <NameDialog
        visible={creating}
        title="New collection"
        confirmLabel="Create and save"
        busy={create.isPending || addItem.isPending}
        error={create.isError ? errorMessage(create.error) : null}
        onClose={() => setCreating(false)}
        onSubmit={(name) =>
          create.mutate(name, {
            onSuccess: (c) => {
              setCreating(false);
              addTo(c.id, c.name);
            },
          })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingTop: spacing.lg },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  list: { padding: spacing.xl, gap: spacing.sm },
  item: {
    minHeight: minTouchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.input,
  },
  flex: { flex: 1 },
});
