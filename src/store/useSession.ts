import { create } from 'zustand';
import { IS_DEMO } from '@/config/variant';

/**
 * Login state for this app session. NOT saved to storage on purpose:
 * every cold start begins locked.
 */
interface SessionState {
  unlocked: boolean;
  username: string | null;
  unlock: (username: string) => void;
  lock: () => void;
}

export const useSession = create<SessionState>()(set => ({
  // demo build has no login
  unlocked: IS_DEMO,
  username: IS_DEMO ? 'demo' : null,
  unlock: username => set({ unlocked: true, username }),
  lock: () => set({ unlocked: false }),
}));
