import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import * as Application from 'expo-application';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { ep, useMyPhotos, useUpdatePreferences } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { initials } from '../../src/lib/format';
import { INTEREST_OPTIONS } from '../../src/screens/Onboarding';
import { useLocalPrefs } from '../../src/state/local-prefs';
import { Button } from '../../src/ui/Button';
import { Icon } from '../../src/ui/Icon';
import { Screen } from '../../src/ui/Screen';
import { Text } from '../../src/ui/Text';
import { useToast } from '../../src/ui/Toast';

function Row({
  label,
  href,
  onPress,
  right,
}: {
  label: string;
  href?: Href;
  onPress?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={right ? undefined : 'button'}
      disabled={!href && !onPress}
      onPress={onPress ?? (href ? () => router.push(href) : undefined)}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfaceAlt } : null]}
    >
      <Text style={styles.flex}>{label}</Text>
      {right ?? <Icon name="chevron" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

export default function Profile() {
  const { status, user, signOut } = useSession();
  const local = useLocalPrefs();
  const updatePrefs = useUpdatePreferences();
  const toast = useToast();
  const signedIn = status === 'signedIn';
  const photos = useMyPhotos();
  const avatar = photos.data?.items.find((p) => p.id === user?.avatarPhotoId);
  const interests = signedIn && user ? user.preferences.interests : local.interests;
  const version = `${Application.nativeApplicationVersion ?? '0.1.0'} (${Application.nativeBuildVersion ?? 'dev'})`;

  const confirmSignOut = () =>
    Alert.alert('Log out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => void signOut().then(() => toast('Logged out')),
      },
    ]);

  // GDPR: the user can take a copy of everything we store about them.
  const exportData = async () => {
    try {
      const data = await ep.exportMe();
      await Share.share({ title: 'My VIBE data', message: JSON.stringify(data, null, 2) });
    } catch {
      toast('Could not export your data. Try again later.');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <Text variant="title">Profile</Text>
        {signedIn ? (
          <View style={styles.identity}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={avatar ? 'Profile photo, open My photos' : 'Add a profile photo'}
              onPress={() => router.push('/settings/photos')}
              style={styles.avatar}
            >
              {avatar ? (
                <Image
                  source={{ uri: avatar.url, cacheKey: avatar.id }}
                  cachePolicy="memory"
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : (
                <Text variant="title" color={colors.onPrimary}>
                  {initials(user?.displayName, user?.email)}
                </Text>
              )}
            </Pressable>
            <View style={styles.flex}>
              <Text variant="section">{user?.displayName ?? 'Your profile'}</Text>
              {user?.email ? <Text muted>{user.email}</Text> : null}
            </View>
          </View>
        ) : (
          <View style={styles.card}>
            <Text variant="section">Save ideas across devices</Text>
            <Text muted>Create a free account to keep your saved ideas and collections.</Text>
            <Button title="Create an account" onPress={() => router.push('/register')} />
            <Button title="Sign in" variant="text" onPress={() => router.push('/sign-in')} />
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text variant="label">My vibe</Text>
            <Button
              title="Edit"
              variant="text"
              onPress={() => router.push('/settings/preferences')}
            />
          </View>
          <View style={styles.chips}>
            {interests.length === 0 ? (
              <Text muted>No interests picked yet.</Text>
            ) : (
              INTEREST_OPTIONS.filter((o) => interests.includes(o.id)).map((o) => (
                <View key={o.id} style={[styles.chip, { backgroundColor: o.color }]}>
                  <Text variant="label">{o.label}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.list}>
          {signedIn ? <Row label="Account" href="/settings/account" /> : null}
          {signedIn ? <Row label="My photos" href="/settings/photos" /> : null}
          {signedIn ? (
            <Row
              label="Share usage analytics"
              right={
                <Switch
                  accessibilityLabel="Share usage analytics"
                  value={user?.preferences.analyticsOptIn ?? false}
                  trackColor={{ true: colors.primary, false: colors.border }}
                  thumbColor={colors.surface}
                  ios_backgroundColor={colors.border}
                  onValueChange={(value) => {
                    if (!user) return;
                    updatePrefs.mutate(
                      {
                        interests: user.preferences.interests,
                        goal: user.preferences.goal,
                        analyticsOptIn: value,
                      },
                      { onError: () => toast('Couldn’t update. Try again.') },
                    );
                  }}
                />
              }
            />
          ) : null}
          {signedIn ? <Row label="Send feedback" href="/settings/feedback" /> : null}
          {signedIn ? <Row label="Download my data" onPress={() => void exportData()} /> : null}
          <Row label="App version" right={<Text muted>{version}</Text>} />
        </View>

        {signedIn ? (
          <>
            <Button title="Log out" variant="secondary" onPress={confirmSignOut} />
            <Button
              title="Delete account"
              variant="text"
              onPress={() => router.push('/settings/delete-account')}
            />
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.huge },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  list: { backgroundColor: colors.surface, borderRadius: radius.card, overflow: 'hidden' },
  row: {
    minHeight: minTouchTarget + 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
});
