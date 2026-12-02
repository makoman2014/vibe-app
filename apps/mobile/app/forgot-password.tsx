import { colors, spacing } from '@vibe/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ep } from '../src/api/queries';
import { authErrorMessage, validateEmail } from '../src/screens/AuthForms';
import { Button } from '../src/ui/Button';
import { Header, Screen } from '../src/ui/Screen';
import { Text } from '../src/ui/Text';
import { TextField } from '../src/ui/TextField';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailError = touched ? validateEmail(email) : null;

  const submit = async () => {
    setTouched(true);
    if (validateEmail(email)) return;
    setBusy(true);
    setError(null);
    try {
      await ep.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header />
      <View style={styles.body}>
        {sent ? (
          <>
            <Text variant="display">Check your email</Text>
            {/* Same text whether or not the account exists (no account enumeration). */}
            <Text muted>
              If an account exists for {email.trim()}, we sent a link to reset your password. It
              works for 60 minutes.
            </Text>
            <Button title="Back to sign in" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text variant="display">Reset your password</Text>
            <Text muted>Enter the email you signed up with and we’ll send you a link.</Text>
            {error ? (
              <Text variant="label" color={colors.error}>
                {error}
              </Text>
            ) : null}
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              onBlur={() => setTouched(true)}
              error={emailError}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onSubmitEditing={submit}
            />
            <Button title="Send link" onPress={submit} loading={busy} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { padding: spacing.xl, gap: spacing.lg } });
