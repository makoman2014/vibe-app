import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '../src/auth/session';
import { SignInForm } from '../src/screens/AuthForms';
import { Header, Screen } from '../src/ui/Screen';

export default function SignIn() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const signIn = useSession((s) => s.signIn);
  // Opened from a Save tap: go back to the same idea afterwards.
  const done = () =>
    reason === 'save' && router.canGoBack() ? router.back() : router.replace('/home');
  return (
    <Screen>
      <Header />
      <SignInForm
        subtitle={reason === 'save' ? 'Sign in to save ideas and build collections.' : undefined}
        onSubmit={async (input) => {
          await signIn(input);
          done();
        }}
        onForgot={() => router.push('/forgot-password')}
        onRegister={() => router.push({ pathname: '/register', params: reason ? { reason } : {} })}
      />
    </Screen>
  );
}
