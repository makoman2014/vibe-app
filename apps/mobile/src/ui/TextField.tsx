import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Text } from './Text';
import { fonts } from './theme';

type Props = TextInputProps & { label: string; error?: string | null; secureToggle?: boolean };

export const TextField = forwardRef<TextInput, Props>(function TextField(
  { label, error, secureToggle, secureTextEntry, style, ...rest },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  const secure = secureToggle ? hidden : secureTextEntry;
  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View style={[styles.box, error ? styles.boxError : null]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure}
          maxFontSizeMultiplier={2}
          style={[styles.input, style]}
          {...rest}
        />
        {secureToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            style={styles.toggle}
          >
            <Text variant="label" color={colors.primary}>
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" color={colors.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2 },
  box: {
    minHeight: Math.max(52, minTouchTarget),
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxError: { borderColor: colors.error },
  input: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  toggle: { paddingHorizontal: spacing.lg, minHeight: minTouchTarget, justifyContent: 'center' },
});
