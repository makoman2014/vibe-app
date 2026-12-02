import { Redirect } from 'expo-router';
import { useSession } from '../src/auth/session';
import { useLocalPrefs } from '../src/state/local-prefs';

/** Signed-in users and guests who finished onboarding go straight to Home (UI/UX spec §4.1). */
export default function Index() {
  const status = useSession((s) => s.status);
  const onboardingDone = useLocalPrefs((s) => s.onboardingDone);
  if (status === 'signedIn' || onboardingDone) return <Redirect href="/home" />;
  return <Redirect href="/welcome" />;
}
