import { colors, radius, spacing } from '@vibe/shared';
import { StyleSheet, View } from 'react-native';
import { ApiCallError } from '../api/client';
import { Button } from './Button';
import { Text } from './Text';

/** Placeholder blocks while content loads (no full-screen spinners, UI/UX spec §4). */
export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <View style={styles.grid} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.cell}>
          <View style={styles.image} />
          <View style={[styles.line, { width: '80%' }]} />
          <View style={[styles.line, { width: '50%' }]} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonBlock({ height }: { height: number }) {
  return <View style={[styles.image, { height, aspectRatio: undefined }]} />;
}

type EmptyProps = { title: string; body?: string; action?: { label: string; onPress: () => void } };

export function EmptyState({ title, body, action }: EmptyProps) {
  return (
    <View style={styles.center}>
      <Text variant="section" style={styles.centerText}>
        {title}
      </Text>
      {body ? (
        <Text muted style={styles.centerText}>
          {body}
        </Text>
      ) : null}
      {action ? <Button title={action.label} variant="secondary" onPress={action.onPress} /> : null}
    </View>
  );
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiCallError) {
    if (err.isNetwork) return 'You’re offline. Check your connection and try again.';
    if (err.code === 'RATE_LIMITED') return 'Too many attempts. Try again in a few minutes.';
    if (err.status >= 500) return 'Something went wrong on our side. Try again.';
    return err.message;
  }
  return 'Something went wrong. Try again.';
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = error instanceof ApiCallError && error.isNetwork;
  return (
    <EmptyState
      title={offline ? 'You’re offline' : 'Couldn’t load ideas'}
      body={errorMessage(error)}
      action={onRetry ? { label: 'Try again', onPress: onRetry } : undefined}
    />
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingHorizontal: spacing.xl },
  cell: { width: '47%', gap: spacing.sm },
  image: { aspectRatio: 3 / 4, borderRadius: radius.card, backgroundColor: colors.surfaceAlt },
  line: { height: 12, borderRadius: 6, backgroundColor: colors.surfaceAlt },
  center: { alignItems: 'center', gap: spacing.md, padding: spacing.xxxl },
  centerText: { textAlign: 'center' },
});
