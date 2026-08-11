import { useMemo, useState } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Archetype, ArchetypeSet } from '@/data/types';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface ArchetypePickerProps {
  visible: boolean;
  sets: ArchetypeSet[];
  archetypes: Archetype[];
  selectedIds: Set<string>;
  primaryId: string | null;
  onToggle: (archetypeId: string) => void;
  onSetPrimary: (archetypeId: string | null) => void;
  onClose: () => void;
}

/** Searchable archetype picker, grouped by set, with a primary (★) toggle. */
export function ArchetypePicker({
  visible,
  sets,
  archetypes,
  selectedIds,
  primaryId,
  onToggle,
  onSetPrimary,
  onClose,
}: ArchetypePickerProps) {
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? archetypes.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.keywords.some((k) => k.toLowerCase().includes(q)),
        )
      : archetypes;
    return sets
      .map((set) => ({ title: set.name, data: matches.filter((a) => a.setId === set.id) }))
      .filter((s) => s.data.length > 0);
  }, [query, sets, archetypes]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Archetypes</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Done picking archetypes">
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name or keyword"
          placeholderTextColor={colors.textFaint}
          style={styles.search}
          accessibilityLabel="Search archetypes"
        />
        <SectionList
          sections={sections}
          keyExtractor={(a) => a.id}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          )}
          renderItem={({ item }) => {
            const selected = selectedIds.has(item.id);
            const isPrimary = primaryId === item.id;
            return (
              <View style={[styles.row, selected && styles.rowSelected]}>
                <Pressable
                  onPress={() => onToggle(item.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${item.name}: ${item.description}`}
                  style={styles.rowBody}
                >
                  <View style={[styles.dot, { backgroundColor: item.defaultColor }]} />
                  <View style={styles.rowText}>
                    <Text style={[styles.name, selected && styles.nameSelected]}>{item.name}</Text>
                    <Text style={styles.description} numberOfLines={2}>
                      {item.description}
                    </Text>
                  </View>
                </Pressable>
                {selected ? (
                  <Pressable
                    onPress={() => onSetPrimary(isPrimary ? null : item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isPrimary ? `Unset ${item.name} as primary` : `Make ${item.name} primary`
                    }
                    hitSlop={spacing.sm}
                    style={styles.star}
                  >
                    <Text style={[styles.starText, isPrimary && styles.starActive]}>★</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
          contentContainerStyle={styles.list}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: spacing.xxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { color: colors.text, fontFamily: type.display, fontSize: type.size.xl },
  done: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
  search: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: type.ui,
    fontSize: type.size.sm,
  },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  sectionTitle: {
    color: colors.textMuted,
    fontFamily: type.display,
    fontSize: type.size.md,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    paddingRight: spacing.md,
  },
  rowSelected: { borderWidth: 1, borderColor: colors.accent },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  rowText: { flex: 1, gap: 2 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  name: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  nameSelected: { color: colors.text, fontWeight: '600' },
  description: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs, lineHeight: 16 },
  star: { padding: spacing.xs },
  starText: { color: colors.border, fontSize: type.size.lg },
  starActive: { color: colors.warning },
});
