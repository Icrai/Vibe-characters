import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip } from '@/components/Chip';
import type { Character, Relationship } from '@/data/types';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface RelationshipEditorProps {
  visible: boolean;
  /** The character this editor was opened from. */
  characterId: string;
  /** When set, edits strength/notes of an existing relationship. */
  existing: Relationship | null;
  onClose: () => void;
}

export function RelationshipEditor({ visible, characterId, existing, onClose }: RelationshipEditorProps) {
  const { characters, createRelationship, updateRelationship } = useProject();
  const { relationshipTypes } = useLibrary();

  const [query, setQuery] = useState('');
  const [otherId, setOtherId] = useState<string | null>(null);
  const [typeId, setTypeId] = useState<string | null>(null);
  const [outgoing, setOutgoing] = useState(true);
  const [strength, setStrength] = useState(3);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setOtherId(null);
    setTypeId(null);
    setOutgoing(true);
    setStrength(existing?.strength ?? 3);
    setNotes(existing?.notes ?? '');
  }, [visible, existing]);

  const isEdit = existing !== null;
  const effectiveOtherId = isEdit
    ? existing.fromCharacterId === characterId
      ? existing.toCharacterId
      : existing.fromCharacterId
    : otherId;
  const effectiveTypeId = isEdit ? existing.typeId : typeId;

  const me = characters.find((c) => c.id === characterId);
  const selectedType = relationshipTypes.find((t) => t.id === effectiveTypeId) ?? null;

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return characters
      .filter((c) => c.id !== characterId)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.aliases.some((a) => a.toLowerCase().includes(q)));
  }, [characters, characterId, query]);

  const close = () => onClose();

  const save = () => {
    if (isEdit) {
      updateRelationship(existing.id, { strength, notes });
      close();
      return;
    }
    if (!effectiveOtherId || !effectiveTypeId) {
      Alert.alert('Incomplete', 'Pick a character and a relationship type.');
      return;
    }
    try {
      createRelationship({
        fromCharacterId: outgoing ? characterId : effectiveOtherId,
        toCharacterId: outgoing ? effectiveOtherId : characterId,
        typeId: effectiveTypeId,
        strength,
        notes,
      });
      close();
    } catch (error) {
      Alert.alert('Could not add relationship', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const other = characters.find((c) => c.id === effectiveOtherId) ?? null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{isEdit ? 'Edit relationship' : 'Add relationship'}</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close relationship editor">
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>

        {isEdit || other ? (
          <SentencePreview
            me={me}
            other={other}
            typeLabel={selectedType?.label ?? '…'}
            directed={selectedType?.directed ?? false}
            outgoing={isEdit ? existing.fromCharacterId === characterId : outgoing}
            onSwap={
              !isEdit && selectedType?.directed
                ? () => setOutgoing((o) => !o)
                : undefined
            }
          />
        ) : null}

        {!isEdit ? (
          <>
            <Text style={styles.label}>With</Text>
            {other ? (
              <View style={styles.chips}>
                <Chip label={other.name} selected onPress={() => setOtherId(null)} />
              </View>
            ) : (
              <>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search characters"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                  accessibilityLabel="Search characters"
                />
                <FlatList
                  data={candidates}
                  keyExtractor={(c) => c.id}
                  style={styles.candidateList}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => setOtherId(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${item.name}`}
                      style={({ pressed }) => [styles.candidate, pressed && styles.candidatePressed]}
                    >
                      <Text style={styles.candidateName}>{item.name}</Text>
                    </Pressable>
                  )}
                  ListEmptyComponent={<Text style={styles.emptyLine}>No other characters in this project.</Text>}
                />
              </>
            )}

            <Text style={styles.label}>Type</Text>
            <View style={styles.chips}>
              {relationshipTypes.map((t) => (
                <Chip
                  key={t.id}
                  label={t.directed ? `${t.label} →` : t.label}
                  color={t.color}
                  selected={typeId === t.id}
                  onPress={() => setTypeId(typeId === t.id ? null : t.id)}
                />
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.label}>Strength</Text>
        <View style={styles.strengthRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => setStrength(n)}
              accessibilityRole="button"
              accessibilityLabel={`Strength ${n} of 5`}
              hitSlop={spacing.xs}
            >
              <Text style={[styles.strengthDot, n <= strength && styles.strengthActive]}>●</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="What binds or divides them?"
          placeholderTextColor={colors.textFaint}
          style={[styles.input, styles.notesInput]}
          multiline
          textAlignVertical="top"
          accessibilityLabel="Relationship notes"
        />

        <Pressable onPress={save} accessibilityRole="button" accessibilityLabel="Save relationship" style={styles.saveButton}>
          <Text style={styles.saveText}>{isEdit ? 'Save changes' : 'Add relationship'}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function SentencePreview({
  me,
  other,
  typeLabel,
  directed,
  outgoing,
  onSwap,
}: {
  me: Character | undefined;
  other: Character | null;
  typeLabel: string;
  directed: boolean;
  outgoing: boolean;
  onSwap?: () => void;
}) {
  const left = directed && !outgoing ? other?.name : me?.name;
  const right = directed && !outgoing ? me?.name : other?.name;
  return (
    <Pressable
      onPress={onSwap}
      disabled={!onSwap}
      accessibilityRole={onSwap ? 'button' : 'text'}
      accessibilityLabel={onSwap ? 'Swap direction' : undefined}
      style={styles.preview}
    >
      <Text style={styles.previewText}>
        <Text style={styles.previewName}>{left ?? '…'}</Text> {typeLabel}{' '}
        <Text style={styles.previewName}>{right ?? '…'}</Text>
        {onSwap ? '  ⇄' : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { color: colors.text, fontFamily: type.display, fontSize: type.size.xl },
  cancel: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  label: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm, marginTop: spacing.md },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: type.ui,
    fontSize: type.size.md,
  },
  notesInput: { minHeight: 80, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  candidateList: { maxHeight: 200, flexGrow: 0 },
  candidate: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    marginBottom: spacing.xs,
  },
  candidatePressed: { backgroundColor: colors.surfaceRaised },
  candidateName: { color: colors.text, fontFamily: type.ui, fontSize: type.size.md },
  emptyLine: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm, padding: spacing.sm },
  preview: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  previewText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md, textAlign: 'center' },
  previewName: { color: colors.text, fontFamily: type.display },
  strengthRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xs },
  strengthDot: { color: colors.border, fontSize: type.size.lg },
  strengthActive: { color: colors.accent },
  saveButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveText: { color: colors.backgroundDeep, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
});
