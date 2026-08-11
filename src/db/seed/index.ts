import type { SqlDriver } from '@/db/driver';
import { seedArchetypeSets, seedColor } from '@/db/seed/archetypeSets';
import { seedRelationshipTypes } from '@/db/seed/relationshipTypes';

/**
 * Insert the built-in archetype sets and relationship types. Idempotent:
 * rows are keyed by fixed ids and inserted with OR IGNORE, so re-running on
 * every app start is safe and restores any missing built-ins.
 */
export function seed(db: SqlDriver): void {
  db.transaction(() => {
    for (const set of seedArchetypeSets) {
      db.run(
        'INSERT OR IGNORE INTO archetype_sets (id, name, source, built_in) VALUES (?, ?, ?, 1)',
        [set.id, set.name, set.source],
      );
      set.archetypes.forEach((arch, i) => {
        db.run(
          `INSERT OR IGNORE INTO archetypes (id, set_id, name, description, keywords, default_color)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [arch.id, set.id, arch.name, arch.description, JSON.stringify(arch.keywords), seedColor(i)],
        );
      });
    }
    for (const rt of seedRelationshipTypes) {
      db.run(
        'INSERT OR IGNORE INTO relationship_types (id, label, directed, color, built_in) VALUES (?, ?, ?, ?, 1)',
        [rt.id, rt.label, rt.directed ? 1 : 0, rt.color],
      );
    }
  });
}
