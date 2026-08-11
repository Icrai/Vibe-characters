import type { SqlDriver } from '@/db/driver';
import * as m001 from '@/db/migrations/001_initial';

export interface Migration {
  /** Target PRAGMA user_version after this migration runs. */
  version: number;
  up: (db: SqlDriver) => void;
}

/**
 * Ordered list of schema migrations. To evolve the schema (including for
 * future JSON schemaVersion support), append a new entry — never edit an
 * existing one.
 */
export const migrations: Migration[] = [{ version: 1, up: m001.up }];

export const CURRENT_SCHEMA_VERSION = migrations[migrations.length - 1]?.version ?? 0;
