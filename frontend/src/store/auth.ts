import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Profile, TokenPair } from "../api/types";

/**
 * Global auth state (Zustand). Tokens survive a page reload through localStorage
 * (the persist middleware); the profile is loaded again from /me/ on start.
 */
interface AuthState {
  access: string | null;
  refresh: string | null;
  user: Profile | null;
  setTokens: (tokens: TokenPair) => void;
  setUser: (user: Profile | null) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      access: null,
      refresh: null,
      user: null,
      setTokens: ({ access, refresh }) => set({ access, refresh }),
      setUser: (user) => set({ user }),
      logout: () => set({ access: null, refresh: null, user: null }),
    }),
    {
      name: "league-auth",
      partialize: (state) => ({ access: state.access, refresh: state.refresh }),
    },
  ),
);

export const isLoggedIn = () => Boolean(useAuth.getState().access);
