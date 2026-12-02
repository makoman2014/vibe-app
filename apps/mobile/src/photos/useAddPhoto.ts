import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking } from 'react-native';
import { usePhotoMutations } from '../api/queries';
import { useLocalPrefs } from '../state/local-prefs';
import { errorMessage } from '../ui/States';
import { useToast } from '../ui/Toast';
import { PhotoTooLargeError, UploadFailedError } from './upload';

export const PHOTO_RULES =
  'Only you can see your photos.\n\n' +
  '• Add photos of yourself, or of people who said yes.\n' +
  '• No nudity, nothing violent or hateful.\n' +
  '• Location and camera details are removed from every photo.\n\n' +
  'You can delete any photo at any time.';

type Source = 'camera' | 'library';

function askRules(): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert('Your photos, your rules', PHOTO_RULES, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'I agree', onPress: () => resolve(true) },
    ]),
  );
}

function askSource(): Promise<Source | null> {
  return new Promise((resolve) =>
    Alert.alert('Add a photo', undefined, [
      { text: 'Take photo', onPress: () => resolve('camera') },
      { text: 'Choose from library', onPress: () => resolve('library') },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ]),
  );
}

async function pick(source: Source): Promise<ImagePicker.ImagePickerAsset | null | 'denied'> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return 'denied';
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    exif: false,
    allowsMultipleSelection: false,
  };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  return res.canceled ? null : (res.assets[0] ?? null);
}

/** Rules (once per device) → camera or library → upload. */
export function useAddPhoto() {
  const { upload } = usePhotoMutations();
  const toast = useToast();
  const accepted = useLocalPrefs((s) => s.photoRulesAccepted);
  const acceptRules = useLocalPrefs((s) => s.acceptPhotoRules);

  const add = async () => {
    if (!accepted) {
      if (!(await askRules())) return;
      acceptRules();
    }
    const source = await askSource();
    if (!source) return;
    const asset = await pick(source);
    if (asset === 'denied') {
      Alert.alert(
        source === 'camera' ? 'Camera access is off' : 'Photo access is off',
        'You can turn it on in Settings.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ],
      );
      return;
    }
    if (!asset) return;
    upload.mutate(
      { uri: asset.uri, width: asset.width, height: asset.height },
      {
        onSuccess: () => toast('Photo added'),
        onError: (e) =>
          toast(
            e instanceof PhotoTooLargeError || e instanceof UploadFailedError
              ? e.message
              : errorMessage(e),
          ),
      },
    );
  };

  return { add, uploading: upload.isPending };
}
