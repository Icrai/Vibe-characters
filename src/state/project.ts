import { create } from 'zustand';

import type { CharacterInput } from '@/data/repos/characters';
import type { RelationshipInput } from '@/data/repos/relationships';
import type { Character, CharacterArchetype, Project, Relationship } from '@/data/types';
import { getRepos } from '@/db';

/** Everything belonging to the currently open project. */
interface ProjectState {
  project: Project | null;
  characters: Character[];
  /** Archetype links for all characters in the project. */
  links: CharacterArchetype[];
  relationships: Relationship[];
  open: (projectId: string) => void;
  close: () => void;
  refresh: () => void;
  createCharacter: (input: CharacterInput) => Character;
  updateCharacter: (id: string, input: Partial<CharacterInput>) => void;
  removeCharacter: (id: string) => void;
  addArchetype: (characterId: string, archetypeId: string, isPrimary?: boolean, note?: string) => void;
  removeArchetype: (characterId: string, archetypeId: string) => void;
  setPrimaryArchetype: (characterId: string, archetypeId: string | null) => void;
  createRelationship: (input: RelationshipInput) => void;
  updateRelationship: (id: string, fields: Partial<Pick<Relationship, 'strength' | 'notes'>>) => void;
  removeRelationship: (id: string) => void;
}

export const useProject = create<ProjectState>()((set, get) => {
  const reload = (projectId: string) => {
    const repos = getRepos();
    set({
      project: repos.projects.get(projectId),
      characters: repos.characters.listByProject(projectId),
      links: repos.characters.listLinksByProject(projectId),
      relationships: repos.relationships.listByProject(projectId),
    });
  };
  const touchAndReload = () => {
    const id = get().project?.id;
    if (!id) return;
    getRepos().projects.touchUpdated(id);
    reload(id);
  };
  return {
    project: null,
    characters: [],
    links: [],
    relationships: [],
    open: (projectId) => {
      getRepos().projects.touchOpened(projectId);
      reload(projectId);
    },
    close: () => set({ project: null, characters: [], links: [], relationships: [] }),
    refresh: () => {
      const id = get().project?.id;
      if (id) reload(id);
    },
    createCharacter: (input) => {
      const projectId = get().project?.id;
      if (!projectId) throw new Error('no project open');
      const character = getRepos().characters.create(projectId, input);
      touchAndReload();
      return character;
    },
    updateCharacter: (id, input) => {
      getRepos().characters.update(id, input);
      touchAndReload();
    },
    removeCharacter: (id) => {
      getRepos().characters.remove(id);
      touchAndReload();
    },
    addArchetype: (characterId, archetypeId, isPrimary = false, note = '') => {
      getRepos().characters.addArchetype(characterId, archetypeId, isPrimary, note);
      touchAndReload();
    },
    removeArchetype: (characterId, archetypeId) => {
      getRepos().characters.removeArchetype(characterId, archetypeId);
      touchAndReload();
    },
    setPrimaryArchetype: (characterId, archetypeId) => {
      getRepos().characters.setPrimaryArchetype(characterId, archetypeId);
      touchAndReload();
    },
    createRelationship: (input) => {
      const projectId = get().project?.id;
      if (!projectId) throw new Error('no project open');
      getRepos().relationships.create(projectId, input);
      touchAndReload();
    },
    updateRelationship: (id, fields) => {
      getRepos().relationships.update(id, fields);
      touchAndReload();
    },
    removeRelationship: (id) => {
      getRepos().relationships.remove(id);
      touchAndReload();
    },
  };
});
