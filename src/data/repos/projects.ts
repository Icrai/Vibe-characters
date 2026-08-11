import type { SqlDriver } from '@/db/driver';
import { newId } from '@/data/id';
import type { Project } from '@/data/types';

interface ProjectRow {
  id: string;
  title: string;
  description: string;
  created_at: number;
  updated_at: number;
  last_opened_at: number | null;
}

const toProject = (r: ProjectRow): Project => ({
  id: r.id,
  title: r.title,
  description: r.description,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  lastOpenedAt: r.last_opened_at,
});

export function createProjectsRepo(db: SqlDriver) {
  return {
    list(): Project[] {
      return db
        .all<ProjectRow>('SELECT * FROM projects ORDER BY updated_at DESC')
        .map(toProject);
    },

    get(id: string): Project | null {
      const row = db.get<ProjectRow>('SELECT * FROM projects WHERE id = ?', [id]);
      return row ? toProject(row) : null;
    },

    create(title: string, description = ''): Project {
      const now = Date.now();
      const id = newId();
      db.run(
        'INSERT INTO projects (id, title, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [id, title, description, now, now],
      );
      return { id, title, description, createdAt: now, updatedAt: now, lastOpenedAt: null };
    },

    update(id: string, fields: Partial<Pick<Project, 'title' | 'description'>>): void {
      const current = db.get<ProjectRow>('SELECT * FROM projects WHERE id = ?', [id]);
      if (!current) return;
      db.run('UPDATE projects SET title = ?, description = ?, updated_at = ? WHERE id = ?', [
        fields.title ?? current.title,
        fields.description ?? current.description,
        Date.now(),
        id,
      ]);
    },

    /** Record that the project was opened (drives the last-opened badge). */
    touchOpened(id: string): void {
      db.run('UPDATE projects SET last_opened_at = ? WHERE id = ?', [Date.now(), id]);
    },

    /** Bump updated_at, e.g. when contained data changes. */
    touchUpdated(id: string): void {
      db.run('UPDATE projects SET updated_at = ? WHERE id = ?', [Date.now(), id]);
    },

    /** Cascades to characters, relationships, and node positions. */
    remove(id: string): void {
      db.run('DELETE FROM projects WHERE id = ?', [id]);
    },
  };
}

export type ProjectsRepo = ReturnType<typeof createProjectsRepo>;
