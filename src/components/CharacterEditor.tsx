import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ArchetypePicker } from '@/components/ArchetypePicker';
import { Chip } from '@/components/Chip';
import { PortraitPicker } from '@/components/PortraitPicker';
import { RelationshipEditor } from '@/components/RelationshipEditor';
import { archetypesById } from '@/data/selectors';
import type { Character } from '@/data/types';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface CharacterEditorProps {
  /** null → creating a new character in the open project. */
  character: Character | null;
}

export function CharacterEditor({ character }: CharacterEditorProps) {
  const router = useRouter();
  const { links, createCharacter, updateCharacter, addArchetype, removeArchetype, setPrimaryArchetype } =
    useProject();
  const { sets, archetypes } = useLibrary();

  const myLinks = useMemo(
    () => links.filter((l) => l.characterId === character?.id),
    [links, character?.id],
  );

  const [name, setName] = useState(character?.name ?? '');
  const [aliases, setAliases] = useState(character?.aliases.join(', ') ?? '');
  const [summary, setSummary] = useState(character?.summary ?? '');
  const [notes, setNotes] = useState(character?.notes ?? '');
  const [portraitUri, setPortraitUri] = useState(character?.portraitUri ?? null);
  const [selectedIds, setSelectedIds] = useState(() => new Set(myLinks.map((l) => l.archetypeId)));
  const [primaryId, setPrimaryId] = useState<string | null>(
    () => myLinks.find((l) => l.isPrimary)?.archetypeId ?? null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [relEditorOpen, setRelEditorOpen] = useState(false);

  const byId = useMemo(() => archetypesById(archetypes), [archetypes]);
  const selectedChips = useMemo(
    () => [...selectedIds].map((id) => byId.get(id)).filter((a) => a !== undefined),
    [selectedIds, byId],
  );

  const toggleArchetype = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setPrimaryId((p) => (p === id ? null : p));
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Name required', 'Give the character a name before saving.');
      return;
    }
    const input = {
      name: trimmed,
      aliases: aliases
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0),
      summary: summary.trim(),
      notes,
      portraitUri,
    };

    let characterId: string;
    if (character) {
      updateCharacter(character.id, input);
      characterId = character.id;
    } else {
      characterId = createCharacter(input).id;
    }

    const before = new Set(myLinks.map((l) => l.archetypeId));
    for (const id of selectedIds) {
      if (!before.has(id)) addArchetype(characterId, id);
    }
    for (const id of before) {
      if (!selectedIds.has(id)) removeArchetype(characterId, id);
    }
    setPrimaryArchetype(characterId, primaryId);

    if (character) {
      router.back();
    } else {
      router.replace({ pathname: '/character/[id]', params: { id: characterId } });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <PortraitPicker uri={portraitUri} onChange={setPortraitUri} />
        <View style={styles.topFields}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor={colors.textFaint}
            style={[styles.input, styles.nameInput]}
            accessibilityLabel="Character name"
          />
          <TextInput
            value={aliases}
            onChangeText={setAliases}
            placeholder="Aliases (comma-separated)"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            accessibilityLabel="Aliases, comma separated"
          />
        </View>
      </View>

      <TextInput
        value={summary}
        onChangeText={setSummary}
        placeholder="One-line summary"
        placeholderTextColor={colors.textFaint}
        style={styles.input}
        accessibilityLabel="One-line summary"
      />

      <Text style={styles.label}>Archetypes</Text>
      <View style={styles.chips}>
        {selectedChips.map((a) => (
          <Chip
            key={a.id}
            label={primaryId === a.id ? `★ ${a.name}` : a.name}
            color={a.defaultColor}
            onPress={() => setPickerOpen(true)}
          />
        ))}
        <Chip label={selectedChips.length > 0 ? 'edit…' : 'add archetypes…'} onPress={() => setPickerOpen(true)} />
      </View>

      <Text style={styles.label}>Notes</Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="Backstory, voice, contradictions…"
        placeholderTextColor={colors.textFaint}
        style={[styles.input, styles.notesInput]}
        multiline
        textAlignVertical="top"
        accessibilityLabel="Notes"
      />

      {character ? (
        <>
          <Text style={styles.label}>Relationships</Text>
          <View style={styles.chips}>
            <Chip label="+ quick-add relationship" onPress={() => setRelEditorOpen(true)} />
          </View>
        </>
      ) : null}

      <View style={styles.actions}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={save}
          accessibilityRole="button"
          accessibilityLabel="Save character"
          style={styles.saveButton}
        >
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      {character ? (
        <RelationshipEditor
          visible={relEditorOpen}
          characterId={character.id}
          existing={null}
          onClose={() => setRelEditorOpen(false)}
        />
      ) : null}

      <ArchetypePicker
        visible={pickerOpen}
        sets={sets}
        archetypes={archetypes}
        selectedIds={selectedIds}
        primaryId={primaryId}
        onToggle={toggleArchetype}
        onSetPrimary={setPrimaryId}
        onClose={() => setPickerOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  topRow: { flexDirection: 'row', gap: spacing.lg },
  topFields: { flex: 1, gap: spacing.md },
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
  nameInput: { fontFamily: type.display, fontSize: type.size.lg },
  notesInput: { minHeight: 160, lineHeight: type.notesLineHeight },
  label: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm, marginTop: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
  cancelButton: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  cancelText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  saveText: { color: colors.backgroundDeep, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
});
