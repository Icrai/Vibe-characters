import { DatabaseSync } from 'node:sqlite';

import { createRepos, type Repos } from '@/data/repos';
import type { SqlDriver, SqlParam } from '@/db/driver';
import { migrate } from '@/db/migrate';
import { seed } from '@/db/seed';

export type { Repos };

/**
 * SqlDriver backed by node:sqlite, so unit tests exercise the exact SQL the
 * app runs on-device, against real SQLite, with no native module involved.
 */
export function createNodeDriver(): SqlDriver {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  return {
    exec(sql) {
      db.exec(sql);
    },
    run(sql, params: SqlParam[] = []) {
      const result = db.prepare(sql).run(...params);
      return { changes: Number(result.changes) };
    },
    all<T extends object>(sql: string, params: SqlParam[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    get<T extends object>(sql: string, params: SqlParam[] = []) {
      return (db.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    transaction(fn) {
      db.exec('BEGIN');
      try {
        fn();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

/** Fresh in-memory database, migrated and seeded, wrapped in repositories. */
export function createTestRepos(): Repos {
  const driver = createNodeDriver();
  migrate(driver);
  seed(driver);
  return createRepos(driver);
}
