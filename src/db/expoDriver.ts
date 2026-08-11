import type { SQLiteDatabase } from 'expo-sqlite';

import type { SqlDriver, SqlParam } from '@/db/driver';

/** SqlDriver backed by expo-sqlite's synchronous API. */
export function createExpoDriver(db: SQLiteDatabase): SqlDriver {
  return {
    exec(sql) {
      db.execSync(sql);
    },
    run(sql, params: SqlParam[] = []) {
      const result = db.runSync(sql, params);
      return { changes: result.changes };
    },
    all<T extends object>(sql: string, params: SqlParam[] = []) {
      return db.getAllSync<T>(sql, params);
    },
    get<T extends object>(sql: string, params: SqlParam[] = []) {
      return db.getFirstSync<T>(sql, params);
    },
    transaction(fn) {
      db.withTransactionSync(fn);
    },
  };
}
