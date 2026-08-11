import { DuplicateRelationshipError } from '@/data/repos/relationships';
import { createTestRepos, type Repos } from '@/db/__tests__/testDb';

function setup(): { repos: Repos; projectId: string; a: string; b: string } {
  const repos = createTestRepos();
  const p = repos.projects.create('Test');
  const a = repos.characters.create(p.id, { name: 'Aveline' }).id;
  const b = repos.characters.create(p.id, { name: 'Brann' }).id;
  return { repos, projectId: p.id, a, b };
}

describe('relationships repo', () => {
  it('creates a relationship and clamps strength to 1–5', () => {
    const { repos, projectId, a, b } = setup();
    const rel = repos.relationships.create(projectId, {
      fromCharacterId: a,
      toCharacterId: b,
      typeId: 'rel-mentor',
      strength: 9,
    });
    expect(rel.strength).toBe(5);
    expect(repos.relationships.listByProject(projectId)).toHaveLength(1);
  });

  it('rejects exact duplicates', () => {
    const { repos, projectId, a, b } = setup();
    const input = { fromCharacterId: a, toCharacterId: b, typeId: 'rel-mentor' };
    repos.relationships.create(projectId, input);
    expect(() => repos.relationships.create(projectId, input)).toThrow(DuplicateRelationshipError);
  });

  it('treats A→B and B→A as the same edge for undirected types', () => {
    const { repos, projectId, a, b } = setup();
    repos.relationships.create(projectId, {
      fromCharacterId: b,
      toCharacterId: a,
      typeId: 'rel-rival',
    });
    expect(() =>
      repos.relationships.create(projectId, {
        fromCharacterId: a,
        toCharacterId: b,
        typeId: 'rel-rival',
      }),
    ).toThrow(DuplicateRelationshipError);
  });

  it('allows both directions independently for directed types', () => {
    const { repos, projectId, a, b } = setup();
    repos.relationships.create(projectId, { fromCharacterId: a, toCharacterId: b, typeId: 'rel-mentor' });
    repos.relationships.create(projectId, { fromCharacterId: b, toCharacterId: a, typeId: 'rel-mentor' });
    expect(repos.relationships.listByProject(projectId)).toHaveLength(2);
  });

  it('rejects self-relationships', () => {
    const { repos, projectId, a } = setup();
    expect(() =>
      repos.relationships.create(projectId, {
        fromCharacterId: a,
        toCharacterId: a,
        typeId: 'rel-friend',
      }),
    ).toThrow(/themselves/);
  });

  it('lists relationships touching a character', () => {
    const { repos, projectId, a, b } = setup();
    repos.relationships.create(projectId, { fromCharacterId: a, toCharacterId: b, typeId: 'rel-mentor' });
    expect(repos.relationships.listForCharacter(a)).toHaveLength(1);
    expect(repos.relationships.listForCharacter(b)).toHaveLength(1);
  });

  it('deleting a character removes its relationships', () => {
    const { repos, projectId, a, b } = setup();
    repos.relationships.create(projectId, { fromCharacterId: a, toCharacterId: b, typeId: 'rel-ally' });
    repos.characters.remove(a);
    expect(repos.relationships.listByProject(projectId)).toHaveLength(0);
  });

  it('user relationship types can be created and removed with their edges', () => {
    const { repos, projectId, a, b } = setup();
    const t = repos.relationships.createType('owes a debt to', true, '#f9e2af');
    repos.relationships.create(projectId, { fromCharacterId: a, toCharacterId: b, typeId: t.id });
    expect(repos.relationships.typeUsageCount(t.id)).toBe(1);

    repos.relationships.removeType(t.id);
    expect(repos.relationships.listByProject(projectId)).toHaveLength(0);
    expect(repos.relationships.listTypes().some((x) => x.id === t.id)).toBe(false);
  });
});
