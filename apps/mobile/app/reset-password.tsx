import { colors, spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiCallError } from '../src/api/client';
import { ep } from '../src/api/queries';
import { authErrorMessage, validatePassword } from '../src/screens/AuthForms';
import { Button } from '../src/ui/Button';
import { Header, Screen } from '../src/ui/Screen';
import { Text } from '../src/ui/Text';
import { TextField } from '../src/ui/TextField';

/** Opened from the email link: vibe://reset-password?token=… (UI/UX spec §4.4). */
export default function ResetPassword() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<'form' | 'done' | 'expired'>(token ? 'form' : 'expired');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordError = touched ? validatePassword(password) : null;
  const confirmError = touched && confirm !== password ? 'Passwords don’t match' : null;

  const submit = async () => {
    setTouched(true);
    if (!token || validatePassword(password) || confirm !== password) return;
    setBusy(true);
    setError(null);
    try {
      await ep.resetPassword(token, password);
      setState('done');
    } catch (err) {
      if (err instanceof ApiCallError && err.code === 'INVALID_TOKEN') setState('expired');
      else setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header />
      <View style={styles.body}>
        {state === 'done' ? (
          <>
            <Text variant="display">Password updated</Text>
            <Text muted>
              For your safety we signed you out on all devices. Sign in with your new password.
            </Text>
            <Button title="Sign in" onPress={() => router.replace('/sign-in')} />
          </>
        ) : state === 'expired' ? (
          <>
            <Text variant="display">This link expired</Text>
            <Text muted>Reset links work once, for 60 minutes. Ask for a new one.</Text>
            <Button title="Send a new link" onPress={() => router.replace('/forgot-password')} />
          </>
        ) : (
          <>
            <Text variant="display">Choose a new password</Text>
            {error ? (
              <Text variant="label" color={colors.error}>
                {error}
              </Text>
            ) : null}
            <TextField
              label="New password"
              value={password}
              onChangeText={setPassword}
              error={passwordError}
              secureToggle
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <TextField
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              error={confirmError}
              secureToggle
              autoComplete="new-password"
              onSubmitEditing={submit}
            />
            <Button title="Save" onPress={submit} loading={busy} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { padding: spacing.xl, gap: spacing.lg } });
