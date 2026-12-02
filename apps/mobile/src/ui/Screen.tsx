import { colors, minTouchTarget, spacing } from '@vibe/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = { children: ReactNode; edges?: Edge[] };

export function Screen({ children, edges = ['top'] }: Props) {
  return (
    <SafeAreaView edges={edges} style={styles.root}>
      {children}
    </SafeAreaView>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  filled?: boolean;
};

/** Round 44 pt icon button with an accessibility label. */
export function IconButton({ icon, label, onPress, color, filled = true }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        filled ? styles.iconFilled : null,
        pressed ? { backgroundColor: colors.surfaceAlt } : null,
      ]}
    >
      <Icon name={icon} size={20} color={color ?? colors.text} />
    </Pressable>
  );
}

/** Header row with a back button and an optional title / right-side actions. */
export function Header({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <IconButton
        icon="back"
        label="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      {title ? (
        <Text variant="section" numberOfLines={1} style={styles.headerTitle}>
          {title}
        </Text>
      ) : (
        <View style={styles.headerTitle} />
      )}
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  iconButton: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconFilled: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  headerTitle: { flex: 1 },
  headerRight: { flexDirection: 'row', gap: spacing.sm },
});
