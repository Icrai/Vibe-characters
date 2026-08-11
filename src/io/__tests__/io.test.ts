import { createTestRepos, type Repos } from '@/db/__tests__/testDb';
import { buildExport, exportFilename, slugify } from '@/io/export';
import { applyImport, previewImport } from '@/io/import';
import { parseExportFile, ImportValidationError } from '@/io/validate';

function seedProject(repos: Repos) {
  const project = repos.projects.create('Ashes of Eldoria', 'A fantasy epic');
  const mira = repos.characters.create(project.id, {
    name: 'Mira',
    aliases: ['The Grey Fox'],
    summary: 'Retired thief',
    notes: 'Long backstory',
  });
  const bran = repos.characters.create(project.id, { name: 'Bran' });
  repos.characters.addArchetype(mira.id, 'jung-rebel', true, 'fits her arc');
  repos.characters.addArchetype(mira.id, 'propp-hero');
  repos.characters.addArchetype(bran.id, 'journey-mentor', true);
  repos.relationships.create(project.id, {
    fromCharacterId: bran.id,
    toCharacterId: mira.id,
    typeId: 'rel-mentor',
    strength: 4,
    notes: 'taught her everything',
  });
  repos.positions.saveAll([
    { projectId: project.id, characterId: mira.id, x: 10, y: 20, pinned: true },
    { projectId: project.id, characterId: bran.id, x: -30, y: 5, pinned: false },
  ]);
  return { project, mira, bran };
}

describe('export', () => {
  it('includes only referenced sets and types, and is schema-versioned', () => {
    const repos = createTestRepos();
    const { project } = seedProject(repos);
    const file = buildExport(repos, [project.id]);
    expect(file.schemaVersion).toBe(1);
    expect(file.app).toBe('character-forge');
    expect(file.archetypeSets.map((s) => s.id).sort()).toEqual(['set-journey', 'set-jungian', 'set-propp']);
    expect(file.relationshipTypes.map((t) => t.id)).toEqual(['rel-mentor']);
    expect(file.projects[0]?.characters).toHaveLength(2);
    expect(file.projects[0]?.positions).toHaveLength(2);
  });

  it('produces slugged filenames', () => {
    expect(slugify('Ashes of Eldoria!')).toBe('ashes-of-eldoria');
    expect(exportFilename('Ashes of Eldoria', new Date(2026, 7, 11))).toBe('ashes-of-eldoria-20260811.json');
  });
});

describe('validation', () => {
  it('round-trips a valid file through JSON', () => {
    const repos = createTestRepos();
    seedProject(repos);
    const text = JSON.stringify(buildExport(repos));
    const parsed = parseExportFile(text);
    expect(parsed.projects).toHaveLength(1);
  });

  it('rejects malformed files with a message naming the field', () => {
    expect(() => parseExportFile('not json')).toThrow('not valid JSON');
    expect(() => parseExportFile('{}')).toThrow('file.schemaVersion is missing');
    expect(() => parseExportFile('{"schemaVersion":99}')).toThrow(/schemaVersion 99/);
    expect(() =>
      parseExportFile(
        JSON.stringify({ schemaVersion: 1, app: 'character-forge', projects: [{ id: 'p', title: 42 }] }),
      ),
    ).toThrow('file.projects[0].title must be a string');
    expect(() =>
      parseExportFile(JSON.stringify({ schemaVersion: 1, app: 'other-app', projects: [] })),
    ).toThrow(/not a Character Forge export/);
  });

  it('rejects dangling references', () => {
    const repos = createTestRepos();
    const { project } = seedProject(repos);
    const file = buildExport(repos, [project.id]);
    const broken = { ...file, relationshipTypes: [] };
    expect(() => parseExportFile(JSON.stringify(broken))).toThrow(/typeId refers to a relationship type/);
  });
});

