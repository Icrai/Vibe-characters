import { seedArchetypeSets } from '@/db/seed/archetypeSets';
import { seed } from '@/db/seed';
import { createNodeDriver, createTestRepos } from '@/db/__tests__/testDb';
import { migrate } from '@/db/migrate';

describe('seed data', () => {
  it('ships the four built-in sets with the expected archetype counts', () => {
    const repos = createTestRepos();
    const sets = repos.archetypes.listSets();
    expect(sets).toHaveLength(4);
    expect(sets.every((s) => s.builtIn)).toBe(true);
    expect(sets.every((s) => s.source.length > 0)).toBe(true);

    const countBySet = (id: string) => repos.archetypes.listArchetypesBySet(id).length;
    expect(countBySet('set-jungian')).toBe(12);
    expect(countBySet('set-propp')).toBe(7);
    expect(countBySet('set-journey')).toBe(8);
    expect(countBySet('set-masks')).toBe(4);
  });

  it('gives every archetype a real description and 3–5 keywords', () => {
    for (const set of seedArchetypeSets) {
      for (const arch of set.archetypes) {
        expect(arch.description.length).toBeGreaterThan(40);
        expect(arch.keywords.length).toBeGreaterThanOrEqual(3);
        expect(arch.keywords.length).toBeLessThanOrEqual(5);
      }
    }
  });

  it('keywords and colors survive the database round-trip', () => {
    const repos = createTestRepos();
    const hero = repos.archetypes.listArchetypesBySet('set-jungian').find((a) => a.name === 'Hero');
    expect(hero).toBeDefined();
    expect(hero?.keywords).toEqual(['courage', 'mastery', 'discipline', 'victory']);
    expect(hero?.defaultColor).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('seeds ten built-in relationship types with both directed and undirected kinds', () => {
    const repos = createTestRepos();
    const types = repos.relationships.listTypes();
    expect(types).toHaveLength(10);
    expect(types.some((t) => t.directed)).toBe(true);
    expect(types.some((t) => !t.directed)).toBe(true);
    expect(types.every((t) => t.builtIn)).toBe(true);
  });

  it('is idempotent across repeated runs', () => {
    const db = createNodeDriver();
    migrate(db);
    seed(db);
    seed(db);
    const row = db.get<{ n: number }>('SELECT COUNT(*) AS n FROM archetypes');
    expect(row?.n).toBe(31);
  });
});
