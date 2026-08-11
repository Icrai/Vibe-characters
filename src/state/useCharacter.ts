import { useEffect } from 'react';

import type { Character } from '@/data/types';
import { getRepos } from '@/db';
import { useProject } from '@/state/project';

/**
 * Resolve a character by id from the project store, opening its project
 * first if the store is on a different one (e.g. after a deep link).
 */
export function useCharacter(characterId: string | undefined): Character | null {
  const characters = useProject((s) => s.characters);
  const projectId = useProject((s) => s.project?.id);
  const open = useProject((s) => s.open);

  const inStore = characters.some((c) => c.id === characterId);

  useEffect(() => {
    if (!characterId || inStore) return;
    const character = getRepos().characters.get(characterId);
    if (character && character.projectId !== projectId) open(character.projectId);
  }, [characterId, inStore, projectId, open]);

  return characters.find((c) => c.id === characterId) ?? null;
}
