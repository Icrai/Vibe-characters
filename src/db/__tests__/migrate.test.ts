import { getSchemaVersion, migrate } from '@/db/migrate';
import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import { createNodeDriver } from '@/db/__tests__/testDb';

describe('migrations runner', () => {
  it('brings a fresh database to the current schema version', () => {
    const db = createNodeDriver();
    expect(getSchemaVersion(db)).toBe(0);
    migrate(db);
    expect(getSchemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('creates all expected tables', () => {
    const db = createNodeDriver();
    migrate(db);
    const tables = db
      .all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .map((r) => r.name);
    expect(tables).toEqual(
      expect.arrayContaining([
        'projects',
        'characters',
        'archetype_sets',
        'archetypes',
        'character_archetypes',
        'relationship_types',
        'relationships',
        'node_positions',
        'kv',
      ]),
    );
  });

  it('is idempotent', () => {
    const db = createNodeDriver();
    migrate(db);
    expect(() => migrate(db)).not.toThrow();
    expect(getSchemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION);
  });
});
