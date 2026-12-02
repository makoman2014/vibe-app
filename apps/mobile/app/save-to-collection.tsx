import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useCollectionMutations, useCollections } from '../src/api/queries';
import { Icon } from '../src/ui/Icon';
import { NameDialog } from '../src/ui/NameDialog';
import { EmptyState, SkeletonBlock, errorMessage } from '../src/ui/States';
import { Text } from '../src/ui/Text';
import { useToast } from '../src/ui/Toast';

/** "Add to collection" sheet: from the button on an idea, or a long press on the bookmark. */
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

  // One ScrollView as the only child: iOS form sheets size themselves from it
  // (react-native-screens warns and cuts the header off with more children).
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.list}>
      <Text variant="section" accessibilityRole="header">
        Add to collection
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New collection"
        onPress={() => setCreating(true)}
        style={({ pressed }) => [styles.item, styles.newItem, pressed ? styles.pressed : null]}
      >
        <Icon name="plus" size={20} color={colors.primary} />
        <Text variant="label" color={colors.primary} style={styles.flex}>
          New collection
        </Text>
      </Pressable>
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
            style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.xl, gap: spacing.sm },
  newItem: { gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  pressed: { backgroundColor: colors.surfaceAlt },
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
