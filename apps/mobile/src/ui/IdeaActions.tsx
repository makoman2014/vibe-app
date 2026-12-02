import type { ContentCard, ReactionValue } from '@vibe/shared';
import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReact, useToggleSave } from '../api/queries';
import { useSession } from '../auth/session';
import { Icon } from './Icon';
import { Text } from './Text';
import { useToast } from './Toast';

/** Sends a guest to sign in; the idea is saved right after (UI/UX spec §4.7). */
function useRequireAccount() {
  const signedIn = useSession((s) => s.status === 'signedIn');
  const setPendingSave = useSession((s) => s.setPendingSave);
  return (contentId?: string): boolean => {
    if (signedIn) return true;
    if (contentId) setPendingSave(contentId);
    router.push({ pathname: '/sign-in', params: { reason: 'save' } });
    return false;
  };
}

/** Bookmark toggle. Long press opens "Save to collection". */
export function SaveButton({ card }: { card: Pick<ContentCard, 'id' | 'isSaved' | 'title'> }) {
  const toggle = useToggleSave();
  const toast = useToast();
  const requireAccount = useRequireAccount();
  const saved = !!card.isSaved;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
      accessibilityHint="Long press to add to a collection"
      accessibilityState={{ selected: saved }}
      hitSlop={6}
      onPress={() => {
        if (!requireAccount(card.id)) return;
        toggle.mutate(
          { card, save: !saved },
          { onError: () => toast('Couldn’t update saved. Try again.') },
        );
        toast(saved ? 'Removed from saved' : 'Saved');
      }}
      onLongPress={() => {
        if (!requireAccount(card.id)) return;
        router.push({ pathname: '/save-to-collection', params: { contentId: card.id } });
      }}
      style={({ pressed }) => [
        styles.round,
        pressed ? { backgroundColor: colors.surfaceAlt } : null,
      ]}
    >
      <Icon
        name={saved ? 'bookmarkFilled' : 'bookmark'}
        size={20}
        color={saved ? colors.saved : colors.text}
      />
    </Pressable>
  );
}

/** "Was this useful?" 👍 / 👎. Tapping the active vote removes it. */
export function Reactions({ card }: { card: Pick<ContentCard, 'id' | 'myReaction'> }) {
  const react = useReact();
  const requireAccount = useRequireAccount();
  const toast = useToast();
  const current = card.myReaction ?? null;
  const vote = (value: ReactionValue) => {
    if (!requireAccount()) return;
    const next = current === value ? null : value;
    react.mutate({ id: card.id, value: next, previous: current });
    if (next) toast('Thanks for the feedback');
  };
  return (
    <View style={styles.reactRow}>
      <Text variant="label">Was this useful?</Text>
      <View style={styles.reactButtons}>
        {(['up', 'down'] as const).map((v) => {
          const active = current === v;
          return (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityLabel={v === 'up' ? 'Useful' : 'Not useful'}
              accessibilityState={{ selected: active }}
              onPress={() => vote(v)}
              style={[styles.round, active ? styles.active : null]}
            >
              <Icon
                name={v === 'up' ? 'thumbUp' : 'thumbDown'}
                size={20}
                color={active ? colors.onPrimary : colors.text}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: colors.primary, borderColor: colors.primary },
  reactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  reactButtons: { flexDirection: 'row', gap: spacing.sm },
});
