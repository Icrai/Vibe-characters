import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Archetype } from '@/data/types';
import { accentCycle, colors, radius, spacing, type } from '@/theme/tokens';

interface ArchetypeEditorModalProps {
  visible: boolean;
  /** null → creating a new archetype. */
  existing: Archetype | null;
  onSave: (fields: { name: string; description: string; keywords: string[]; defaultColor: string }) => void;
  onClose: () => void;
}

export function ArchetypeEditorModal({ visible, existing, onSave, onClose }: ArchetypeEditorModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [color, setColor] = useState<string>(accentCycle[0]);

  useEffect(() => {
    if (!visible) return;
    setName(existing?.name ?? '');
    setDescription(existing?.description ?? '');
    setKeywords(existing?.keywords.join(', ') ?? '');
    setColor(existing?.defaultColor ?? accentCycle[0]);
  }, [visible, existing]);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      name: trimmed,
      description: description.trim(),
      keywords: keywords
        .split(',')
        .map((k) => k.trim())
        .filter((k) => k.length > 0),
      defaultColor: color,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.cardWrap} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.title}>{existing ? 'Edit archetype' : 'New archetype'}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              accessibilityLabel="Archetype name"
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="One or two sentences on who this is in a story"
              placeholderTextColor={colors.textFaint}
              style={[styles.input, styles.multiline]}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Archetype description"
            />
            <TextInput
              value={keywords}
              onChangeText={setKeywords}
              placeholder="Keywords (comma-separated)"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              accessibilityLabel="Keywords, comma separated"
            />
            <View style={styles.palette}>
              {accentCycle.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  accessibilityRole="button"
                  accessibilityLabel={`Color ${c}`}
                  style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchSelected]}
                />
              ))}
            </View>
            <View style={styles.actions}>
              <Pressable onPress={onClose} accessibilityRole="button" style={styles.button}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={save} accessibilityRole="button" style={styles.button}>
                <Text style={styles.confirmText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim },
  scroll: { flex: 1 },
  cardWrap: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  title: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  input: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: type.ui,
    fontSize: type.size.md,
  },
  multiline: { minHeight: 80, lineHeight: 22 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  swatchSelected: { borderWidth: 3, borderColor: colors.text },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.lg },
  button: { paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
  cancelText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  confirmText: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
});
