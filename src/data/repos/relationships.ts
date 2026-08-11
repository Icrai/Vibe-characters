import type { SqlDriver } from '@/db/driver';
import { newId } from '@/data/id';
import type { Relationship, RelationshipType } from '@/data/types';

interface TypeRow {
  id: string;
  label: string;
  directed: number;
  color: string;
  built_in: number;
}

interface RelationshipRow {
  id: string;
  project_id: string;
  from_character_id: string;
  to_character_id: string;
  type_id: string;
  strength: number;
  notes: string;
  created_at: number;
}

const toType = (r: TypeRow): RelationshipType => ({
  id: r.id,
  label: r.label,
  directed: r.directed === 1,
  color: r.color,
  builtIn: r.built_in === 1,
});

const toRelationship = (r: RelationshipRow): Relationship => ({
  id: r.id,
  projectId: r.project_id,
  fromCharacterId: r.from_character_id,
  toCharacterId: r.to_character_id,
  typeId: r.type_id,
  strength: r.strength,
  notes: r.notes,
  createdAt: r.created_at,
});

export class DuplicateRelationshipError extends Error {
  constructor() {
    super('This relationship already exists between these two characters.');
  }
}

export interface RelationshipInput {
  fromCharacterId: string;
  toCharacterId: string;
  typeId: string;
  strength?: number;
  notes?: string;
}

export function createRelationshipsRepo(db: SqlDriver) {
  const getTypeRow = (typeId: string): TypeRow => {
    const row = db.get<TypeRow>('SELECT * FROM relationship_types WHERE id = ?', [typeId]);
    if (!row) throw new Error(`relationship type ${typeId} does not exist`);
    return row;
  };

  /** For undirected types A→B and B→A are the same edge: store in canonical order. */
  const canonicalize = (input: RelationshipInput): RelationshipInput => {
    const type = getTypeRow(input.typeId);
    if (type.directed === 1 || input.fromCharacterId <= input.toCharacterId) return input;
    return { ...input, fromCharacterId: input.toCharacterId, toCharacterId: input.fromCharacterId };
  };

  const findExisting = (input: RelationshipInput): RelationshipRow | null =>
    db.get<RelationshipRow>(
      'SELECT * FROM relationships WHERE from_character_id = ? AND to_character_id = ? AND type_id = ?',
      [input.fromCharacterId, input.toCharacterId, input.typeId],
    );

  return {
    listTypes(): RelationshipType[] {
      return db
        .all<TypeRow>('SELECT * FROM relationship_types ORDER BY built_in DESC, label COLLATE NOCASE')
        .map(toType);
    },

    createType(label: string, directed: boolean, color: string): RelationshipType {
      const id = newId();
      db.run('INSERT INTO relationship_types (id, label, directed, color, built_in) VALUES (?, ?, ?, ?, 0)', [
        id,
        label,
        directed ? 1 : 0,
        color,
      ]);
      return { id, label, directed, color, builtIn: false };
    },

    updateType(id: string, fields: Partial<Pick<RelationshipType, 'label' | 'color'>>): void {
      const row = db.get<TypeRow>('SELECT * FROM relationship_types WHERE id = ?', [id]);
      if (!row) return;
      db.run('UPDATE relationship_types SET label = ?, color = ? WHERE id = ?', [
        fields.label ?? row.label,
        fields.color ?? row.color,
        id,
      ]);
    },

    typeUsageCount(typeId: string): number {
      const row = db.get<{ n: number }>('SELECT COUNT(*) AS n FROM relationships WHERE type_id = ?', [
        typeId,
      ]);
      return row?.n ?? 0;
    },

    /** Removing a type deletes the relationships that use it — confirm in UI first. */
    removeType(id: string): void {
      db.transaction(() => {
        db.run('DELETE FROM relationships WHERE type_id = ?', [id]);
        db.run('DELETE FROM relationship_types WHERE id = ?', [id]);
      });
    },

    listByProject(projectId: string): Relationship[] {
      return db
        .all<RelationshipRow>('SELECT * FROM relationships WHERE project_id = ? ORDER BY created_at', [
          projectId,
        ])
        .map(toRelationship);
    },

    listForCharacter(characterId: string): Relationship[] {
      return db
        .all<RelationshipRow>(
          'SELECT * FROM relationships WHERE from_character_id = ? OR to_character_id = ? ORDER BY created_at',
          [characterId, characterId],
        )
        .map(toRelationship);
    },

    create(projectId: string, input: RelationshipInput): Relationship {
      if (input.fromCharacterId === input.toCharacterId) {
        throw new Error('A character cannot have a relationship with themselves.');
      }
      const canonical = canonicalize(input);
      if (findExisting(canonical)) throw new DuplicateRelationshipError();
      const id = newId();
      const now = Date.now();
      const strength = Math.min(5, Math.max(1, canonical.strength ?? 3));
      db.run(
        `INSERT INTO relationships
           (id, project_id, from_character_id, to_character_id, type_id, strength, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          projectId,
          canonical.fromCharacterId,
          canonical.toCharacterId,
          canonical.typeId,
          strength,
          canonical.notes ?? '',
          now,
        ],
      );
      return {
        id,
        projectId,
        fromCharacterId: canonical.fromCharacterId,
        toCharacterId: canonical.toCharacterId,
        typeId: canonical.typeId,
        strength,
        notes: canonical.notes ?? '',
        createdAt: now,
      };
    },

    update(id: string, fields: Partial<Pick<Relationship, 'strength' | 'notes'>>): void {
      const row = db.get<RelationshipRow>('SELECT * FROM relationships WHERE id = ?', [id]);
      if (!row) return;
      const strength = Math.min(5, Math.max(1, fields.strength ?? row.strength));
      db.run('UPDATE relationships SET strength = ?, notes = ? WHERE id = ?', [
        strength,
        fields.notes ?? row.notes,
        id,
      ]);
    },

    remove(id: string): void {
      db.run('DELETE FROM relationships WHERE id = ?', [id]);
    },
  };
}

export type RelationshipsRepo = ReturnType<typeof createRelationshipsRepo>;
