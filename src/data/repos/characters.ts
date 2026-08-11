import type { SqlDriver } from '@/db/driver';
import { newId } from '@/data/id';
import type { Character, CharacterArchetype } from '@/data/types';

interface CharacterRow {
  id: string;
  project_id: string;
  name: string;
  aliases: string;
  summary: string;
  notes: string;
  color: string | null;
  portrait_uri: string | null;
  created_at: number;
  updated_at: number;
}

interface LinkRow {
  character_id: string;
  archetype_id: string;
  is_primary: number;
  note: string;
}

const toCharacter = (r: CharacterRow): Character => ({
  id: r.id,
  projectId: r.project_id,
  name: r.name,
  aliases: JSON.parse(r.aliases) as string[],
  summary: r.summary,
  notes: r.notes,
  color: r.color,
  portraitUri: r.portrait_uri,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toLink = (r: LinkRow): CharacterArchetype => ({
  characterId: r.character_id,
  archetypeId: r.archetype_id,
  isPrimary: r.is_primary === 1,
  note: r.note,
});

export interface CharacterInput {
  name: string;
  aliases?: string[];
  summary?: string;
  notes?: string;
  color?: string | null;
  portraitUri?: string | null;
}

export function createCharactersRepo(db: SqlDriver) {
  return {
    listByProject(projectId: string): Character[] {
      return db
        .all<CharacterRow>(
          'SELECT * FROM characters WHERE project_id = ? ORDER BY name COLLATE NOCASE',
          [projectId],
        )
        .map(toCharacter);
    },

    get(id: string): Character | null {
      const row = db.get<CharacterRow>('SELECT * FROM characters WHERE id = ?', [id]);
      return row ? toCharacter(row) : null;
    },

    create(projectId: string, input: CharacterInput): Character {
      const now = Date.now();
      const id = newId();
      db.run(
        `INSERT INTO characters
           (id, project_id, name, aliases, summary, notes, color, portrait_uri, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          projectId,
          input.name,
          JSON.stringify(input.aliases ?? []),
          input.summary ?? '',
          input.notes ?? '',
          input.color ?? null,
          input.portraitUri ?? null,
          now,
          now,
        ],
      );
      const created = this.get(id);
      if (!created) throw new Error('character insert failed');
      return created;
    },

    update(id: string, input: Partial<CharacterInput>): void {
      const current = this.get(id);
      if (!current) return;
      db.run(
        `UPDATE characters SET
           name = ?, aliases = ?, summary = ?, notes = ?, color = ?, portrait_uri = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.name ?? current.name,
          JSON.stringify(input.aliases ?? current.aliases),
          input.summary ?? current.summary,
          input.notes ?? current.notes,
          input.color === undefined ? current.color : input.color,
          input.portraitUri === undefined ? current.portraitUri : input.portraitUri,
          Date.now(),
          id,
        ],
      );
    },

    /** Cascades to archetype links, relationships, and node positions. */
    remove(id: string): void {
      db.run('DELETE FROM characters WHERE id = ?', [id]);
    },

    // — archetype links —

    listLinksByProject(projectId: string): CharacterArchetype[] {
      return db
        .all<LinkRow>(
          `SELECT ca.* FROM character_archetypes ca
           JOIN characters c ON c.id = ca.character_id
           WHERE c.project_id = ?`,
          [projectId],
        )
        .map(toLink);
    },

    listLinks(characterId: string): CharacterArchetype[] {
      return db
        .all<LinkRow>('SELECT * FROM character_archetypes WHERE character_id = ?', [characterId])
        .map(toLink);
    },

    addArchetype(characterId: string, archetypeId: string, isPrimary = false, note = ''): void {
      db.transaction(() => {
        if (isPrimary) {
          db.run('UPDATE character_archetypes SET is_primary = 0 WHERE character_id = ?', [
            characterId,
          ]);
        }
        db.run(
          `INSERT INTO character_archetypes (character_id, archetype_id, is_primary, note)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(character_id, archetype_id)
           DO UPDATE SET is_primary = excluded.is_primary, note = excluded.note`,
          [characterId, archetypeId, isPrimary ? 1 : 0, note],
        );
      });
    },

    removeArchetype(characterId: string, archetypeId: string): void {
      db.run('DELETE FROM character_archetypes WHERE character_id = ? AND archetype_id = ?', [
        characterId,
        archetypeId,
      ]);
    },

    /** Make exactly this archetype primary (or none, if archetypeId is null). */
    setPrimaryArchetype(characterId: string, archetypeId: string | null): void {
      db.transaction(() => {
        db.run('UPDATE character_archetypes SET is_primary = 0 WHERE character_id = ?', [
          characterId,
        ]);
        if (archetypeId !== null) {
          db.run(
            'UPDATE character_archetypes SET is_primary = 1 WHERE character_id = ? AND archetype_id = ?',
            [characterId, archetypeId],
          );
        }
      });
    },
  };
}

export type CharactersRepo = ReturnType<typeof createCharactersRepo>;
