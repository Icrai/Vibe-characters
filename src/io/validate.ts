import { migrateExport, UnsupportedSchemaError } from '@/io/migrations';
import type {
  ExportedArchetypeSet,
  ExportedCharacter,
  ExportedProject,
  ExportedRelationship,
  ExportFile,
} from '@/io/schema';

/** Validation failure with a human-readable message naming the offending field. */
export class ImportValidationError extends Error {}

type Raw = Record<string, unknown>;

const fail = (message: string): never => {
  throw new ImportValidationError(message);
};

const asObject = (v: unknown, path: string): Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Raw)
    : fail(`${path} must be an object`);

const asArray = (v: unknown, path: string): unknown[] =>
  Array.isArray(v) ? v : fail(`${path} must be an array`);

const asString = (v: unknown, path: string): string =>
  typeof v === 'string' ? v : fail(`${path} must be a string`);

const asBoolean = (v: unknown, path: string): boolean =>
  typeof v === 'boolean' ? v : fail(`${path} must be true or false`);

const asNumber = (v: unknown, path: string): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fail(`${path} must be a number`);

const asStringOrNull = (v: unknown, path: string): string | null =>
  v === null || v === undefined ? null : asString(v, path);

const asStringArray = (v: unknown, path: string): string[] =>
  asArray(v, path).map((item, i) => asString(item, `${path}[${i}]`));

function validateCharacter(v: unknown, path: string): ExportedCharacter {
  const o = asObject(v, path);
  return {
    id: asString(o.id, `${path}.id`),
    name: asString(o.name, `${path}.name`),
    aliases: asStringArray(o.aliases ?? [], `${path}.aliases`),
    summary: asString(o.summary ?? '', `${path}.summary`),
    notes: asString(o.notes ?? '', `${path}.notes`),
    color: asStringOrNull(o.color, `${path}.color`),
    archetypes: asArray(o.archetypes ?? [], `${path}.archetypes`).map((link, i) => {
      const l = asObject(link, `${path}.archetypes[${i}]`);
      return {
        archetypeId: asString(l.archetypeId, `${path}.archetypes[${i}].archetypeId`),
        isPrimary: asBoolean(l.isPrimary ?? false, `${path}.archetypes[${i}].isPrimary`),
        note: asString(l.note ?? '', `${path}.archetypes[${i}].note`),
      };
    }),
  };
}

function validateRelationship(v: unknown, path: string, characterIds: Set<string>): ExportedRelationship {
  const o = asObject(v, path);
  const rel = {
    fromCharacterId: asString(o.fromCharacterId, `${path}.fromCharacterId`),
    toCharacterId: asString(o.toCharacterId, `${path}.toCharacterId`),
    typeId: asString(o.typeId, `${path}.typeId`),
    strength: asNumber(o.strength ?? 3, `${path}.strength`),
    notes: asString(o.notes ?? '', `${path}.notes`),
  };
  if (rel.strength < 1 || rel.strength > 5) fail(`${path}.strength must be between 1 and 5`);
  if (!characterIds.has(rel.fromCharacterId))
    fail(`${path}.fromCharacterId refers to a character that is not in the file`);
  if (!characterIds.has(rel.toCharacterId))
    fail(`${path}.toCharacterId refers to a character that is not in the file`);
  return rel;
}

function validateProject(v: unknown, path: string, typeIds: Set<string>): ExportedProject {
  const o = asObject(v, path);
  const characters = asArray(o.characters ?? [], `${path}.characters`).map((c, i) =>
    validateCharacter(c, `${path}.characters[${i}]`),
  );
  const characterIds = new Set(characters.map((c) => c.id));
  const relationships = asArray(o.relationships ?? [], `${path}.relationships`).map((r, i) => {
    const rel = validateRelationship(r, `${path}.relationships[${i}]`, characterIds);
    if (!typeIds.has(rel.typeId))
      fail(`${path}.relationships[${i}].typeId refers to a relationship type that is not in the file`);
    return rel;
  });
  const positions = asArray(o.positions ?? [], `${path}.positions`).map((p, i) => {
    const pos = asObject(p, `${path}.positions[${i}]`);
    return {
      characterId: asString(pos.characterId, `${path}.positions[${i}].characterId`),
      x: asNumber(pos.x, `${path}.positions[${i}].x`),
      y: asNumber(pos.y, `${path}.positions[${i}].y`),
      pinned: asBoolean(pos.pinned ?? false, `${path}.positions[${i}].pinned`),
    };
  });
  return {
    id: asString(o.id, `${path}.id`),
    title: asString(o.title, `${path}.title`),
    description: asString(o.description ?? '', `${path}.description`),
    characters,
    relationships,
    positions,
  };
}

