import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PromptModal } from '@/components/PromptModal';
import type { ArchetypeSet } from '@/data/types';
import { useLibrary } from '@/state/library';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function LibraryScreen() {
  const router = useRouter();
  const { sets, archetypes, refresh, cloneSet, createSet, removeSet } = useLibrary();
  const [creating, setCreating] = useState(false);

  useFocusEffect(useCallback(() => refresh(), [refresh]));

  const countsBySet = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of archetypes) counts.set(a.setId, (counts.get(a.setId) ?? 0) + 1);
    return counts;
  }, [archetypes]);

  const builtIn = sets.filter((s) => s.builtIn);
  const userSets = sets.filter((s) => !s.builtIn);

  const openSet = (set: ArchetypeSet) =>
    router.push({ pathname: '/library/[setId]', params: { setId: set.id } });

  const clone = (set: ArchetypeSet) => {
    const created = cloneSet(set.id);
    router.push({ pathname: '/library/[setId]', params: { setId: created.id } });
  };

  const confirmDelete = (set: ArchetypeSet) => {
    Alert.alert(
      `Delete "${set.name}"?`,
      `This permanently deletes the set and its ${countsBySet.get(set.id) ?? 0} archetypes. Characters tagged with them lose those tags but are otherwise untouched.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete set', style: 'destructive', onPress: () => removeSet(set.id) },
      ],
    );
  };

  const renderRow = (set: ArchetypeSet) => (
    <Pressable
      key={set.id}
      onPress={() => openSet(set)}
      onLongPress={set.builtIn ? undefined : () => confirmDelete(set)}
      accessibilityRole="button"
      accessibilityLabel={`Open archetype set ${set.name}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{set.name}</Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {countsBySet.get(set.id) ?? 0} archetypes
          {set.source ? ` · ${set.source}` : ''}
        </Text>
      </View>
      <Pressable
        onPress={() => clone(set)}
        accessibilityRole="button"
        accessibilityLabel={`Clone ${set.name} into an editable copy`}
        hitSlop={spacing.sm}
        style={styles.cloneButton}
      >
        <Text style={styles.cloneText}>Clone</Text>
      </Pressable>
    </Pressable>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Built-in sets</Text>
      <Text style={styles.hint}>Read-only. Clone one to make it your own.</Text>
      {builtIn.map(renderRow)}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Your sets</Text>
        <Pressable
          onPress={() => setCreating(true)}
          accessibilityRole="button"
          accessibilityLabel="Create archetype set"
          hitSlop={spacing.sm}
        >
          <Text style={styles.action}>+ New set</Text>
        </Pressable>
      </View>
      {userSets.length === 0 ? (
        <Text style={styles.hint}>Nothing here yet — clone a built-in set or create one from scratch.</Text>
      ) : (
        <>
          <Text style={styles.hint}>Tap to edit; long-press to delete.</Text>
          {userSets.map(renderRow)}
        </>
      )}

      <PromptModal
        visible={creating}
        title="New archetype set"
        placeholder="Set name"
        confirmLabel="Create"
        onCancel={() => setCreating(false)}
        onConfirm={(name) => {
          setCreating(false);
          const created = createSet(name);
          router.push({ pathname: '/library/[setId]', params: { setId: created.id } });
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  sectionTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg, marginTop: spacing.sm },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  action: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md },
  hint: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: colors.text, fontFamily: type.display, fontSize: type.size.md },
  rowMeta: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
  cloneButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  cloneText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
});
