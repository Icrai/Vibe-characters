import type { SqlDriver } from '@/db/driver';
import { createArchetypesRepo } from '@/data/repos/archetypes';
import { createCharactersRepo } from '@/data/repos/characters';
import { createKvRepo } from '@/data/repos/kv';
import { createPositionsRepo } from '@/data/repos/positions';
import { createProjectsRepo } from '@/data/repos/projects';
import { createRelationshipsRepo } from '@/data/repos/relationships';

export function createRepos(db: SqlDriver) {
  return {
    projects: createProjectsRepo(db),
    characters: createCharactersRepo(db),
    archetypes: createArchetypesRepo(db),
    relationships: createRelationshipsRepo(db),
    positions: createPositionsRepo(db),
    kv: createKvRepo(db),
    driver: db,
  };
}

export type Repos = ReturnType<typeof createRepos>;
