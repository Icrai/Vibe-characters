import { create } from 'zustand';

import type { Project } from '@/data/types';
import { getRepos } from '@/db';

interface ProjectsState {
  projects: Project[];
  refresh: () => void;
  create: (title: string, description?: string) => Project;
  rename: (id: string, title: string) => void;
  remove: (id: string) => void;
  touchOpened: (id: string) => void;
}

export const useProjects = create<ProjectsState>()((set) => {
  const reload = () => set({ projects: getRepos().projects.list() });
  return {
    projects: [],
    refresh: reload,
    create: (title, description = '') => {
      const project = getRepos().projects.create(title, description);
      reload();
      return project;
    },
    rename: (id, title) => {
      getRepos().projects.update(id, { title });
      reload();
    },
    remove: (id) => {
      getRepos().projects.remove(id);
      reload();
    },
    touchOpened: (id) => {
      getRepos().projects.touchOpened(id);
      reload();
    },
  };
});
