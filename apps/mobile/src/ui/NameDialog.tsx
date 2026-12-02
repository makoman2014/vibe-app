import { colors, radius, spacing } from '@vibe/shared';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Text } from './Text';
import { TextField } from './TextField';

type Props = {
  visible: boolean;
  title: string;
  initial?: string;
  confirmLabel: string;
  busy?: boolean;
  error?: string | null;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

/** Small dialog to name / rename a collection (1–60 characters). */
export function NameDialog({
  visible,
  title,
  initial = '',
  confirmLabel,
  busy,
  error,
  onSubmit,
  onClose,
}: Props) {
  const [name, setName] = useState(initial);
  useEffect(() => {
    if (visible) setName(initial);
  }, [visible, initial]);
  const valid = name.trim().length > 0 && name.trim().length <= 60;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={onClose} />
        <View style={styles.card} accessibilityViewIsModal>
          <Text variant="section">{title}</Text>
          <TextField
            label="Name"
            value={name}
            onChangeText={setName}
            maxLength={60}
            autoFocus
            error={error}
            onSubmitEditing={() => valid && onSubmit(name.trim())}
          />
          <View style={styles.actions}>
            <Button title="Cancel" variant="text" onPress={onClose} />
            <Button
              title={confirmLabel}
              disabled={!valid}
              loading={busy}
              onPress={() => onSubmit(name.trim())}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#1F1B2499',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.bg,
    borderRadius: radius.cardLarge,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
