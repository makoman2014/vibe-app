import { colors, radius, spacing, type UserPhoto } from '@vibe/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useMyPhotos } from '../../src/api/queries';
import { useAddPhoto } from '../../src/photos/useAddPhoto';
import { Button } from '../../src/ui/Button';
import { Header, Screen } from '../../src/ui/Screen';
import { EmptyState, ErrorState, SkeletonBlock } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';

const COLUMNS = 3;

/** My photos (v2): private photos of the user, e.g. to try poses and outfits. */
export default function MyPhotos() {
  const photos = useMyPhotos();
  const { add, uploading } = useAddPhoto();
  const items = photos.data?.items ?? [];

  const header = (
    <View style={styles.intro}>
      <Text muted>Only you can see these. Location data is removed from every photo.</Text>
      <Button title="Add photo" onPress={() => void add()} loading={uploading} />
    </View>
  );

  return (
    <Screen>
      <Header title="My photos" />
      {photos.isPending ? (
        <View style={styles.body}>
          {header}
          <SkeletonBlock height={120} />
        </View>
      ) : photos.isError ? (
        <ErrorState error={photos.error} onRetry={() => void photos.refetch()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(p) => p.id}
          numColumns={COLUMNS}
          contentContainerStyle={styles.body}
          columnWrapperStyle={styles.row}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              title="No photos yet"
              body="Add a photo of yourself to try poses and outfits, or use it as your profile photo."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={photos.isRefetching}
              onRefresh={() => void photos.refetch()}
            />
          }
          renderItem={({ item }) => <Tile photo={item} />}
        />
      )}
    </Screen>
  );
}

function Tile({ photo }: { photo: UserPhoto }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={photo.isAvatar ? 'Photo, your profile photo' : 'Photo'}
      onPress={() => router.push(`/settings/photo/${photo.id}`)}
      style={styles.tile}
    >
      {/* Memory cache only: private photos are not written to the device cache. */}
      <Image
        source={{ uri: photo.url, cacheKey: photo.id }}
        cachePolicy="memory"
        style={styles.image}
        contentFit="cover"
      />
      {photo.isAvatar ? (
        <View style={styles.badge}>
          <Text variant="label" color={colors.onPrimary}>
            Profile
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge },
  intro: { gap: spacing.md, marginBottom: spacing.md },
  row: { gap: spacing.sm },
  tile: {
    flex: 1 / COLUMNS,
    aspectRatio: 3 / 4,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    left: spacing.xs,
    bottom: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
});
