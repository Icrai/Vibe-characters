import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { getRepos } from '@/db';

/** Zustand persist storage backed by the SQLite kv table. */
const kvStorage: StateStorage = {
  getItem: (name) => getRepos().kv.getItem(name),
  setItem: (name, value) => getRepos().kv.setItem(name, value),
  removeItem: (name) => getRepos().kv.removeItem(name),
};

interface SessionState {
  /** Project most recently opened (drives the last-opened badge and quick resume). */
  lastProjectId: string | null;
  /** Skip layout animation and jump to settled positions. */
  reducedMotion: boolean;
  setLastProject: (id: string | null) => void;
  setReducedMotion: (value: boolean) => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      lastProjectId: null,
      reducedMotion: false,
      setLastProject: (id) => set({ lastProjectId: id }),
      setReducedMotion: (value) => set({ reducedMotion: value }),
    }),
    { name: 'session', storage: createJSONStorage(() => kvStorage) },
  ),
);
