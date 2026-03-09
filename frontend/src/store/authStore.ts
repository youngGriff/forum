import { create } from 'zustand';
import { ActiveBan, PublicUser } from '../api/types';
import { logoutUser } from '../api/auth.api';

type AuthState = {
  user: PublicUser | null;
  activeBan: ActiveBan | null;
  setAuth: (data: { user: PublicUser; activeBan: ActiveBan | null }) => void;
  logout: () => void;
};

export const authStore = create<AuthState>((set) => ({
  user: null,
  activeBan: null,
  setAuth: ({ user, activeBan }) => set({ user, activeBan }),
  logout: () => {
    void logoutUser();
    set({ user: null, activeBan: null });
  },
}));
