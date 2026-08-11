import type { Repos } from '@/data/repos';
import {
  EXPORT_APP_ID,
  EXPORT_SCHEMA_VERSION,
  type ExportedProject,
  type ExportFile,
} from '@/io/schema';

/**
 * Build a self-contained export of the given projects (all when omitted):
 * includes only the archetype sets and relationship types they reference.
 */
export function buildExport(repos: Repos, projectIds?: string[]): ExportFile {
  const projects = repos.projects.list().filter((p) => !projectIds || projectIds.includes(p.id));

  const usedArchetypeIds = new Set<string>();
  const usedTypeIds = new Set<string>();

  const exportedProjects: ExportedProject[] = projects.map((project) => {
    const characters = repos.characters.listByProject(project.id);
    const links = repos.characters.listLinksByProject(project.id);
    const relationships = repos.relationships.listByProject(project.id);
    const positions = repos.positions.listByProject(project.id);

    for (const link of links) usedArchetypeIds.add(link.archetypeId);
    for (const rel of relationships) usedTypeIds.add(rel.typeId);

    return {
      id: project.id,
      title: project.title,
      description: project.description,
      characters: characters.map((c) => ({
        id: c.id,
        name: c.name,
        aliases: c.aliases,
        summary: c.summary,
        notes: c.notes,
        color: c.color,
        archetypes: links
          .filter((l) => l.characterId === c.id)
          .map((l) => ({ archetypeId: l.archetypeId, isPrimary: l.isPrimary, note: l.note })),
      })),
      relationships: relationships.map((r) => ({
        fromCharacterId: r.fromCharacterId,
        toCharacterId: r.toCharacterId,
        typeId: r.typeId,
        strength: r.strength,
        notes: r.notes,
      })),
      positions: positions.map((p) => ({
        characterId: p.characterId,
        x: p.x,
        y: p.y,
        pinned: p.pinned,
      })),
    };
  });

  const allArchetypes = repos.archetypes.listArchetypes();
  const referencedSetIds = new Set(
    allArchetypes.filter((a) => usedArchetypeIds.has(a.id)).map((a) => a.setId),
  );
  const archetypeSets = repos.archetypes
    .listSets()
    .filter((s) => referencedSetIds.has(s.id))
    .map((s) => ({
      id: s.id,
      name: s.name,
      source: s.source,
      builtIn: s.builtIn,
      archetypes: allArchetypes
        .filter((a) => a.setId === s.id)
        .map((a) => ({
          id: a.id,
          name: a.name,
          description: a.description,
          keywords: a.keywords,
          defaultColor: a.defaultColor,
        })),
    }));

  const relationshipTypes = repos.relationships
    .listTypes()
    .filter((t) => usedTypeIds.has(t.id))
    .map((t) => ({ id: t.id, label: t.label, directed: t.directed, color: t.color }));

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: EXPORT_APP_ID,
    archetypeSets,
    relationshipTypes,
    projects: exportedProjects,
  };
}

export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
  return slug || 'project';
}

export function exportFilename(title: string, now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${slugify(title)}-${y}${m}${d}.json`;
}
