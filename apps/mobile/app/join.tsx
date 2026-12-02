import { spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSession, type PendingAction } from '../src/auth/session';
import { Button } from '../src/ui/Button';
import { Header, Screen } from '../src/ui/Screen';
import { Text } from '../src/ui/Text';

const COPY: Record<PendingAction['kind'], { title: string; body: string }> = {
  save: {
    title: 'Save ideas with a free account',
    body: 'Your saved ideas stay with you on any device. It takes less than a minute.',
  },
  react: {
    title: 'Rate ideas with a free account',
    body: 'Your 👍 and 👎 help us show you better ideas. It takes less than a minute.',
  },
  collection: {
    title: 'Build collections with a free account',
    body: 'Group ideas for a shoot, a trip or a mood. It takes less than a minute.',
  },
};

const isKind = (v: unknown): v is PendingAction['kind'] =>
  v === 'save' || v === 'react' || v === 'collection';

/**
 * Shown when a guest taps Save, 👍/👎 or "Add to collection". Explains why an
 * account is needed instead of jumping straight to a sign-in form. What they
 * tapped is done for them after they sign in (see session.ts, replay()).
 */
export default function Join() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const kind = isKind(reason) ? reason : 'save';
  const setPendingAction = useSession((s) => s.setPendingAction);
  const copy = COPY[kind];
  return (
    <Screen>
      <Header />
      <View style={styles.body}>
        <Text variant="title">{copy.title}</Text>
        <Text muted>{copy.body}</Text>
        <View style={styles.actions}>
          <Button
            title="Create a free account"
            onPress={() =>
              router.push({ pathname: '/register', params: { reason: kind, depth: '2' } })
            }
          />
          <Button
            title="I already have an account"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/sign-in', params: { reason: kind, depth: '2' } })
            }
          />
          <Button
            title="Not now"
            variant="text"
            onPress={() => {
              setPendingAction(null);
              router.back();
            }}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.md },
  actions: { marginTop: spacing.lg, gap: spacing.sm },
});
