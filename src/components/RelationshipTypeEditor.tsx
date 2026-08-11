import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import type { RelationshipType } from '@/data/types';
import { accentCycle, colors, radius, spacing, type } from '@/theme/tokens';

interface RelationshipTypeEditorProps {
  visible: boolean;
  /** null → creating a new type. Directedness is fixed after creation. */
  existing: RelationshipType | null;
  onSave: (fields: { label: string; directed: boolean; color: string }) => void;
  onClose: () => void;
}

export function RelationshipTypeEditor({ visible, existing, onSave, onClose }: RelationshipTypeEditorProps) {
  const [label, setLabel] = useState('');
  const [directed, setDirected] = useState(false);
  const [color, setColor] = useState<string>(accentCycle[0]);

  useEffect(() => {
    if (!visible) return;
    setLabel(existing?.label ?? '');
    setDirected(existing?.directed ?? false);
    setColor(existing?.color ?? accentCycle[0]);
  }, [visible, existing]);

  const save = () => {
    const trimmed = label.trim();
    if (!trimmed) return;
    onSave({ label: trimmed, directed, color });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{existing ? 'Edit relationship type' : 'New relationship type'}</Text>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder='Label, e.g. "owes a debt to"'
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            accessibilityLabel="Relationship type label"
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Directed (A → B differs from B → A)</Text>
            <Switch
              value={directed}
              onValueChange={setDirected}
              disabled={existing !== null}
              trackColor={{ true: colors.accent, false: colors.border }}
              accessibilityLabel="Directed relationship"
            />
          </View>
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    alignSelf: 'stretch',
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
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  switchLabel: { flex: 1, color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  swatchSelected: { borderWidth: 3, borderColor: colors.text },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.lg },
  button: { paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
  cancelText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md },
  confirmText: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md, fontWeight: '700' },
});
