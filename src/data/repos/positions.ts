import type { SqlDriver } from '@/db/driver';
import type { NodePosition } from '@/data/types';

interface PositionRow {
  project_id: string;
  character_id: string;
  x: number;
  y: number;
  pinned: number;
}

const toPosition = (r: PositionRow): NodePosition => ({
  projectId: r.project_id,
  characterId: r.character_id,
  x: r.x,
  y: r.y,
  pinned: r.pinned === 1,
});

export function createPositionsRepo(db: SqlDriver) {
  return {
    listByProject(projectId: string): NodePosition[] {
      return db
        .all<PositionRow>('SELECT * FROM node_positions WHERE project_id = ?', [projectId])
        .map(toPosition);
    },

    /** Upsert settled simulation positions in one transaction. */
    saveAll(positions: NodePosition[]): void {
      db.transaction(() => {
        for (const p of positions) {
          db.run(
            `INSERT INTO node_positions (project_id, character_id, x, y, pinned)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(project_id, character_id)
             DO UPDATE SET x = excluded.x, y = excluded.y, pinned = excluded.pinned`,
            [p.projectId, p.characterId, p.x, p.y, p.pinned ? 1 : 0],
          );
        }
      });
    },

    setPinned(projectId: string, characterId: string, pinned: boolean): void {
      db.run('UPDATE node_positions SET pinned = ? WHERE project_id = ? AND character_id = ?', [
        pinned ? 1 : 0,
        projectId,
        characterId,
      ]);
    },

    /** Forget layout for a project (used by explicit "re-layout"). */
    clearForProject(projectId: string, keepPinned = true): void {
      db.run(
        keepPinned
          ? 'DELETE FROM node_positions WHERE project_id = ? AND pinned = 0'
          : 'DELETE FROM node_positions WHERE project_id = ?',
        [projectId],
      );
    },
  };
}

export type PositionsRepo = ReturnType<typeof createPositionsRepo>;
