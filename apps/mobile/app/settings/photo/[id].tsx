import { colors, radius, spacing } from '@vibe/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useMyPhotos, usePhotoMutations } from '../../../src/api/queries';
import { Button } from '../../../src/ui/Button';
import { Header, Screen } from '../../../src/ui/Screen';
import { EmptyState, errorMessage } from '../../../src/ui/States';
import { useToast } from '../../../src/ui/Toast';

/** One of my photos: view, use as profile photo, delete. */
export default function PhotoView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const photos = useMyPhotos();
  const { remove, setAvatar, clearAvatar } = usePhotoMutations();
  const toast = useToast();
  const photo = photos.data?.items.find((p) => p.id === id);

  if (!photo) {
    return (
      <Screen>
        <Header title="Photo" />
        {photos.isPending ? null : <EmptyState title="This photo was deleted" />}
      </Screen>
    );
  }

  const confirmDelete = () =>
    Alert.alert('Delete this photo?', 'It is deleted for good. This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(photo.id, {
            onSuccess: () => {
              toast('Photo deleted');
              router.back();
            },
            onError: (e) => toast(errorMessage(e)),
          }),
      },
    ]);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Photo" />
      <View style={styles.body}>
        <Image
          source={{ uri: photo.url, cacheKey: photo.id }}
          cachePolicy="memory"
          style={[
            styles.image,
            photo.width && photo.height ? { aspectRatio: photo.width / photo.height } : null,
          ]}
          contentFit="contain"
          accessibilityLabel="Your photo"
        />
        {photo.isAvatar ? (
          <Button
            title="Remove as profile photo"
            variant="secondary"
            loading={clearAvatar.isPending}
            onPress={() =>
              clearAvatar.mutate(undefined, { onError: (e) => toast(errorMessage(e)) })
            }
          />
        ) : (
          <Button
            title="Use as profile photo"
            loading={setAvatar.isPending}
            onPress={() =>
              setAvatar.mutate(photo.id, {
                onSuccess: () => toast('Profile photo updated'),
                onError: (e) => toast(errorMessage(e)),
              })
            }
          />
        )}
        <Button
          title="Delete photo"
          variant="danger"
          loading={remove.isPending}
          onPress={confirmDelete}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: spacing.xl, gap: spacing.md },
  image: {
    width: '100%',
    maxHeight: '75%',
    flexShrink: 1,
    borderRadius: radius.card,
    backgroundColor: colors.surfaceAlt,
  },
});
