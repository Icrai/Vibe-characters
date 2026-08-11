import type { SqlDriver } from '@/db/driver';

/** v1 — full initial schema. */
export function up(db: SqlDriver): void {
  db.exec(`
    CREATE TABLE projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_opened_at INTEGER
    );

    CREATE TABLE characters (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      aliases TEXT NOT NULL DEFAULT '[]',
      summary TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      color TEXT,
      portrait_uri TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX idx_characters_project ON characters(project_id);

    CREATE TABLE archetype_sets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT '',
      built_in INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE archetypes (
      id TEXT PRIMARY KEY,
      set_id TEXT NOT NULL REFERENCES archetype_sets(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      keywords TEXT NOT NULL DEFAULT '[]',
      default_color TEXT NOT NULL
    );
    CREATE INDEX idx_archetypes_set ON archetypes(set_id);

    CREATE TABLE character_archetypes (
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      archetype_id TEXT NOT NULL REFERENCES archetypes(id) ON DELETE CASCADE,
      is_primary INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (character_id, archetype_id)
    );
    CREATE UNIQUE INDEX idx_one_primary_per_character
      ON character_archetypes(character_id) WHERE is_primary = 1;

    CREATE TABLE relationship_types (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      directed INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL,
      built_in INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE relationships (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      from_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      to_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      type_id TEXT NOT NULL REFERENCES relationship_types(id),
      strength INTEGER NOT NULL DEFAULT 3 CHECK (strength BETWEEN 1 AND 5),
      notes TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX idx_relationships_project ON relationships(project_id);
    CREATE UNIQUE INDEX idx_relationship_no_duplicates
      ON relationships(from_character_id, to_character_id, type_id);

    CREATE TABLE node_positions (
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      x REAL NOT NULL,
      y REAL NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (project_id, character_id)
    );

    CREATE TABLE kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}
