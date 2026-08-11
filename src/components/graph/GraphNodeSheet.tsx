import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Character } from '@/data/types';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface GraphNodeSheetProps {
  character: Character;
  pinned: boolean;
  onOpenCharacter: () => void;
  onIsolate: () => void;
  onUnpin: () => void;
  onClose: () => void;
}

/** Bottom sheet shown when a node is tapped. */
export function GraphNodeSheet({
  character,
  pinned,
  onOpenCharacter,
  onIsolate,
  onUnpin,
  onClose,
}: GraphNodeSheetProps) {
  return (
    <View style={styles.sheet}>
      <View style={styles.handle} />
      <Text style={styles.name}>{character.name}</Text>
      {character.summary ? <Text style={styles.summary}>{character.summary}</Text> : null}
      <View style={styles.actions}>
        <Pressable onPress={onOpenCharacter} accessibilityRole="button" style={styles.primaryButton}>
          <Text style={styles.primaryText}>Open character</Text>
        </Pressable>
        <Pressable onPress={onIsolate} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>Isolate</Text>
        </Pressable>
        {pinned ? (
          <Pressable onPress={onUnpin} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>Unpin</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close sheet" style={styles.button}>
          <Text style={styles.buttonText}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
  },
  name: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  summary: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
  },
  primaryText: { color: colors.backgroundDeep, fontFamily: type.ui, fontSize: type.size.sm, fontWeight: '700' },
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
  },
  buttonText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
});
