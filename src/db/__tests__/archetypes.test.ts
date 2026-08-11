import { BuiltInSetError } from '@/data/repos/archetypes';
import { createTestRepos } from '@/db/__tests__/testDb';

describe('archetypes repo', () => {
  it('refuses writes to built-in sets', () => {
    const repos = createTestRepos();
    expect(() => repos.archetypes.updateSet('set-jungian', { name: 'Hacked' })).toThrow(
      BuiltInSetError,
    );
    expect(() => repos.archetypes.removeSet('set-jungian')).toThrow(BuiltInSetError);
    expect(() =>
      repos.archetypes.createArchetype('set-jungian', { name: 'X', defaultColor: '#ffffff' }),
    ).toThrow(BuiltInSetError);
    expect(() => repos.archetypes.updateArchetype('jung-hero', { name: 'X' })).toThrow(
      BuiltInSetError,
    );
    expect(() => repos.archetypes.removeArchetype('jung-hero')).toThrow(BuiltInSetError);
  });

  it('clones a built-in set into an editable copy with fresh ids', () => {
    const repos = createTestRepos();
    const clone = repos.archetypes.cloneSet('set-jungian');
    expect(clone.builtIn).toBe(false);
    expect(clone.name).toBe('Jungian 12 (copy)');

    const cloned = repos.archetypes.listArchetypesBySet(clone.id);
    const originals = repos.archetypes.listArchetypesBySet('set-jungian');
    expect(cloned).toHaveLength(originals.length);
    const originalIds = new Set(originals.map((a) => a.id));
    expect(cloned.every((a) => !originalIds.has(a.id))).toBe(true);

    repos.archetypes.updateArchetype(cloned[0]!.id, { name: 'Renamed' });
    expect(repos.archetypes.listArchetypesBySet(clone.id).some((a) => a.name === 'Renamed')).toBe(
      true,
    );
  });

  it('creates, edits, and deletes archetypes in user sets', () => {
    const repos = createTestRepos();
    const set = repos.archetypes.createSet('My Set', 'me');
    const arch = repos.archetypes.createArchetype(set.id, {
      name: 'Wanderer',
      description: 'Walks between worlds.',
      keywords: ['roads', 'exile'],
      defaultColor: '#a6e3a1',
    });
    repos.archetypes.updateArchetype(arch.id, { keywords: ['roads', 'exile', 'dusk'] });
    const fetched = repos.archetypes.listArchetypesBySet(set.id)[0];
    expect(fetched?.keywords).toEqual(['roads', 'exile', 'dusk']);

    repos.archetypes.removeArchetype(arch.id);
    expect(repos.archetypes.listArchetypesBySet(set.id)).toHaveLength(0);
  });

  it('detaches characters (never orphans them) when an archetype is deleted', () => {
    const repos = createTestRepos();
    const set = repos.archetypes.createSet('My Set');
    const arch = repos.archetypes.createArchetype(set.id, {
      name: 'Wanderer',
      defaultColor: '#a6e3a1',
    });
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });
    repos.characters.addArchetype(c.id, arch.id, true);

    expect(repos.archetypes.usageCount(arch.id)).toBe(1);
    repos.archetypes.removeArchetype(arch.id);

    expect(repos.characters.get(c.id)).not.toBeNull();
    expect(repos.characters.listLinks(c.id)).toHaveLength(0);
  });

  it('deleting a whole user set detaches its archetypes from characters', () => {
    const repos = createTestRepos();
    const clone = repos.archetypes.cloneSet('set-masks');
    const arch = repos.archetypes.listArchetypesBySet(clone.id)[0]!;
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });
    repos.characters.addArchetype(c.id, arch.id);

    repos.archetypes.removeSet(clone.id);
    expect(repos.characters.listLinks(c.id)).toHaveLength(0);
    expect(repos.characters.get(c.id)).not.toBeNull();
  });
});
