import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '../src/auth/session';
import { RegisterForm } from '../src/screens/AuthForms';
import { Header, Screen } from '../src/ui/Screen';

export default function Register() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const register = useSession((s) => s.register);
  return (
    <Screen>
      <Header />
      <RegisterForm
        onSubmit={async (input) => {
          await register(input);
          // From a guest Save: close sign-in + register and return to the idea.
          if (reason === 'save' && router.canDismiss()) router.dismiss(2);
          else router.replace('/home');
        }}
        onSignIn={() => router.back()}
      />
    </Screen>
  );
}
