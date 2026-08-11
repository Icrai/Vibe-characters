import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Directory, Paths } from 'expo-file-system';

import { wipeAllData } from '@/db';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { useProjects } from '@/state/projects';
import { useSession } from '@/state/session';
import { colors, radius, spacing, type } from '@/theme/tokens';

/** Reduced-motion override, theme note, and the double-confirmed wipe. */
export function DangerSection() {
  const reducedMotion = useSession((s) => s.reducedMotion);
  const setReducedMotion = useSession((s) => s.setReducedMotion);

  const refreshProjects = useProjects((s) => s.refresh);
  const refreshLibrary = useLibrary((s) => s.refresh);
  const closeProject = useProject((s) => s.close);
  const setLastProject = useSession((s) => s.setLastProject);

  const wipe = () => {
    Alert.alert(
      'Wipe all data?',
      'This deletes every project, character, relationship, custom archetype set, custom relationship type, and saved layout on this device. Built-in archetype sets are restored afterwards.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Really wipe everything?', 'There is no undo. Export a backup first if in doubt.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Wipe everything',
                style: 'destructive',
                onPress: () => {
                  wipeAllData();
                  try {
                    const portraits = new Directory(Paths.document, 'portraits');
                    if (portraits.exists) portraits.delete();
                  } catch {
                    // stale portrait files are harmless
                  }
                  closeProject();
                  setLastProject(null);
                  refreshProjects();
                  refreshLibrary();
                  Alert.alert('Data wiped', 'Everything was deleted and built-in sets were restored.');
                },
              },
            ]),
        },
      ],
    );
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Appearance & motion</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Theme</Text>
        <Text style={styles.rowMeta}>Catppuccin Mocha (dark)</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Reduce motion</Text>
        <Switch
          value={reducedMotion}
          onValueChange={setReducedMotion}
          trackColor={{ true: colors.accent, false: colors.border }}
          accessibilityLabel="Reduce motion: skip graph animations and jump to settled positions"
        />
      </View>
      <Text style={styles.hint}>
        Skips the graph layout animation and jumps straight to settled positions. Also honored
        automatically when the system reduce-motion setting is on.
      </Text>

      <Text style={[styles.sectionTitle, styles.dangerTitle]}>Danger zone</Text>
      <Pressable
        onPress={wipe}
        accessibilityRole="button"
        accessibilityLabel="Wipe all data (asks for confirmation twice)"
        style={({ pressed }) => [styles.wipeButton, pressed && styles.wipePressed]}
      >
        <Text style={styles.wipeText}>Wipe all data…</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginTop: spacing.lg },
  sectionTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  dangerTitle: { marginTop: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowLabel: { color: colors.text, fontFamily: type.ui, fontSize: type.size.md },
  rowMeta: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm },
  hint: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
  wipeButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  wipePressed: { backgroundColor: colors.surface },
  wipeText: { color: colors.danger, fontFamily: type.ui, fontSize: type.size.md },
});
