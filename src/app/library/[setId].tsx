import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArchetypeEditorModal } from '@/components/ArchetypeEditorModal';
import { EmptyState } from '@/components/EmptyState';
import { PromptModal } from '@/components/PromptModal';
import type { Archetype } from '@/data/types';
import { useLibrary } from '@/state/library';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function ArchetypeSetScreen() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  const router = useRouter();
  const {
    sets,
    archetypes,
    refresh,
    updateSet,
    cloneSet,
    createArchetype,
    updateArchetype,
    removeArchetype,
    archetypeUsageCount,
  } = useLibrary();
  const [renaming, setRenaming] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Archetype | null>(null);

  useFocusEffect(useCallback(() => refresh(), [refresh]));

  const set = sets.find((s) => s.id === setId);
  if (!set) return <EmptyState title="Set not found" />;
  const mine = archetypes.filter((a) => a.setId === set.id);

  const confirmDeleteArchetype = (archetype: Archetype) => {
    const usage = archetypeUsageCount(archetype.id);
    Alert.alert(
      `Delete "${archetype.name}"?`,
      usage > 0
        ? `${usage} character${usage === 1 ? ' is' : 's are'} tagged with ${archetype.name}. Deleting it detaches the tag from them; the characters themselves are untouched.`
        : `This deletes the archetype "${archetype.name}" from ${set.name}. No characters currently use it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete archetype', style: 'destructive', onPress: () => removeArchetype(archetype.id) },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: set.name }} />

      {set.source ? <Text style={styles.source}>{set.source}</Text> : null}

      {set.builtIn ? (
        <View style={styles.builtInRow}>
          <Text style={styles.hint}>Built-in sets are read-only.</Text>
          <Pressable
            onPress={() => {
              const created = cloneSet(set.id);
              router.replace({ pathname: '/library/[setId]', params: { setId: created.id } });
            }}
            accessibilityRole="button"
            accessibilityLabel={`Clone ${set.name} into an editable copy`}
            style={styles.cloneButton}
          >
            <Text style={styles.cloneText}>Clone to edit</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.builtInRow}>
          <Pressable onPress={() => setRenaming(true)} accessibilityRole="button" style={styles.cloneButton}>
            <Text style={styles.cloneText}>Rename set</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Add archetype"
            style={styles.cloneButton}
          >
            <Text style={styles.cloneText}>+ Add archetype</Text>
          </Pressable>
        </View>
      )}

      {mine.map((archetype) => (
        <Pressable
          key={archetype.id}
          onPress={
            set.builtIn
              ? undefined
              : () => {
                  setEditing(archetype);
                  setEditorOpen(true);
                }
          }
          onLongPress={set.builtIn ? undefined : () => confirmDeleteArchetype(archetype)}
          disabled={set.builtIn}
          accessibilityRole={set.builtIn ? 'text' : 'button'}
          accessibilityLabel={
            set.builtIn ? archetype.name : `Edit archetype ${archetype.name} (long-press to delete)`
          }
          style={({ pressed }) => [styles.row, pressed && !set.builtIn && styles.rowPressed]}
        >
          <View style={[styles.dot, { backgroundColor: archetype.defaultColor }]} />
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>{archetype.name}</Text>
            {archetype.description ? (
              <Text style={styles.rowDescription}>{archetype.description}</Text>
            ) : null}
            {archetype.keywords.length > 0 ? (
              <Text style={styles.rowKeywords}>{archetype.keywords.join(' · ')}</Text>
            ) : null}
          </View>
        </Pressable>
      ))}
      {!set.builtIn && mine.length > 0 ? (
        <Text style={styles.hint}>Tap an archetype to edit it; long-press to delete.</Text>
      ) : null}
      {mine.length === 0 ? <Text style={styles.hint}>No archetypes in this set yet.</Text> : null}

      <PromptModal
        visible={renaming}
        title="Rename set"
        initialValue={set.name}
        onCancel={() => setRenaming(false)}
        onConfirm={(name) => {
          updateSet(set.id, { name });
          setRenaming(false);
        }}
      />
      <ArchetypeEditorModal
        visible={editorOpen}
        existing={editing}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        onSave={(fields) => {
          if (editing) updateArchetype(editing.id, fields);
          else createArchetype(set.id, fields);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  source: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs, fontStyle: 'italic' },
  builtInRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  hint: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs, flexShrink: 1 },
  cloneButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  cloneText: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.md },
  rowDescription: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm, lineHeight: 20 },
  rowKeywords: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
});
