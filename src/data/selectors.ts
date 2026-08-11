import type { Archetype, ArchetypeSet, Character, CharacterArchetype } from '@/data/types';
import { colors } from '@/theme/tokens';

export function archetypesById(archetypes: Archetype[]): Map<string, Archetype> {
  return new Map(archetypes.map((a) => [a.id, a]));
}

export function primaryArchetypeOf(
  characterId: string,
  links: CharacterArchetype[],
  archetypes: Map<string, Archetype>,
): Archetype | null {
  const link = links.find((l) => l.characterId === characterId && l.isPrimary);
  return link ? (archetypes.get(link.archetypeId) ?? null) : null;
}

/** Node/display color: explicit override → primary archetype color → neutral. */
export function colorForCharacter(
  character: Character,
  links: CharacterArchetype[],
  archetypes: Map<string, Archetype>,
): string {
  if (character.color) return character.color;
  return primaryArchetypeOf(character.id, links, archetypes)?.defaultColor ?? colors.nodeNeutral;
}

/** Archetypes of one character, grouped by set, primary first within each set. */
export function archetypesGroupedBySet(
  characterId: string,
  links: CharacterArchetype[],
  archetypes: Archetype[],
  sets: ArchetypeSet[],
): { set: ArchetypeSet; entries: { archetype: Archetype; link: CharacterArchetype }[] }[] {
  const mine = links.filter((l) => l.characterId === characterId);
  const byId = archetypesById(archetypes);
  const groups: { set: ArchetypeSet; entries: { archetype: Archetype; link: CharacterArchetype }[] }[] =
    [];
  for (const set of sets) {
    const entries = mine
      .map((link) => ({ link, archetype: byId.get(link.archetypeId) }))
      .filter((e): e is { link: CharacterArchetype; archetype: Archetype } => !!e.archetype)
      .filter((e) => e.archetype.setId === set.id)
      .sort((a, b) => Number(b.link.isPrimary) - Number(a.link.isPrimary));
    if (entries.length > 0) groups.push({ set, entries });
  }
  return groups;
}
