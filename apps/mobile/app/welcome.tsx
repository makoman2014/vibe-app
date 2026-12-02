import { router } from 'expo-router';
import { WelcomeScreen } from '../src/WelcomeScreen';

export default function Welcome() {
  return (
    <WelcomeScreen
      onStart={() => router.push('/onboarding')}
      onSignIn={() => router.push('/sign-in')}
    />
  );
}
