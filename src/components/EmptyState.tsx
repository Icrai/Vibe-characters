import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/theme/tokens';

interface EmptyStateProps {
  title: string;
  hint?: string;
}

export function EmptyState({ title, hint }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.sm,
  },
  title: {
    color: colors.textMuted,
    fontFamily: type.display,
    fontSize: type.size.lg,
    textAlign: 'center',
  },
  hint: {
    color: colors.textFaint,
    fontFamily: type.ui,
    fontSize: type.size.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
});
