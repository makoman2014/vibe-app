import { emailSchema, passwordSchema, type LoginInput, type RegisterInput } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { ApiCallError } from '../api/client';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';
import { TextField } from '../ui/TextField';

export function authErrorMessage(err: unknown): string {
  if (err instanceof ApiCallError) {
    switch (err.code) {
      case 'INVALID_CREDENTIALS':
        return 'Email or password is incorrect.';
      case 'EMAIL_TAKEN':
        return 'An account with this email already exists. Try signing in.';
      case 'RATE_LIMITED':
        return 'Too many attempts. Try again in 15 minutes.';
      case 'INVALID_TOKEN':
        return 'This link expired. Send a new link.';
    }
    if (err.isNetwork) return 'You’re offline. Check your connection and try again.';
    if (err.status === 400 && err.body?.message) return err.body.message;
  }
  return 'Something went wrong. Try again.';
}

const check = (
  schema: {
    safeParse: (v: unknown) => { success: boolean; error?: { issues: { message: string }[] } };
  },
  v: string,
) => {
  const r = schema.safeParse(v);
  return r.success ? null : (r.error?.issues[0]?.message ?? 'Invalid value');
};

export const validateEmail = (v: string) =>
  v.trim() ? (check(emailSchema, v) ? 'Enter a valid email' : null) : 'Enter your email';
export const validatePassword = (v: string) => check(passwordSchema, v);

function FormShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text variant="display">{title}</Text>
        {subtitle ? <Text muted>{subtitle}</Text> : null}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.formError} accessibilityRole="alert">
      <Text variant="label" color={colors.error}>
        {message}
      </Text>
    </View>
  );
}

type SignInProps = {
  subtitle?: string;
  onSubmit: (input: LoginInput) => Promise<void>;
  onForgot: () => void;
  onRegister: () => void;
};

export function SignInForm({ subtitle, onSubmit, onForgot, onRegister }: SignInProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailError = touched.email ? validateEmail(email) : null;
  const passwordError = touched.password && !password ? 'Enter your password' : null;

  const submit = async () => {
    setTouched({ email: true, password: true });
    if (validateEmail(email) || !password) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ email: email.trim(), password });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell title="Welcome back" subtitle={subtitle}>
      <FormError message={error} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched((t) => ({ ...t, email: true }))}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        editable={!busy}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        onBlur={() => setTouched((t) => ({ ...t, password: true }))}
        error={passwordError}
        secureToggle
        autoComplete="current-password"
        textContentType="password"
        editable={!busy}
        onSubmitEditing={submit}
      />
      <Button
        title="Forgot password?"
        variant="text"
        onPress={onForgot}
        style={styles.alignStart}
      />
      <Button title="Sign in" onPress={submit} loading={busy} />
      <Button title="New here? Create an account" variant="text" onPress={onRegister} />
    </FormShell>
  );
}

type RegisterProps = { onSubmit: (input: RegisterInput) => Promise<void>; onSignIn: () => void };

function Check({
  label,
  checked,
  onToggle,
  error,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  error?: string | null;
}) {
  return (
    <View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        onPress={onToggle}
        style={styles.checkRow}
      >
        <View style={[styles.box, checked ? styles.boxOn : null, error ? styles.boxError : null]}>
          {checked ? (
            <Text variant="label" color={colors.onPrimary}>
              ✓
            </Text>
          ) : null}
        </View>
        <Text style={styles.flex}>{label}</Text>
      </Pressable>
      {error ? (
        <Text variant="caption" color={colors.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function RegisterForm({ onSubmit, onSignIn }: RegisterProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [touched, setTouched] = useState(false);
  const [blurred, setBlurred] = useState({ email: false, password: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailError = touched || blurred.email ? validateEmail(email) : null;
  const passwordError = touched || blurred.password ? validatePassword(password) : null;

  const submit = async () => {
    setTouched(true);
    if (validateEmail(email) || validatePassword(password) || !age || !terms) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        email: email.trim(),
        password,
        displayName: displayName.trim() || undefined,
        ageConfirmed: true,
        termsAccepted: true,
      });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell
      title="Create your account"
      subtitle="Save ideas and build collections for your shoots."
    >
      <FormError message={error} />
      <TextField
        label="Name (optional)"
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="name"
        textContentType="givenName"
        editable={!busy}
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setBlurred((b) => ({ ...b, email: true }))}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        editable={!busy}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        onBlur={() => setBlurred((b) => ({ ...b, password: true }))}
        error={passwordError}
        placeholder="At least 8 characters"
        secureToggle
        autoComplete="new-password"
        textContentType="newPassword"
        editable={!busy}
      />
      <Check
        label="I’m 16 or older"
        checked={age}
        onToggle={() => setAge((v) => !v)}
        error={touched && !age ? 'You must be 16 or older' : null}
      />
      <Check
        label="I agree to the Terms and Privacy Policy"
        checked={terms}
        onToggle={() => setTerms((v) => !v)}
        error={touched && !terms ? 'You must accept the terms' : null}
      />
      <Button title="Create account" onPress={submit} loading={busy} />
      <Button title="I already have an account" variant="text" onPress={onSignIn} />
    </FormShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { padding: spacing.xl, gap: spacing.lg },
  alignStart: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  formError: { backgroundColor: '#FDECEA', borderRadius: radius.input, padding: spacing.md },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxError: { borderColor: colors.error },
});
