import { create } from 'zustand';

import type { ArchetypeInput } from '@/data/repos/archetypes';
import type { Archetype, ArchetypeSet, RelationshipType } from '@/data/types';
import { getRepos } from '@/db';

/** Global reference data: archetype sets/archetypes and relationship types. */
interface LibraryState {
  sets: ArchetypeSet[];
  archetypes: Archetype[];
  relationshipTypes: RelationshipType[];
  refresh: () => void;
  createSet: (name: string, source?: string) => ArchetypeSet;
  updateSet: (id: string, fields: Partial<Pick<ArchetypeSet, 'name' | 'source'>>) => void;
  removeSet: (id: string) => void;
  cloneSet: (id: string, newName?: string) => ArchetypeSet;
  createArchetype: (setId: string, input: ArchetypeInput) => void;
  updateArchetype: (id: string, input: Partial<ArchetypeInput>) => void;
  removeArchetype: (id: string) => void;
  archetypeUsageCount: (id: string) => number;
  createRelationshipType: (label: string, directed: boolean, color: string) => RelationshipType;
  updateRelationshipType: (
    id: string,
    fields: Partial<Pick<RelationshipType, 'label' | 'color'>>,
  ) => void;
  removeRelationshipType: (id: string) => void;
  relationshipTypeUsageCount: (id: string) => number;
}

export const useLibrary = create<LibraryState>()((set) => {
  const reload = () => {
    const { archetypes, relationships } = getRepos();
    set({
      sets: archetypes.listSets(),
      archetypes: archetypes.listArchetypes(),
      relationshipTypes: relationships.listTypes(),
    });
  };
  return {
    sets: [],
    archetypes: [],
    relationshipTypes: [],
    refresh: reload,
    createSet: (name, source = '') => {
      const created = getRepos().archetypes.createSet(name, source);
      reload();
      return created;
    },
    updateSet: (id, fields) => {
      getRepos().archetypes.updateSet(id, fields);
      reload();
    },
    removeSet: (id) => {
      getRepos().archetypes.removeSet(id);
      reload();
    },
    cloneSet: (id, newName) => {
      const created = getRepos().archetypes.cloneSet(id, newName);
      reload();
      return created;
    },
    createArchetype: (setId, input) => {
      getRepos().archetypes.createArchetype(setId, input);
      reload();
    },
    updateArchetype: (id, input) => {
      getRepos().archetypes.updateArchetype(id, input);
      reload();
    },
    removeArchetype: (id) => {
      getRepos().archetypes.removeArchetype(id);
      reload();
    },
    archetypeUsageCount: (id) => getRepos().archetypes.usageCount(id),
    createRelationshipType: (label, directed, color) => {
      const created = getRepos().relationships.createType(label, directed, color);
      reload();
      return created;
    },
    updateRelationshipType: (id, fields) => {
      getRepos().relationships.updateType(id, fields);
      reload();
    },
    removeRelationshipType: (id) => {
      getRepos().relationships.removeType(id);
      reload();
    },
    relationshipTypeUsageCount: (id) => getRepos().relationships.typeUsageCount(id),
  };
});
