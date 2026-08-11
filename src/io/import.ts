import type { Repos } from '@/data/repos';
import { DuplicateRelationshipError } from '@/data/repos/relationships';
import type { ExportedProject, ExportFile } from '@/io/schema';

export interface ImportPreview {
  projects: {
    title: string;
    characterCount: number;
    relationshipCount: number;
    /** Character names that already exist in the merge target (or any project for create). */
    nameCollisions: string[];
  }[];
  archetypeSetCount: number;
  relationshipTypeCount: number;
}

export interface ImportResult {
  createdProjects: number;
  createdCharacters: number;
  updatedCharacters: number;
  createdRelationships: number;
  skippedRelationships: number;
}

/** Counts and name collisions shown before the user commits to an import. */
export function previewImport(repos: Repos, file: ExportFile, mergeProjectId: string | null): ImportPreview {
  const targetNames = new Set(
    (mergeProjectId
      ? repos.characters.listByProject(mergeProjectId)
      : repos.projects.list().flatMap((p) => repos.characters.listByProject(p.id))
    ).map((c) => c.name.toLowerCase()),
  );
  return {
    projects: file.projects.map((p) => ({
      title: p.title,
      characterCount: p.characters.length,
      relationshipCount: p.relationships.length,
      nameCollisions: p.characters.filter((c) => targetNames.has(c.name.toLowerCase())).map((c) => c.name),
    })),
    archetypeSetCount: file.archetypeSets.length,
    relationshipTypeCount: file.relationshipTypes.length,
  };
}

/** Insert missing archetype sets/archetypes/relationship types, preserving ids. */
function importReferenceData(repos: Repos, file: ExportFile): void {
  const { driver } = repos;
  for (const set of file.archetypeSets) {
    driver.run('INSERT OR IGNORE INTO archetype_sets (id, name, source, built_in) VALUES (?, ?, ?, ?)', [
      set.id,
      set.name,
      set.source,
      set.builtIn ? 1 : 0,
    ]);
    for (const arch of set.archetypes) {
      driver.run(
        `INSERT OR IGNORE INTO archetypes (id, set_id, name, description, keywords, default_color)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [arch.id, set.id, arch.name, arch.description, JSON.stringify(arch.keywords), arch.defaultColor],
      );
    }
  }
  for (const relType of file.relationshipTypes) {
    driver.run(
      'INSERT OR IGNORE INTO relationship_types (id, label, directed, color, built_in) VALUES (?, ?, ?, ?, 0)',
      [relType.id, relType.label, relType.directed ? 1 : 0, relType.color],
    );
  }
}

function importProject(
  repos: Repos,
  project: ExportedProject,
  mergeProjectId: string | null,
  result: ImportResult,
): void {
  let targetId: string;
  if (mergeProjectId) {
    targetId = mergeProjectId;
  } else {
    targetId = repos.projects.create(project.title, project.description).id;
    result.createdProjects += 1;
  }

  // Map exported character ids → local ids (existing on merge, fresh otherwise).
  const idMap = new Map<string, string>();
  for (const character of project.characters) {
    const existing = mergeProjectId ? repos.characters.get(character.id) : null;
    const input = {
      name: character.name,
      aliases: character.aliases,
      summary: character.summary,
      notes: character.notes,
      color: character.color,
    };
    if (existing && existing.projectId === targetId) {
      repos.characters.update(existing.id, input);
      idMap.set(character.id, existing.id);
      result.updatedCharacters += 1;
    } else {
      idMap.set(character.id, repos.characters.create(targetId, input).id);
      result.createdCharacters += 1;
    }
    const localId = idMap.get(character.id);
    if (!localId) continue;
    for (const link of character.archetypes) {
      repos.characters.addArchetype(localId, link.archetypeId, false, link.note);
    }
    const primary = character.archetypes.find((l) => l.isPrimary);
    if (primary) repos.characters.setPrimaryArchetype(localId, primary.archetypeId);
  }

  for (const rel of project.relationships) {
    const fromId = idMap.get(rel.fromCharacterId);
    const toId = idMap.get(rel.toCharacterId);
    if (!fromId || !toId) continue;
    try {
      repos.relationships.create(targetId, {
        fromCharacterId: fromId,
        toCharacterId: toId,
        typeId: rel.typeId,
        strength: rel.strength,
        notes: rel.notes,
      });
      result.createdRelationships += 1;
    } catch (error) {
      if (error instanceof DuplicateRelationshipError) result.skippedRelationships += 1;
      else throw error;
    }
  }

  const positions = project.positions
    .map((p) => {
      const characterId = idMap.get(p.characterId);
      return characterId
        ? { projectId: targetId, characterId, x: p.x, y: p.y, pinned: p.pinned }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
  if (positions.length > 0) repos.positions.saveAll(positions);
}

/**
 * Apply a validated import. mergeProjectId merges the file's single project
 * into an existing project; null creates new projects. Existing data is
 * never silently overwritten: merge updates only characters whose exported
 * id matches a character already in the target project.
 */
export function applyImport(repos: Repos, file: ExportFile, mergeProjectId: string | null): ImportResult {
  if (mergeProjectId && file.projects.length !== 1) {
    throw new Error('Merging is only possible for files containing a single project.');
  }
  const result: ImportResult = {
    createdProjects: 0,
    createdCharacters: 0,
    updatedCharacters: 0,
    createdRelationships: 0,
    skippedRelationships: 0,
  };
  importReferenceData(repos, file);
  for (const project of file.projects) importProject(repos, project, mergeProjectId, result);
  return result;
}
