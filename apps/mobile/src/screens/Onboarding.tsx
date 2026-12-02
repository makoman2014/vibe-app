import type { Interest, UserGoal } from '@vibe/shared';
import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';

export const INTEREST_OPTIONS: {
  id: Interest;
  label: string;
  hint: string;
  mark: string;
  color: string;
}[] = [
  { id: 'photos', label: 'Photos', hint: 'Poses and shots', mark: '◎', color: colors.section.pose },
  {
    id: 'fashion',
    label: 'Fashion',
    hint: 'Outfits and colors',
    mark: '✧',
    color: colors.section.style,
  },
  {
    id: 'beauty',
    label: 'Beauty',
    hint: 'Makeup and hair',
    mark: '❀',
    color: colors.section.beauty,
  },
  {
    id: 'video',
    label: 'Video',
    hint: 'Reels and scripts',
    mark: '▶',
    color: colors.section.reel,
  },
  {
    id: 'travel',
    label: 'Travel',
    hint: 'Trips and places',
    mark: '➶',
    color: colors.section.travel,
  },
];

export const GOAL_OPTIONS: { id: UserGoal; label: string; hint: string }[] = [
  { id: 'take_photo', label: 'Take a great photo', hint: 'Poses for any place' },
  { id: 'make_reel', label: 'Make a Reel', hint: 'Ready shot lists and hooks' },
  { id: 'pick_outfit', label: 'Pick an outfit', hint: 'Looks for the occasion' },
];

const INTRO = [
  {
    title: 'Ideas for every shot',
    body: 'Poses with simple tips for hands, body, gaze and camera.',
    color: colors.tint.lilac,
  },
  {
    title: 'From idea to Reel',
    body: 'Hooks, shot lists and captions you can copy in one tap.',
    color: colors.tint.pink,
  },
];

type Step = 'intro0' | 'intro1' | 'interests' | 'goal';

type Props = {
  initialInterests?: Interest[];
  initialGoal?: UserGoal | null;
  onDone: (interests: Interest[], goal: UserGoal | null) => void;
};

/** Onboarding: 2 intro cards (skippable) → interests (1–5) → goal (UI/UX spec §4.2). */
export function Onboarding({ initialInterests = [], initialGoal = null, onDone }: Props) {
  const [step, setStep] = useState<Step>('intro0');
  const [interests, setInterests] = useState<Interest[]>(initialInterests);
  const [goal, setGoal] = useState<UserGoal | null>(initialGoal);
  const steps: Step[] = ['intro0', 'intro1', 'interests', 'goal'];
  const index = steps.indexOf(step);

  const toggle = (id: Interest) =>
    setInterests((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <View key={s} style={[styles.dot, i <= index ? styles.dotOn : null]} />
          ))}
        </View>
        {step.startsWith('intro') ? (
          <Button title="Skip" variant="text" onPress={() => setStep('interests')} />
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {step === 'intro0' || step === 'intro1' ? (
          <View style={[styles.intro, { backgroundColor: INTRO[index]!.color }]}>
            <Text variant="display">{INTRO[index]!.title}</Text>
            <Text style={styles.introBody}>{INTRO[index]!.body}</Text>
          </View>
        ) : null}

        {step === 'interests' ? (
          <>
            <Text variant="display">What are you into?</Text>
            <Text muted>Pick a few. We’ll tune your ideas to your vibe.</Text>
            <View style={styles.grid}>
              {INTEREST_OPTIONS.map((o) => {
                const on = interests.includes(o.id);
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${o.label}. ${o.hint}`}
                    onPress={() => toggle(o.id)}
                    style={[
                      styles.option,
                      { backgroundColor: on ? o.color : colors.surface },
                      on ? styles.optionOn : null,
                    ]}
                  >
                    <Text variant="title">{on ? '✓' : o.mark}</Text>
                    <Text variant="label">{o.label}</Text>
                    <Text variant="caption" muted={!on}>
                      {o.hint}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text variant="caption" muted>
              {interests.length} selected
            </Text>
          </>
        ) : null}

        {step === 'goal' ? (
          <>
            <Text variant="display">What do you want to make first?</Text>
            <View style={styles.goals}>
              {GOAL_OPTIONS.map((o) => {
                const on = goal === o.id;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${o.label}. ${o.hint}`}
                    onPress={() => setGoal(o.id)}
                    style={[styles.goal, on ? styles.goalOn : null]}
                  >
                    <Text variant="label" color={on ? colors.onPrimary : colors.text}>
                      {o.label}
                    </Text>
                    <Text variant="caption" color={on ? colors.onPrimary : colors.textMuted}>
                      {o.hint}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={step === 'goal' ? 'Start exploring' : 'Continue'}
          disabled={(step === 'interests' && interests.length === 0) || (step === 'goal' && !goal)}
          onPress={() => {
            if (step === 'goal') onDone(interests, goal);
            else setStep(steps[index + 1]!);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    minHeight: minTouchTarget + spacing.sm,
  },
  dots: { flexDirection: 'row', gap: spacing.xs + 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.primary, width: 22 },
  body: { padding: spacing.xl, gap: spacing.lg },
  intro: {
    borderRadius: radius.cardLarge,
    padding: spacing.xxl,
    minHeight: 360,
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  introBody: { fontSize: 18, lineHeight: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  option: {
    width: '47%',
    minHeight: 120,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'flex-end',
  },
  optionOn: { borderColor: colors.text },
  goals: { gap: spacing.md },
  goal: {
    borderRadius: radius.card,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  goalOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  footer: { padding: spacing.xl },
});
