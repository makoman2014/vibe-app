import { spacing } from '@vibe/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSession } from '../../src/auth/session';
import { Button } from '../../src/ui/Button';
import { Header, Screen } from '../../src/ui/Screen';
import { errorMessage } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';
import { TextField } from '../../src/ui/TextField';
import { useToast } from '../../src/ui/Toast';

/** Two-step account deletion (App Store requirement, UI/UX spec §4.14). */
export default function DeleteAccount() {
  const deleteAccount = useSession((s) => s.deleteAccount);
  const [step, setStep] = useState<'explain' | 'confirm'>('explain');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const confirm = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      toast('Your account was deleted');
      router.replace('/welcome');
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="Delete account" />
      <View style={styles.body}>
        {step === 'explain' ? (
          <>
            <Text variant="title">Before you go</Text>
            <Text>Deleting your account signs you out on all devices right away.</Text>
            <Text>
              Your saved ideas, collections and preferences will be deleted within 30 days. This
              can’t be undone.
            </Text>
            <Button title="Continue" variant="danger" onPress={() => setStep('confirm')} />
            <Button title="Keep my account" variant="text" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text variant="title">Type DELETE to confirm</Text>
            <TextField
              label="Confirmation"
              value={typed}
              onChangeText={setTyped}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <Button
              title="Delete my account"
              variant="danger"
              disabled={typed.trim() !== 'DELETE'}
              loading={busy}
              onPress={confirm}
            />
            <Button title="Cancel" variant="text" onPress={() => router.back()} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { padding: spacing.xl, gap: spacing.lg } });
