import { colors, minTouchTarget, motion, radius, spacing } from '@vibe/shared';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Text } from './Text';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  accessibilityHint,
}: Props) {
  const inactive = disabled || loading;
  const v = variants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'text' ? styles.textBase : null,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        inactive && !loading ? styles.disabled : null,
        pressed ? { transform: [{ scale: motion.pressScale }] } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon}
          <Text variant="label" color={v.fg} style={styles.label}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const variants = {
  primary: {
    bg: colors.primary,
    pressed: colors.primaryPressed,
    fg: colors.onPrimary,
    border: 'transparent',
  },
  secondary: {
    bg: colors.surface,
    pressed: colors.surfaceAlt,
    fg: colors.text,
    border: colors.border,
  },
  text: {
    bg: 'transparent',
    pressed: colors.surfaceAlt,
    fg: colors.primary,
    border: 'transparent',
  },
  danger: {
    bg: colors.surface,
    pressed: colors.surfaceAlt,
    fg: colors.error,
    border: colors.error,
  },
} as const;

const styles = StyleSheet.create({
  base: {
    minHeight: Math.max(52, minTouchTarget),
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.xxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  textBase: { minHeight: minTouchTarget, paddingHorizontal: spacing.md },
  label: { fontSize: 16 },
  disabled: { opacity: 0.45 },
});
