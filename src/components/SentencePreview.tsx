import { Pressable, StyleSheet, Text } from 'react-native';

import type { Character } from '@/data/types';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface SentencePreviewProps {
  me: Character | undefined;
  other: Character | null;
  typeLabel: string;
  directed: boolean;
  outgoing: boolean;
  /** When set, tapping the sentence swaps the direction. */
  onSwap?: () => void;
}

/** Live "Aveline mentor of Brann" sentence in the relationship editor. */
export function SentencePreview({ me, other, typeLabel, directed, outgoing, onSwap }: SentencePreviewProps) {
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
  preview: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  previewText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.md, textAlign: 'center' },
  previewName: { color: colors.text, fontFamily: type.display },
});
