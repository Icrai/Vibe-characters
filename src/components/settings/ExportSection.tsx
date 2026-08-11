import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Project } from '@/data/types';
import { getRepos } from '@/db';
import { buildExport, exportFilename } from '@/io/export';
import { shareExportFile } from '@/io/share';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface ExportSectionProps {
  projects: Project[];
}

export function ExportSection({ projects }: ExportSectionProps) {
  const [busy, setBusy] = useState(false);

  const doExport = async (projectIds: string[] | undefined, title: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const file = buildExport(getRepos(), projectIds);
      if (file.projects.length === 0) {
        Alert.alert('Nothing to export', 'There are no projects yet.');
        return;
      }
      await shareExportFile(file, exportFilename(title));
    } catch (error) {
      Alert.alert('Export failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Export</Text>
      {projects.map((project) => (
        <Pressable
          key={project.id}
          onPress={() => doExport([project.id], project.title)}
          accessibilityRole="button"
          accessibilityLabel={`Export project ${project.title} as JSON`}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        >
          <Text style={styles.rowLabel}>{project.title}</Text>
          <Text style={styles.rowAction}>Share .json</Text>
        </Pressable>
      ))}
      {projects.length > 1 ? (
        <Pressable
          onPress={() => doExport(undefined, 'all-projects')}
          accessibilityRole="button"
          accessibilityLabel="Export all projects as JSON"
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        >
          <Text style={styles.rowLabel}>All projects</Text>
          <Text style={styles.rowAction}>Share .json</Text>
        </Pressable>
      ) : null}
      {projects.length === 0 ? (
        <Text style={styles.hint}>Create a project first — there is nothing to export yet.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  rowLabel: { color: colors.text, fontFamily: type.ui, fontSize: type.size.md, flex: 1 },
  rowAction: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.sm },
  hint: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
});
