/**
 * Versioned JSON export format. Bump EXPORT_SCHEMA_VERSION and add an
 * upgrade step in src/io/migrations.ts when this shape changes.
 */

export const EXPORT_SCHEMA_VERSION = 1;
export const EXPORT_APP_ID = 'character-forge';

export interface ExportedArchetype {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  defaultColor: string;
}

export interface ExportedArchetypeSet {
  id: string;
  name: string;
  source: string;
  builtIn: boolean;
  archetypes: ExportedArchetype[];
}

export interface ExportedRelationshipType {
  id: string;
  label: string;
  directed: boolean;
  color: string;
}

export interface ExportedCharacterArchetype {
  archetypeId: string;
  isPrimary: boolean;
  note: string;
}

export interface ExportedCharacter {
  id: string;
  name: string;
  aliases: string[];
  summary: string;
  notes: string;
  color: string | null;
  archetypes: ExportedCharacterArchetype[];
}

export interface ExportedRelationship {
  fromCharacterId: string;
  toCharacterId: string;
  typeId: string;
  strength: number;
  notes: string;
}

export interface ExportedPosition {
  characterId: string;
  x: number;
  y: number;
  pinned: boolean;
}

export interface ExportedProject {
  id: string;
  title: string;
  description: string;
  characters: ExportedCharacter[];
  relationships: ExportedRelationship[];
  positions: ExportedPosition[];
}

export interface ExportFile {
  schemaVersion: number;
  exportedAt: string;
  app: string;
  /** Only the sets/types the exported projects actually reference. */
  archetypeSets: ExportedArchetypeSet[];
  relationshipTypes: ExportedRelationshipType[];
  projects: ExportedProject[];
}
