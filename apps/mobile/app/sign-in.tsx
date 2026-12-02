import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '../src/auth/session';
import { SignInForm } from '../src/screens/AuthForms';
import { Header, Screen } from '../src/ui/Screen';

export default function SignIn() {
  const { reason, depth } = useLocalSearchParams<{ reason?: string; depth?: string }>();
  const signIn = useSession((s) => s.signIn);
  // Opened from an idea (Save, 👍, collection): close the sign-in screens and go back
  // to the same idea. `depth` = how many screens were opened on top of it.
  const done = () => {
    const n = Number(depth);
    if (n > 0 && router.canDismiss()) router.dismiss(n);
    else if (reason && router.canGoBack()) router.back();
    else router.replace('/home');
  };
  return (
    <Screen>
      <Header />
      <SignInForm
        subtitle={reason ? 'Sign in to save ideas, rate them and build collections.' : undefined}
        onSubmit={async (input) => {
          await signIn(input);
          done();
        }}
        onForgot={() => router.push('/forgot-password')}
        onRegister={() =>
          router.push({
            pathname: '/register',
            params: reason ? { reason, depth: String((Number(depth) || 1) + 1) } : {},
          })
        }
      />
    </Screen>
  );
}
