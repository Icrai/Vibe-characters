import type { SqlDriver } from '@/db/driver';
import { migrations } from '@/db/migrations';

interface UserVersionRow {
  user_version: number;
}

export function getSchemaVersion(db: SqlDriver): number {
  const row = db.get<UserVersionRow>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Bring the database up to the latest schema version. Each pending migration
 * runs in its own transaction and bumps PRAGMA user_version on success.
 */
export function migrate(db: SqlDriver): void {
  const current = getSchemaVersion(db);
  for (const migration of migrations) {
    if (migration.version <= current) continue;
    db.transaction(() => {
      migration.up(db);
      db.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
