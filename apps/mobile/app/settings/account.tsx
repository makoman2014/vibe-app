import { spacing } from '@vibe/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ep } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { Button } from '../../src/ui/Button';
import { Header, Screen } from '../../src/ui/Screen';
import { errorMessage } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';
import { TextField } from '../../src/ui/TextField';
import { useToast } from '../../src/ui/Toast';

export default function Account() {
  const { user, setUser } = useSession();
  const [name, setName] = useState(user?.displayName ?? '');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const save = async () => {
    setBusy(true);
    try {
      setUser(await ep.updateMe({ displayName: name.trim() || null }));
      toast('Saved');
      router.back();
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="Account" />
      <View style={styles.body}>
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          maxLength={60}
          autoComplete="name"
        />
        <View style={styles.readonly}>
          <Text variant="label">Email</Text>
          <Text muted>{user?.email ?? '—'}</Text>
        </View>
        <Button title="Save" onPress={save} loading={busy} />
        <Button
          title="Change password"
          variant="text"
          onPress={() => router.push('/forgot-password')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.lg },
  readonly: { gap: spacing.xs },
});
