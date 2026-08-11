import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/Chip';
import type { ArchetypeSet, Character, RelationshipType } from '@/data/types';
import { colors, spacing } from '@/theme/tokens';

interface GraphFilterBarProps {
  types: RelationshipType[];
  sets: ArchetypeSet[];
  hiddenTypeIds: ReadonlySet<string>;
  hiddenSetIds: ReadonlySet<string>;
  isolated: Character | null;
  onToggleType: (id: string) => void;
  onToggleSet: (id: string) => void;
  onClearIsolate: () => void;
}

/** Overlay filter chips: relationship types, archetype sets, isolate state. */
export function GraphFilterBar({
  types,
  sets,
  hiddenTypeIds,
  hiddenSetIds,
  isolated,
  onToggleType,
  onToggleSet,
  onClearIsolate,
}: GraphFilterBarProps) {
  return (
    <View style={styles.container} pointerEvents="box-none">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {types.map((t) => (
          <Chip
            key={t.id}
            label={t.label}
            color={t.color}
            selected={!hiddenTypeIds.has(t.id)}
            onPress={() => onToggleType(t.id)}
            accessibilityLabel={`${hiddenTypeIds.has(t.id) ? 'Show' : 'Hide'} ${t.label} relationships`}
          />
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {isolated ? (
          <Chip
            label={`Isolated: ${isolated.name} ✕`}
            selected
            onPress={onClearIsolate}
            accessibilityLabel={`Stop isolating ${isolated.name}`}
          />
        ) : null}
        {sets.map((s) => (
          <Chip
            key={s.id}
            label={s.name}
            selected={!hiddenSetIds.has(s.id)}
            onPress={() => onToggleSet(s.id)}
            accessibilityLabel={`${hiddenSetIds.has(s.id) ? 'Show' : 'Hide'} characters whose primary archetype is from ${s.name}`}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.backgroundTranslucent,
    paddingBottom: spacing.sm,
  },
  row: { gap: spacing.sm, paddingHorizontal: spacing.md },
});
