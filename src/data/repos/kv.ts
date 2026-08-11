import type { SqlDriver } from '@/db/driver';

/**
 * Simple key-value table used as the storage backend for Zustand's persist
 * middleware (UI preferences only — relational data lives in real tables).
 */
export function createKvRepo(db: SqlDriver) {
  return {
    getItem(key: string): string | null {
      const row = db.get<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
      return row?.value ?? null;
    },

    setItem(key: string, value: string): void {
      db.run(
        'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value],
      );
    },

    removeItem(key: string): void {
      db.run('DELETE FROM kv WHERE key = ?', [key]);
    },
  };
}

export type KvRepo = ReturnType<typeof createKvRepo>;
