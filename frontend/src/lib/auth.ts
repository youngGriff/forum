import { AuthResponse } from '../api/types';

let bootstrapCurrentUserPromise: Promise<AuthResponse | null> | null = null;

export const applyAuthPayload = (
  setAuth: (data: {
    user: AuthResponse['data']['user'];
    activeBan: AuthResponse['data']['activeBan'];
    permissions: AuthResponse['data']['permissions'];
  }) => void,
  payload: AuthResponse['data'],
) => {
  setAuth({
    user: payload.user,
    activeBan: payload.activeBan,
    permissions: payload.permissions,
  });
};

export const getBootstrapCurrentUser = (loadCurrentUser: () => Promise<AuthResponse>) => {
  if (!bootstrapCurrentUserPromise) {
    bootstrapCurrentUserPromise = loadCurrentUser().catch(() => null);
  }

  return bootstrapCurrentUserPromise;
};

export const resetBootstrapCurrentUser = () => {
  bootstrapCurrentUserPromise = null;
};
