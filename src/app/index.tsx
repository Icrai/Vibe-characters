import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/theme/tokens';

/** Projects screen — placeholder shell; real list arrives in Phase 3. */
export default function ProjectsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Character Forge</Text>
      <Text style={styles.subtitle}>Your projects will live here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontFamily: type.display,
    fontSize: type.size.xl,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: type.ui,
    fontSize: type.size.md,
  },
});
