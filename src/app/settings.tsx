import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RelationshipTypeEditor } from '@/components/RelationshipTypeEditor';
import { DangerSection } from '@/components/settings/DangerSection';
import { ExportSection } from '@/components/settings/ExportSection';
import { ImportSection } from '@/components/settings/ImportSection';
import type { RelationshipType } from '@/data/types';
import { useLibrary } from '@/state/library';
import { useProjects } from '@/state/projects';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function SettingsScreen() {
  const { projects, refresh: refreshProjects } = useProjects();
  const {
    relationshipTypes,
    refresh,
    createRelationshipType,
    updateRelationshipType,
    removeRelationshipType,
    relationshipTypeUsageCount,
  } = useLibrary();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<RelationshipType | null>(null);

  useFocusEffect(
    useCallback(() => {
      refresh();
      refreshProjects();
    }, [refresh, refreshProjects]),
  );

  const confirmDeleteType = (relType: RelationshipType) => {
    const usage = relationshipTypeUsageCount(relType.id);
    Alert.alert(
      `Delete "${relType.label}"?`,
      usage > 0
        ? `This deletes the relationship type "${relType.label}" and the ${usage} relationship${usage === 1 ? '' : 's'} that use it.`
        : `This deletes the relationship type "${relType.label}". No relationships currently use it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete type',
          style: 'destructive',
          onPress: () => removeRelationshipType(relType.id),
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ExportSection projects={projects} />
      <ImportSection
        projects={projects}
        onImported={() => {
          refreshProjects();
          refresh();
        }}
      />

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Relationship types</Text>
        <Pressable
          onPress={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Add relationship type"
          hitSlop={spacing.sm}
        >
          <Text style={styles.action}>+ Add</Text>
        </Pressable>
      </View>

      {relationshipTypes.map((relType) => (
        <Pressable
          key={relType.id}
          onPress={() => {
            setEditing(relType);
            setEditorOpen(true);
          }}
          onLongPress={() => confirmDeleteType(relType)}
          accessibilityRole="button"
          accessibilityLabel={`Edit relationship type ${relType.label} (long-press to delete)`}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        >
          <View style={[styles.dot, { backgroundColor: relType.color }]} />
          <Text style={styles.rowLabel}>{relType.label}</Text>
          <Text style={styles.rowMeta}>
            {relType.directed ? '→' : '↔'}
            {relType.builtIn ? '  built-in' : ''}
          </Text>
        </Pressable>
      ))}
      <Text style={styles.hint}>Tap a type to edit it; long-press to delete it.</Text>

      <DangerSection />

      <RelationshipTypeEditor
        visible={editorOpen}
        existing={editing}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        onSave={({ label, directed, color }) => {
          if (editing) {
            updateRelationshipType(editing.id, { label, color });
          } else {
            createRelationshipType(label, directed, color);
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  sectionTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  action: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowLabel: { flex: 1, color: colors.text, fontFamily: type.ui, fontSize: type.size.md },
  rowMeta: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm },
  hint: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs, marginTop: spacing.xs },
});
