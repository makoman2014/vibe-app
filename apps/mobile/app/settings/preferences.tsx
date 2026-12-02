import type { Interest, UserGoal } from '@vibe/shared';
import { spacing } from '@vibe/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useUpdatePreferences } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { GOAL_OPTIONS, INTEREST_OPTIONS } from '../../src/screens/Onboarding';
import { useLocalPrefs } from '../../src/state/local-prefs';
import { Button } from '../../src/ui/Button';
import { Chip } from '../../src/ui/Chip';
import { Header, Screen } from '../../src/ui/Screen';
import { errorMessage } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';
import { useToast } from '../../src/ui/Toast';

export default function Preferences() {
  const { status, user } = useSession();
  const local = useLocalPrefs();
  const signedIn = status === 'signedIn' && !!user;
  const [interests, setInterests] = useState<Interest[]>(
    signedIn ? user!.preferences.interests : local.interests,
  );
  const [goal, setGoal] = useState<UserGoal | null>(signedIn ? user!.preferences.goal : local.goal);
  const update = useUpdatePreferences();
  const toast = useToast();

  const save = () => {
    local.completeOnboarding(interests, goal);
    if (!signedIn) {
      router.back();
      return;
    }
    update.mutate(
      { interests, goal, analyticsOptIn: user!.preferences.analyticsOptIn },
      {
        onSuccess: () => {
          toast('Saved');
          router.back();
        },
        onError: (e) => toast(errorMessage(e)),
      },
    );
  };

  return (
    <Screen>
      <Header title="My vibe" />
      <ScrollView contentContainerStyle={styles.body}>
        <Text variant="section">Interests</Text>
        <View style={styles.wrap}>
          {INTEREST_OPTIONS.map((o) => (
            <Chip
              key={o.id}
              label={o.label}
              selected={interests.includes(o.id)}
              onPress={() =>
                setInterests((l) => (l.includes(o.id) ? l.filter((x) => x !== o.id) : [...l, o.id]))
              }
            />
          ))}
        </View>
        <Text variant="section">Goal</Text>
        <View style={styles.wrap}>
          {GOAL_OPTIONS.map((o) => (
            <Chip
              key={o.id}
              label={o.label}
              selected={goal === o.id}
              onPress={() => setGoal(goal === o.id ? null : o.id)}
            />
          ))}
        </View>
        <Button
          title="Save"
          onPress={save}
          loading={update.isPending}
          disabled={interests.length === 0}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
