import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Project } from '@/data/types';
import { getRepos } from '@/db';
import { applyImport, previewImport, type ImportPreview } from '@/io/import';
import type { ExportFile } from '@/io/schema';
import { pickImportFileText } from '@/io/share';
import { parseExportFile } from '@/io/validate';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface ImportSectionProps {
  projects: Project[];
  onImported: () => void;
}

export function ImportSection({ projects, onImported }: ImportSectionProps) {
  const [pending, setPending] = useState<{ file: ExportFile; preview: ImportPreview } | null>(null);
  const [choosingMergeTarget, setChoosingMergeTarget] = useState(false);

  const pick = async () => {
    try {
      const text = await pickImportFileText();
      if (text === null) return;
      const file = parseExportFile(text);
      setPending({ file, preview: previewImport(getRepos(), file, null) });
    } catch (error) {
      Alert.alert('Cannot import this file', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const finish = (mergeProjectId: string | null) => {
    if (!pending) return;
    try {
      const result = applyImport(getRepos(), pending.file, mergeProjectId);
      setPending(null);
      setChoosingMergeTarget(false);
      onImported();
      Alert.alert(
        'Import complete',
        `${result.createdProjects} project${result.createdProjects === 1 ? '' : 's'} created, ` +
          `${result.createdCharacters} character${result.createdCharacters === 1 ? '' : 's'} created` +
          (result.updatedCharacters > 0 ? `, ${result.updatedCharacters} updated` : '') +
          `, ${result.createdRelationships} relationship${result.createdRelationships === 1 ? '' : 's'} added` +
          (result.skippedRelationships > 0 ? ` (${result.skippedRelationships} duplicates skipped)` : '') +
          '.',
      );
    } catch (error) {
      Alert.alert('Import failed', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const canMerge = pending?.file.projects.length === 1 && projects.length > 0;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Import</Text>
      <Pressable
        onPress={pick}
        accessibilityRole="button"
        accessibilityLabel="Import a Character Forge JSON file"
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <Text style={styles.rowLabel}>Import from .json file…</Text>
      </Pressable>

      <Modal visible={pending !== null} transparent animationType="fade" onRequestClose={() => setPending(null)}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Ready to import</Text>
            <ScrollView style={styles.previewScroll}>
              {pending?.preview.projects.map((p, i) => (
                <View key={i} style={styles.previewBlock}>
                  <Text style={styles.previewProject}>{p.title}</Text>
                  <Text style={styles.previewLine}>
                    {p.characterCount} character{p.characterCount === 1 ? '' : 's'}, {p.relationshipCount}{' '}
                    relationship{p.relationshipCount === 1 ? '' : 's'}
                  </Text>
                  {p.nameCollisions.length > 0 ? (
                    <Text style={styles.previewWarning}>
                      Name collisions with existing characters: {p.nameCollisions.join(', ')}
                    </Text>
                  ) : null}
                </View>
              ))}
              <Text style={styles.previewLine}>
                Includes {pending?.preview.archetypeSetCount} archetype set
                {pending?.preview.archetypeSetCount === 1 ? '' : 's'} and{' '}
                {pending?.preview.relationshipTypeCount} relationship type
                {pending?.preview.relationshipTypeCount === 1 ? '' : 's'}.
              </Text>
            </ScrollView>

            {choosingMergeTarget ? (
              <ScrollView style={styles.previewScroll}>
                <Text style={styles.previewLine}>Merge into which project?</Text>
                {projects.map((project) => (
                  <Pressable
                    key={project.id}
                    onPress={() => finish(project.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Merge into ${project.title}`}
                    style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  >
                    <Text style={styles.rowLabel}>{project.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.actions}>
                <Pressable onPress={() => finish(null)} accessibilityRole="button" style={styles.primaryButton}>
                  <Text style={styles.primaryText}>
                    Create new project{(pending?.file.projects.length ?? 0) > 1 ? 's' : ''}
                  </Text>
                </Pressable>
                {canMerge ? (
                  <Pressable
                    onPress={() => setChoosingMergeTarget(true)}
                    accessibilityRole="button"
                    style={styles.button}
                  >
                    <Text style={styles.buttonText}>Merge into existing…</Text>
                  </Pressable>
                ) : null}
              </View>
            )}
            <Pressable
              onPress={() => {
                setPending(null);
                setChoosingMergeTarget(false);
              }}
              accessibilityRole="button"
              style={styles.button}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginTop: spacing.lg },
  sectionTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  rowLabel: { color: colors.text, fontFamily: type.ui, fontSize: type.size.md },
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    alignSelf: 'stretch',
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  cardTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  previewScroll: { flexGrow: 0 },
  previewBlock: { marginBottom: spacing.md, gap: 2 },
  previewProject: { color: colors.text, fontFamily: type.display, fontSize: type.size.md },
  previewLine: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  previewWarning: { color: colors.warning, fontFamily: type.ui, fontSize: type.size.sm },
  actions: { gap: spacing.sm },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  primaryText: { color: colors.backgroundDeep, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  buttonText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
});
