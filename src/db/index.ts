import { openDatabaseSync } from 'expo-sqlite';

import { createRepos, type Repos } from '@/data/repos';
import { createExpoDriver } from '@/db/expoDriver';
import { migrate } from '@/db/migrate';
import { seed } from '@/db/seed';

export const DB_NAME = 'character-forge.db';

let repos: Repos | null = null;

/** Open (once), migrate, and seed the app database; return the repositories. */
export function getRepos(): Repos {
  if (!repos) {
    const db = openDatabaseSync(DB_NAME);
    const driver = createExpoDriver(db);
    driver.exec('PRAGMA journal_mode = WAL');
    driver.exec('PRAGMA foreign_keys = ON');
    migrate(driver);
    seed(driver);
    repos = createRepos(driver);
  }
  return repos;
}

/**
 * Wipe all data: drop every table's rows, then re-migrate state and re-seed
 * built-ins. Used by Settings → wipe data (after double confirmation).
 */
export function wipeAllData(): void {
  const { driver } = getRepos();
  driver.transaction(() => {
    driver.exec(`
      DELETE FROM relationships;
      DELETE FROM node_positions;
      DELETE FROM character_archetypes;
      DELETE FROM characters;
      DELETE FROM projects;
      DELETE FROM archetypes;
      DELETE FROM archetype_sets;
      DELETE FROM relationship_types;
      DELETE FROM kv;
    `);
  });
  seed(driver);
}
