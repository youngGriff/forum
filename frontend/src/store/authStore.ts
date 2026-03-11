import { create } from 'zustand';
import { ActiveBan, PublicUser } from '../api/types';
import { logoutUser } from '../api/auth.api';

type AuthState = {
  user: PublicUser | null;
  activeBan: ActiveBan | null;
  csrfToken: string | null;
  isAdmin: boolean;
  moderatorCategoryIds: string[];
  setAuth: (data: {
    user: PublicUser;
    activeBan: ActiveBan | null;
    csrfToken?: string;
    isAdmin?: boolean;
    moderatorCategoryIds?: string[];
  }) => void;
  setCsrfToken: (token: string | null) => void;
  setIsAdmin: (isAdmin: boolean) => void;
  setModeratorCategoryIds: (ids: string[]) => void;
  logout: () => void;
};

export const authStore = create<AuthState>((set) => ({
  user: null,
  activeBan: null,
  csrfToken: null,
  isAdmin: false,
  moderatorCategoryIds: [],
  setAuth: ({ user, activeBan, csrfToken, isAdmin, moderatorCategoryIds }) =>
    set({
      user,
      activeBan,
      csrfToken: csrfToken ?? null,
      isAdmin: isAdmin ?? false,
      moderatorCategoryIds: moderatorCategoryIds ?? [],
    }),
  setCsrfToken: (token) => set({ csrfToken: token }),
  setIsAdmin: (isAdmin) => set({ isAdmin }),
  setModeratorCategoryIds: (ids) => set({ moderatorCategoryIds: ids }),
  logout: () => {
    void logoutUser();
    set({ user: null, activeBan: null, csrfToken: null, isAdmin: false, moderatorCategoryIds: [] });
  },
}));
