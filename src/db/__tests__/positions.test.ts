import { createTestRepos } from '@/db/__tests__/testDb';

describe('positions + kv repos', () => {
  it('upserts and pins node positions', () => {
    const repos = createTestRepos();
    const p = repos.projects.create('Test');
    const c = repos.characters.create(p.id, { name: 'Mira' });

    repos.positions.saveAll([{ projectId: p.id, characterId: c.id, x: 10, y: 20, pinned: false }]);
    repos.positions.saveAll([{ projectId: p.id, characterId: c.id, x: 30, y: 40, pinned: false }]);

    let positions = repos.positions.listByProject(p.id);
    expect(positions).toHaveLength(1);
    expect(positions[0]).toMatchObject({ x: 30, y: 40, pinned: false });

    repos.positions.setPinned(p.id, c.id, true);
    positions = repos.positions.listByProject(p.id);
    expect(positions[0]?.pinned).toBe(true);

    repos.positions.clearForProject(p.id, true);
    expect(repos.positions.listByProject(p.id)).toHaveLength(1);
    repos.positions.clearForProject(p.id, false);
    expect(repos.positions.listByProject(p.id)).toHaveLength(0);
  });

  it('kv storage round-trips values', () => {
    const repos = createTestRepos();
    expect(repos.kv.getItem('session')).toBeNull();
    repos.kv.setItem('session', '{"lastProjectId":"abc"}');
    expect(repos.kv.getItem('session')).toBe('{"lastProjectId":"abc"}');
    repos.kv.setItem('session', '{"lastProjectId":"def"}');
    expect(repos.kv.getItem('session')).toBe('{"lastProjectId":"def"}');
    repos.kv.removeItem('session');
    expect(repos.kv.getItem('session')).toBeNull();
  });
});
