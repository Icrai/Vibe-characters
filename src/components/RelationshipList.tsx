import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Character, Relationship, RelationshipType } from '@/data/types';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface RelationshipListProps {
  characterId: string;
  relationships: Relationship[];
  types: RelationshipType[];
  characters: Character[];
  onPressRelationship?: (relationship: Relationship) => void;
}

interface Group {
  relType: RelationshipType;
  rows: { relationship: Relationship; other: Character; incoming: boolean }[];
}

/** A character's relationships, grouped by type. */
export function RelationshipList({
  characterId,
  relationships,
  types,
  characters,
  onPressRelationship,
}: RelationshipListProps) {
  const groups = useMemo<Group[]>(() => {
    const characterById = new Map(characters.map((c) => [c.id, c]));
    const result: Group[] = [];
    for (const relType of types) {
      const rows = relationships
        .filter(
          (r) =>
            r.typeId === relType.id &&
            (r.fromCharacterId === characterId || r.toCharacterId === characterId),
        )
        .map((relationship) => {
          const incoming = relationship.toCharacterId === characterId;
          const otherId = incoming ? relationship.fromCharacterId : relationship.toCharacterId;
          const other = characterById.get(otherId);
          return other ? { relationship, other, incoming } : null;
        })
        .filter((row): row is Group['rows'][number] => row !== null);
      if (rows.length > 0) result.push({ relType, rows });
    }
    return result;
  }, [characterId, relationships, types, characters]);

  if (groups.length === 0) {
    return <Text style={styles.empty}>No relationships yet.</Text>;
  }

  return (
    <View style={styles.container}>
      {groups.map(({ relType, rows }) => (
        <View key={relType.id} style={styles.group}>
          <View style={styles.groupHeader}>
            <View style={[styles.dot, { backgroundColor: relType.color }]} />
            <Text style={styles.groupTitle}>{relType.label}</Text>
          </View>
          {rows.map(({ relationship, other, incoming }) => (
            <Pressable
              key={relationship.id}
              onPress={onPressRelationship ? () => onPressRelationship(relationship) : undefined}
              disabled={!onPressRelationship}
              accessibilityRole={onPressRelationship ? 'button' : 'text'}
              accessibilityLabel={`${relType.label} ${other.name}, strength ${relationship.strength} of 5`}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <Text style={styles.direction}>
                {relType.directed ? (incoming ? '←' : '→') : '·'}
              </Text>
              <Text style={styles.name} numberOfLines={1}>
                {other.name}
              </Text>
              <Text style={styles.strength}>
                {'●'.repeat(relationship.strength)}
                {'○'.repeat(5 - relationship.strength)}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  empty: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm },
  group: { gap: spacing.xs },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  groupTitle: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  direction: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.md, width: 16 },
  name: { flex: 1, color: colors.text, fontFamily: type.ui, fontSize: type.size.md },
  strength: { color: colors.textFaint, fontSize: type.size.xs, letterSpacing: 1 },
});
