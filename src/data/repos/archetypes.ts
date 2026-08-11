import type { SqlDriver } from '@/db/driver';
import { newId } from '@/data/id';
import type { Archetype, ArchetypeSet } from '@/data/types';

interface SetRow {
  id: string;
  name: string;
  source: string;
  built_in: number;
}

interface ArchetypeRow {
  id: string;
  set_id: string;
  name: string;
  description: string;
  keywords: string;
  default_color: string;
}

const toSet = (r: SetRow): ArchetypeSet => ({
  id: r.id,
  name: r.name,
  source: r.source,
  builtIn: r.built_in === 1,
});

const toArchetype = (r: ArchetypeRow): Archetype => ({
  id: r.id,
  setId: r.set_id,
  name: r.name,
  description: r.description,
  keywords: JSON.parse(r.keywords) as string[],
  defaultColor: r.default_color,
});

export interface ArchetypeInput {
  name: string;
  description?: string;
  keywords?: string[];
  defaultColor: string;
}

/** Thrown when a write targets a built-in (read-only) set. */
export class BuiltInSetError extends Error {
  constructor() {
    super('Built-in archetype sets are read-only. Clone the set to edit it.');
  }
}

export function createArchetypesRepo(db: SqlDriver) {
  const assertEditable = (setId: string): void => {
    const row = db.get<SetRow>('SELECT * FROM archetype_sets WHERE id = ?', [setId]);
    if (!row) throw new Error(`archetype set ${setId} does not exist`);
    if (row.built_in === 1) throw new BuiltInSetError();
  };

  return {
    listSets(): ArchetypeSet[] {
      return db
        .all<SetRow>('SELECT * FROM archetype_sets ORDER BY built_in DESC, name COLLATE NOCASE')
        .map(toSet);
    },

    getSet(id: string): ArchetypeSet | null {
      const row = db.get<SetRow>('SELECT * FROM archetype_sets WHERE id = ?', [id]);
      return row ? toSet(row) : null;
    },

    listArchetypes(): Archetype[] {
      return db.all<ArchetypeRow>('SELECT * FROM archetypes').map(toArchetype);
    },

    listArchetypesBySet(setId: string): Archetype[] {
      return db
        .all<ArchetypeRow>('SELECT * FROM archetypes WHERE set_id = ?', [setId])
        .map(toArchetype);
    },

    createSet(name: string, source = ''): ArchetypeSet {
      const id = newId();
      db.run('INSERT INTO archetype_sets (id, name, source, built_in) VALUES (?, ?, ?, 0)', [
        id,
        name,
        source,
      ]);
      return { id, name, source, builtIn: false };
    },

    updateSet(id: string, fields: Partial<Pick<ArchetypeSet, 'name' | 'source'>>): void {
      assertEditable(id);
      const current = db.get<SetRow>('SELECT * FROM archetype_sets WHERE id = ?', [id]);
      if (!current) return;
      db.run('UPDATE archetype_sets SET name = ?, source = ? WHERE id = ?', [
        fields.name ?? current.name,
        fields.source ?? current.source,
        id,
      ]);
    },

    /** Deleting a set detaches its archetypes from characters via cascade. */
    removeSet(id: string): void {
      assertEditable(id);
      db.run('DELETE FROM archetype_sets WHERE id = ?', [id]);
    },

    /** Clone any set (built-in or user) into a new editable user-owned set. */
    cloneSet(sourceSetId: string, newName?: string): ArchetypeSet {
      const source = db.get<SetRow>('SELECT * FROM archetype_sets WHERE id = ?', [sourceSetId]);
      if (!source) throw new Error(`archetype set ${sourceSetId} does not exist`);
      const id = newId();
      const name = newName ?? `${source.name} (copy)`;
      db.transaction(() => {
        db.run('INSERT INTO archetype_sets (id, name, source, built_in) VALUES (?, ?, ?, 0)', [
          id,
          name,
          source.source,
        ]);
        for (const arch of db.all<ArchetypeRow>('SELECT * FROM archetypes WHERE set_id = ?', [
          sourceSetId,
        ])) {
          db.run(
            `INSERT INTO archetypes (id, set_id, name, description, keywords, default_color)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [newId(), id, arch.name, arch.description, arch.keywords, arch.default_color],
          );
        }
      });
      return { id, name, source: source.source, builtIn: false };
    },

    createArchetype(setId: string, input: ArchetypeInput): Archetype {
      assertEditable(setId);
      const id = newId();
      db.run(
        `INSERT INTO archetypes (id, set_id, name, description, keywords, default_color)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          id,
          setId,
          input.name,
          input.description ?? '',
          JSON.stringify(input.keywords ?? []),
          input.defaultColor,
        ],
      );
      return {
        id,
        setId,
        name: input.name,
        description: input.description ?? '',
        keywords: input.keywords ?? [],
        defaultColor: input.defaultColor,
      };
    },

    updateArchetype(id: string, input: Partial<ArchetypeInput>): void {
      const row = db.get<ArchetypeRow>('SELECT * FROM archetypes WHERE id = ?', [id]);
      if (!row) return;
      assertEditable(row.set_id);
      db.run(
        'UPDATE archetypes SET name = ?, description = ?, keywords = ?, default_color = ? WHERE id = ?',
        [
          input.name ?? row.name,
          input.description ?? row.description,
          input.keywords ? JSON.stringify(input.keywords) : row.keywords,
          input.defaultColor ?? row.default_color,
          id,
        ],
      );
    },

    /** Number of characters currently tagged with this archetype (for the detach warning). */
    usageCount(archetypeId: string): number {
      const row = db.get<{ n: number }>(
        'SELECT COUNT(*) AS n FROM character_archetypes WHERE archetype_id = ?',
        [archetypeId],
      );
      return row?.n ?? 0;
    },

    /** Delete an archetype; character links are detached by cascade, never orphaned. */
    removeArchetype(id: string): void {
      const row = db.get<ArchetypeRow>('SELECT * FROM archetypes WHERE id = ?', [id]);
      if (!row) return;
      assertEditable(row.set_id);
      db.run('DELETE FROM archetypes WHERE id = ?', [id]);
    },
  };
}

export type ArchetypesRepo = ReturnType<typeof createArchetypesRepo>;