describe('import', () => {
  it('recreates an identical cast and graph on a fresh install (wipe + re-import)', () => {
    const source = createTestRepos();
    const { project } = seedProject(source);
    const text = JSON.stringify(buildExport(source, [project.id]));

    const fresh = createTestRepos(); // fresh database = post-wipe state
    const file = parseExportFile(text);
    const result = applyImport(fresh, file, null);

    expect(result).toMatchObject({ createdProjects: 1, createdCharacters: 2, createdRelationships: 1 });
    const imported = fresh.projects.list().find((p) => p.title === 'Ashes of Eldoria');
    expect(imported).toBeDefined();
    const characters = fresh.characters.listByProject(imported!.id);
    expect(characters.map((c) => c.name).sort()).toEqual(['Bran', 'Mira']);

    const mira = characters.find((c) => c.name === 'Mira')!;
    expect(mira.aliases).toEqual(['The Grey Fox']);
    const miraLinks = fresh.characters.listLinks(mira.id);
    expect(miraLinks).toHaveLength(2);
    expect(miraLinks.find((l) => l.isPrimary)?.archetypeId).toBe('jung-rebel');
    expect(miraLinks.find((l) => l.isPrimary)?.note).toBe('fits her arc');

    const rels = fresh.relationships.listByProject(imported!.id);
    expect(rels).toHaveLength(1);
    expect(rels[0]).toMatchObject({ typeId: 'rel-mentor', strength: 4 });

    const positions = fresh.positions.listByProject(imported!.id);
    expect(positions).toHaveLength(2);
    expect(positions.find((p) => p.characterId === mira.id)).toMatchObject({ x: 10, y: 20, pinned: true });
  });

  it('imports user-defined sets and types missing from the target install', () => {
    const source = createTestRepos();
    const { project, mira, bran } = seedProject(source);
    const customSet = source.archetypes.createSet('My Set', 'me');
    const custom = source.archetypes.createArchetype(customSet.id, { name: 'Wanderer', defaultColor: '#a6e3a1' });
    source.characters.addArchetype(mira.id, custom.id);
    const customType = source.relationships.createType('owes a debt to', true, '#f9e2af');
    source.relationships.create(project.id, { fromCharacterId: mira.id, toCharacterId: bran.id, typeId: customType.id });

    const fresh = createTestRepos();
    applyImport(fresh, parseExportFile(JSON.stringify(buildExport(source, [project.id]))), null);

    expect(fresh.archetypes.listSets().some((s) => s.name === 'My Set')).toBe(true);
    expect(fresh.relationships.listTypes().some((t) => t.label === 'owes a debt to')).toBe(true);
  });

  it('merge updates id-matched characters and skips duplicate relationships', () => {
    const repos = createTestRepos();
    const { project } = seedProject(repos);
    const file = parseExportFile(JSON.stringify(buildExport(repos, [project.id])));

    const result = applyImport(repos, file, project.id);
    expect(result.updatedCharacters).toBe(2);
    expect(result.createdCharacters).toBe(0);
    expect(result.skippedRelationships).toBe(1);
    expect(repos.characters.listByProject(project.id)).toHaveLength(2);
    expect(repos.relationships.listByProject(project.id)).toHaveLength(1);
  });

  it('previews counts and name collisions', () => {
    const repos = createTestRepos();
    const { project } = seedProject(repos);
    const file = parseExportFile(JSON.stringify(buildExport(repos, [project.id])));
    const preview = previewImport(repos, file, project.id);
    expect(preview.projects[0]).toMatchObject({ characterCount: 2, relationshipCount: 1 });
    expect(preview.projects[0]?.nameCollisions.sort()).toEqual(['Bran', 'Mira']);
  });

  it('never merges a multi-project file', () => {
    const repos = createTestRepos();
    seedProject(repos);
    const p2 = repos.projects.create('Second');
    repos.characters.create(p2.id, { name: 'Solo' });
    const file = parseExportFile(JSON.stringify(buildExport(repos)));
    expect(() => applyImport(repos, file, 'any-id')).toThrow(/single project/);
  });
});

describe('ImportValidationError', () => {
  it('is the error type surfaced for bad files', () => {
    try {
      parseExportFile('[]');
      fail('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ImportValidationError);
    }
  });
});
