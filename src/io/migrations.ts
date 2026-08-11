import { EXPORT_SCHEMA_VERSION } from '@/io/schema';

/**
 * Upgrade an export file (already parsed, not yet validated) from its
 * declared schemaVersion to the current one. v1 is the only version today;
 * when v2 arrives, add a step `1: (raw) => ({ ...transformed, schemaVersion: 2 })`.
 */
const upgrades: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {};

export class UnsupportedSchemaError extends Error {
  constructor(version: unknown) {
    super(
      `This file has schemaVersion ${String(version)}, but this app understands versions 1–${EXPORT_SCHEMA_VERSION}. Update the app to import it.`,
    );
  }
}

export function migrateExport(raw: Record<string, unknown>): Record<string, unknown> {
  const version = raw.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new UnsupportedSchemaError(version);
  }
  if (version > EXPORT_SCHEMA_VERSION) throw new UnsupportedSchemaError(version);
  let current = raw;
  for (let v = version; v < EXPORT_SCHEMA_VERSION; v += 1) {
    const step = upgrades[v];
    if (!step) throw new UnsupportedSchemaError(version);
    current = step(current);
  }
  return current;
}
