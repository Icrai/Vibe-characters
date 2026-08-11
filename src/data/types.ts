/** Domain types mirrored 1:1 by the SQLite schema (src/db/migrations). */

export interface Project {
  id: string;
  title: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
}

export interface Character {
  id: string;
  projectId: string;
  name: string;
  aliases: string[];
  /** One-line summary. */
  summary: string;
  /** Long markdown-ish text. */
  notes: string;
  /** Optional color override. */
  color: string | null;
  /** Optional local image URI. */
  portraitUri: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface ArchetypeSet {
  id: string;
  name: string;
  /** Attribution string. */
  source: string;
  builtIn: boolean;
}

export interface Archetype {
  id: string;
  setId: string;
  name: string;
  description: string;
  keywords: string[];
  defaultColor: string;
}

export interface CharacterArchetype {
  characterId: string;
  archetypeId: string;
  isPrimary: boolean;
  /** Why this archetype fits (optional). */
  note: string;
}

export interface RelationshipType {
  id: string;
  label: string;
  directed: boolean;
  color: string;
  builtIn: boolean;
}

export interface Relationship {
  id: string;
  projectId: string;
  fromCharacterId: string;
  toCharacterId: string;
  typeId: string;
  /** 1–5. */
  strength: number;
  notes: string;
  createdAt: number;
}

export interface NodePosition {
  projectId: string;
  characterId: string;
  x: number;
  y: number;
  pinned: boolean;
}
