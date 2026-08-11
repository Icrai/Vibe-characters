import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { RelationshipEditor } from '@/components/RelationshipEditor';
import { RelationshipList } from '@/components/RelationshipList';
import type { Relationship } from '@/data/types';
import { archetypesById, archetypesGroupedBySet, primaryArchetypeOf } from '@/data/selectors';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { useCharacter } from '@/state/useCharacter';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function CharacterDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const character = useCharacter(id);
  const { links, relationships, characters, removeCharacter, removeRelationship } = useProject();
  const { sets, archetypes, relationshipTypes } = useLibrary();
  const [relEditorOpen, setRelEditorOpen] = useState(false);
  const [editingRelationship, setEditingRelationship] = useState<Relationship | null>(null);

  const byId = useMemo(() => archetypesById(archetypes), [archetypes]);
  const primary = character ? primaryArchetypeOf(character.id, links, byId) : null;
  const groups = useMemo(
    () => (character ? archetypesGroupedBySet(character.id, links, archetypes, sets) : []),
    [character, links, archetypes, sets],
  );

  if (!character) {
    return <EmptyState title="Character not found" />;
  }

  const confirmDelete = () => {
    Alert.alert(
      `Delete ${character.name}?`,
      `This permanently deletes ${character.name}, including their archetype tags and relationships.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete character',
          style: 'destructive',
          onPress: () => {
            removeCharacter(character.id);
            router.back();
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: character.name,
          headerRight: () => (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/character/[id]/edit', params: { id: character.id } })
              }
              accessibilityRole="button"
              accessibilityLabel={`Edit ${character.name}`}
              hitSlop={spacing.sm}
            >
              <Text style={styles.headerAction}>Edit</Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.header}>
        {character.portraitUri ? (
          <Image source={{ uri: character.portraitUri }} style={styles.portrait} />
        ) : null}
        <View style={styles.headerText}>
          <Text style={styles.name}>{character.name}</Text>
          {character.aliases.length > 0 ? (
            <Text style={styles.aliases}>also: {character.aliases.join(', ')}</Text>
          ) : null}
          {character.summary ? <Text style={styles.summary}>{character.summary}</Text> : null}
          {primary ? <Chip label={`★ ${primary.name}`} color={primary.defaultColor} /> : null}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Archetypes</Text>
      {groups.length === 0 ? (
        <Text style={styles.emptyLine}>No archetypes tagged. Add some in the editor.</Text>
      ) : (
        groups.map(({ set, entries }) => (
          <View key={set.id} style={styles.archetypeGroup}>
            <Text style={styles.setName}>{set.name}</Text>
            <View style={styles.chips}>
              {entries.map(({ archetype, link }) => (
                <Chip
                  key={archetype.id}
                  label={link.isPrimary ? `★ ${archetype.name}` : archetype.name}
                  color={archetype.defaultColor}
                />
              ))}
            </View>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Notes</Text>
      {character.notes ? (
        <Text style={styles.notes}>{character.notes}</Text>
      ) : (
        <Text style={styles.emptyLine}>No notes yet.</Text>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Relationships</Text>
        <Pressable
          onPress={() => {
            setEditingRelationship(null);
            setRelEditorOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Add relationship for ${character.name}`}
          hitSlop={spacing.sm}
        >
          <Text style={styles.headerAction}>+ Add</Text>
        </Pressable>
      </View>
      <RelationshipList
        characterId={character.id}
        relationships={relationships}
        types={relationshipTypes}
        characters={characters}
        onPressRelationship={(relationship) => {
          const otherId =
            relationship.fromCharacterId === character.id
              ? relationship.toCharacterId
              : relationship.fromCharacterId;
          const otherName = characters.find((c) => c.id === otherId)?.name ?? 'another character';
          Alert.alert('Relationship', `${character.name} · ${otherName}`, [
            {
              text: 'Edit',
              onPress: () => {
                setEditingRelationship(relationship);
                setRelEditorOpen(true);
              },
            },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () =>
                Alert.alert(
                  'Delete relationship?',
                  `This removes the relationship between ${character.name} and ${otherName}.`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete relationship',
                      style: 'destructive',
                      onPress: () => removeRelationship(relationship.id),
                    },
                  ],
                ),
            },
            { text: 'Cancel', style: 'cancel' },
          ]);
        }}
      />

      <RelationshipEditor
        visible={relEditorOpen}
        characterId={character.id}
        existing={editingRelationship}
        onClose={() => {
          setRelEditorOpen(false);
          setEditingRelationship(null);
        }}
      />

      <Pressable
        onPress={confirmDelete}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${character.name}`}
        style={styles.deleteButton}
      >
        <Text style={styles.deleteText}>Delete character</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  headerAction: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md },
  header: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' },
  portrait: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.surface },
  headerText: { flex: 1, gap: spacing.sm, alignItems: 'flex-start' },
  name: { color: colors.text, fontFamily: type.display, fontSize: type.size.xl },
  aliases: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm, fontStyle: 'italic' },
  summary: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  sectionTitle: {
    color: colors.text,
    fontFamily: type.display,
    fontSize: type.size.lg,
    marginTop: spacing.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  archetypeGroup: { gap: spacing.xs },
  setName: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  notes: {
    color: colors.textMuted,
    fontFamily: type.ui,
    fontSize: type.size.md,
    lineHeight: type.notesLineHeight,
  },
  emptyLine: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm },
  deleteButton: {
    marginTop: spacing.xxl,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  deleteText: { color: colors.danger, fontFamily: type.ui, fontSize: type.size.md },
});