function validateSet(v: unknown, path: string): ExportedArchetypeSet {
  const o = asObject(v, path);
  return {
    id: asString(o.id, `${path}.id`),
    name: asString(o.name, `${path}.name`),
    source: asString(o.source ?? '', `${path}.source`),
    builtIn: asBoolean(o.builtIn ?? false, `${path}.builtIn`),
    archetypes: asArray(o.archetypes ?? [], `${path}.archetypes`).map((a, i) => {
      const arch = asObject(a, `${path}.archetypes[${i}]`);
      return {
        id: asString(arch.id, `${path}.archetypes[${i}].id`),
        name: asString(arch.name, `${path}.archetypes[${i}].name`),
        description: asString(arch.description ?? '', `${path}.archetypes[${i}].description`),
        keywords: asStringArray(arch.keywords ?? [], `${path}.archetypes[${i}].keywords`),
        defaultColor: asString(arch.defaultColor, `${path}.archetypes[${i}].defaultColor`),
      };
    }),
  };
}

/**
 * Parse + migrate + validate raw JSON text into an ExportFile.
 * Throws ImportValidationError (or UnsupportedSchemaError) with a specific,
 * human-readable message — never a stack trace shown to the user.
 */
export function parseExportFile(text: string): ExportFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ImportValidationError('The file is not valid JSON.');
  }
  const rawObject = asObject(parsed, 'file');
  if (rawObject.schemaVersion === undefined) fail('file.schemaVersion is missing');
  const raw = migrateExport(rawObject);

  const app = asString(raw.app ?? '', 'file.app');
  if (app !== 'character-forge') fail(`file.app is "${app}" — this is not a Character Forge export`);

  const archetypeSets = asArray(raw.archetypeSets ?? [], 'file.archetypeSets').map((s, i) =>
    validateSet(s, `file.archetypeSets[${i}]`),
  );
  const relationshipTypes = asArray(raw.relationshipTypes ?? [], 'file.relationshipTypes').map((t, i) => {
    const o = asObject(t, `file.relationshipTypes[${i}]`);
    return {
      id: asString(o.id, `file.relationshipTypes[${i}].id`),
      label: asString(o.label, `file.relationshipTypes[${i}].label`),
      directed: asBoolean(o.directed ?? false, `file.relationshipTypes[${i}].directed`),
      color: asString(o.color, `file.relationshipTypes[${i}].color`),
    };
  });
  const typeIds = new Set(relationshipTypes.map((t) => t.id));
  const archetypeIds = new Set(archetypeSets.flatMap((s) => s.archetypes.map((a) => a.id)));

  const projects = asArray(raw.projects ?? [], 'file.projects').map((p, i) =>
    validateProject(p, `file.projects[${i}]`, typeIds),
  );
  if (projects.length === 0) fail('file.projects is empty — nothing to import');
  projects.forEach((project, pi) => {
    project.characters.forEach((character, ci) => {
      character.archetypes.forEach((link, li) => {
        if (!archetypeIds.has(link.archetypeId)) {
          fail(
            `file.projects[${pi}].characters[${ci}].archetypes[${li}].archetypeId refers to an archetype that is not in the file`,
          );
        }
      });
    });
  });

  return {
    schemaVersion: asNumber(raw.schemaVersion, 'file.schemaVersion'),
    exportedAt: asString(raw.exportedAt ?? '', 'file.exportedAt'),
    app,
    archetypeSets,
    relationshipTypes,
    projects,
  };
}

export { UnsupportedSchemaError };
