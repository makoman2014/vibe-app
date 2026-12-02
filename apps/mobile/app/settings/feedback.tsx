import { FEEDBACK_CATEGORIES, type FeedbackCategory } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ep } from '../../src/api/queries';
import { capitalize } from '../../src/lib/format';
import { Button } from '../../src/ui/Button';
import { Chip } from '../../src/ui/Chip';
import { Header, Screen } from '../../src/ui/Screen';
import { errorMessage } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';
import { fonts } from '../../src/ui/theme';
import { useToast } from '../../src/ui/Toast';

const MAX = 1000;

export default function Feedback() {
  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const valid = message.trim().length >= 3;

  const send = async () => {
    setBusy(true);
    try {
      await ep.feedback({
        category,
        message: message.trim(),
        appVersion: Application.nativeApplicationVersion ?? undefined,
        platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
      });
      toast('Thanks! We read every message.');
      router.back();
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="Send feedback" />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.wrap}>
          {FEEDBACK_CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={capitalize(c)}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </View>
        <TextInput
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={MAX}
          placeholder="What should we improve?"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Message"
          style={styles.input}
        />
        <Text variant="caption" muted style={styles.counter}>
          {message.length}/{MAX}
        </Text>
        <Button title="Send" onPress={send} loading={busy} disabled={!valid} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    minHeight: 160,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    textAlignVertical: 'top',
  },
  counter: { alignSelf: 'flex-end' },
});
