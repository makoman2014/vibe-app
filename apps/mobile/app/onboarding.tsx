import { router } from 'expo-router';
import { useSession } from '../src/auth/session';
import { useUpdatePreferences } from '../src/api/queries';
import { Onboarding } from '../src/screens/Onboarding';
import { useLocalPrefs } from '../src/state/local-prefs';

export default function OnboardingRoute() {
  const local = useLocalPrefs();
  const signedIn = useSession((s) => s.status === 'signedIn');
  const updatePrefs = useUpdatePreferences();
  return (
    <Onboarding
      initialInterests={local.interests}
      initialGoal={local.goal}
      onDone={(interests, goal) => {
        local.completeOnboarding(interests, goal);
        // A guest's answers are sent after sign-up; a signed-in user's right away.
        if (signedIn) updatePrefs.mutate({ interests, goal });
        router.replace('/home');
      }}
    />
  );
}
