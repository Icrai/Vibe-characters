import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import type { Archetype, Character } from '@/data/types';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface CharacterRowProps {
  character: Character;
  primaryArchetype: Archetype | null;
  displayColor: string;
  onPress: () => void;
}

export function CharacterRow({ character, primaryArchetype, displayColor, onPress }: CharacterRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open character ${character.name}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.swatch, { backgroundColor: displayColor }]} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {character.name}
        </Text>
        {character.summary ? (
          <Text style={styles.summary} numberOfLines={1}>
            {character.summary}
          </Text>
        ) : null}
      </View>
      {primaryArchetype ? (
        <Chip label={primaryArchetype.name} color={primaryArchetype.defaultColor} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  pressed: {
    backgroundColor: colors.surfaceRaised,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: colors.text,
    fontFamily: type.display,
    fontSize: type.size.md,
  },
  summary: {
    color: colors.textFaint,
    fontFamily: type.ui,
    fontSize: type.size.sm,
  },
});
