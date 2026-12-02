import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '../src/auth/session';
import { RegisterForm } from '../src/screens/AuthForms';
import { Header, Screen } from '../src/ui/Screen';

export default function Register() {
  const { reason, depth } = useLocalSearchParams<{ reason?: string; depth?: string }>();
  const register = useSession((s) => s.register);
  return (
    <Screen>
      <Header />
      <RegisterForm
        onSubmit={async (input) => {
          await register(input);
          // Opened from an idea: close the screens on top of it and return to it.
          const n = Number(depth) || (reason ? 2 : 0);
          if (n > 0 && router.canDismiss()) router.dismiss(n);
          else router.replace('/home');
        }}
        onSignIn={() => router.back()}
      />
    </Screen>
  );
}
