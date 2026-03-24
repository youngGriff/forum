import { create } from 'zustand';
import Cookies from 'js-cookie';
import { ActiveBan, PublicUser, UserPermissions } from '../api/types';
import { logoutUser } from '../api/auth.api';
import { resetBootstrapCurrentUser } from '../lib/auth';

type AuthState = {
  user: PublicUser | null;
  activeBan: ActiveBan | null;
  permissions: UserPermissions;
  setAuth: (data: {
    user: PublicUser;
    activeBan: ActiveBan | null;
    permissions: UserPermissions;
  }) => void;
  clearAuth: () => void;
  logout: () => void;
};

export const authStore = create<AuthState>((set) => ({
  user: null,
  activeBan: null,
  permissions: {
    isAdmin: false,
    moderatorCategoryIds: [],
  },
  setAuth: ({ user, activeBan, permissions }) =>
    set({
      user,
      activeBan,
      permissions,
    }),
  clearAuth: () => {
    resetBootstrapCurrentUser();
    Cookies.remove('csrfToken', { path: '/' });
    set({
      user: null,
      activeBan: null,
      permissions: {
        isAdmin: false,
        moderatorCategoryIds: [],
      },
    });
  },
  logout: () => {
    void logoutUser();
    resetBootstrapCurrentUser();
    Cookies.remove('csrfToken', { path: '/' });
    set({
      user: null,
      activeBan: null,
      permissions: {
        isAdmin: false,
        moderatorCategoryIds: [],
      },
    });
  },
}));
