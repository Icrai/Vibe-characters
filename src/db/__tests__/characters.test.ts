import { createTestRepos } from '@/db/__tests__/testDb';

describe('projects + characters repos', () => {
  it('does full project CRUD', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Ashes of Eldoria', 'A fantasy epic');
    expect(repos.projects.list()).toHaveLength(1);

    repos.projects.update(p.id, { title: 'Ashes of Eldoria II' });
    expect(repos.projects.get(p.id)?.title).toBe('Ashes of Eldoria II');

    repos.projects.touchOpened(p.id);
    expect(repos.projects.get(p.id)?.lastOpenedAt).not.toBeNull();

    repos.projects.remove(p.id);
    expect(repos.projects.list()).toHaveLength(0);
  });

  it('round-trips characters including aliases', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, {
      name: 'Mira',
      aliases: ['The Grey Fox', 'Miraveth'],
      summary: 'A thief with a conscience',
      notes: 'Long backstory…',
    });
    const fetched = repos.characters.get(c.id);
    expect(fetched?.aliases).toEqual(['The Grey Fox', 'Miraveth']);
    expect(fetched?.color).toBeNull();

    repos.characters.update(c.id, { color: '#89b4fa', summary: 'Retired thief' });
    const updated = repos.characters.get(c.id);
    expect(updated?.color).toBe('#89b4fa');
    expect(updated?.summary).toBe('Retired thief');
    expect(updated?.aliases).toEqual(['The Grey Fox', 'Miraveth']);
  });

  it('deleting a project cascades to its characters', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    repos.characters.create(p.id, { name: 'Mira' });
    repos.projects.remove(p.id);
    expect(repos.characters.listByProject(p.id)).toHaveLength(0);
  });

  it('enforces at most one primary archetype per character', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });

    repos.characters.addArchetype(c.id, 'jung-hero', true, 'reluctant hero');
    repos.characters.addArchetype(c.id, 'propp-hero', true);

    const links = repos.characters.listLinks(c.id);
    expect(links).toHaveLength(2);
    expect(links.filter((l) => l.isPrimary)).toHaveLength(1);
    expect(links.find((l) => l.isPrimary)?.archetypeId).toBe('propp-hero');

    repos.characters.setPrimaryArchetype(c.id, 'jung-hero');
    expect(
      repos.characters.listLinks(c.id).find((l) => l.isPrimary)?.archetypeId,
    ).toBe('jung-hero');

    repos.characters.setPrimaryArchetype(c.id, null);
    expect(repos.characters.listLinks(c.id).some((l) => l.isPrimary)).toBe(false);
  });

  it('supports archetypes from multiple sets simultaneously', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });
    repos.characters.addArchetype(c.id, 'jung-rebel');
    repos.characters.addArchetype(c.id, 'journey-shapeshifter');
    repos.characters.addArchetype(c.id, 'masks-eiron');
    expect(repos.characters.listLinks(c.id)).toHaveLength(3);
  });

  it('deleting a character cleans up its archetype links', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });
    repos.characters.addArchetype(c.id, 'jung-hero');
    repos.characters.remove(c.id);
    expect(repos.archetypes.usageCount('jung-hero')).toBe(0);
  });
});
