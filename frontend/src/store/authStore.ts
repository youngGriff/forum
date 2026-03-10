import { create } from 'zustand';
import { ActiveBan, PublicUser } from '../api/types';
import { logoutUser } from '../api/auth.api';

type AuthState = {
  user: PublicUser | null;
  activeBan: ActiveBan | null;
  csrfToken: string | null;
  isAdmin: boolean;
  setAuth: (data: {
    user: PublicUser;
    activeBan: ActiveBan | null;
    csrfToken?: string;
    isAdmin?: boolean;
  }) => void;
  setCsrfToken: (token: string | null) => void;
  setIsAdmin: (isAdmin: boolean) => void;
  logout: () => void;
};

export const authStore = create<AuthState>((set) => ({
  user: null,
  activeBan: null,
  csrfToken: null,
  isAdmin: false,
  setAuth: ({ user, activeBan, csrfToken, isAdmin }) =>
    set({ user, activeBan, csrfToken: csrfToken ?? null, isAdmin: isAdmin ?? false }),
  setCsrfToken: (token) => set({ csrfToken: token }),
  setIsAdmin: (isAdmin) => set({ isAdmin }),
  logout: () => {
    void logoutUser();
    set({ user: null, activeBan: null, csrfToken: null, isAdmin: false });
  },
}));
