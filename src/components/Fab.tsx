import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, type } from '@/theme/tokens';

interface FabProps {
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
}

/** Thumb-reachable primary action, bottom right. */
export function Fab({ label, onPress, accessibilityLabel }: FabProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md + 2,
    elevation: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: colors.backgroundDeep,
    fontFamily: type.ui,
    fontSize: type.size.md,
    fontWeight: '700',
  },
});
