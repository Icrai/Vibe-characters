/**
 * Minimal synchronous SQL driver interface.
 *
 * The app implements it with expo-sqlite (src/db/expoDriver.ts); unit tests
 * implement it with node:sqlite, so the whole data layer runs against real
 * SQLite in both environments.
 */

export type SqlParam = string | number | null;

export interface SqlRunResult {
  changes: number;
}

export interface SqlDriver {
  /** Run one or more statements without parameters (DDL, pragmas). */
  exec(sql: string): void;
  /** Run a single parameterized statement. */
  run(sql: string, params?: SqlParam[]): SqlRunResult;
  /** Fetch all rows for a parameterized query. */
  all<T extends object>(sql: string, params?: SqlParam[]): T[];
  /** Fetch the first row, or null. */
  get<T extends object>(sql: string, params?: SqlParam[]): T | null;
  /** Run `fn` inside a transaction; roll back if it throws. */
  transaction(fn: () => void): void;
}
