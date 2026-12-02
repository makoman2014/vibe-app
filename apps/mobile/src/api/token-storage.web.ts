import type { TokenStorage } from './client';

/**
 * Web build, used only for automated end-to-end tests (VIBE ships as an iOS /
 * Android app). The browser has no Keychain, so the refresh token is kept in
 * memory only: it is never written to localStorage, and a page reload signs out.
 */
let refreshToken: string | null = null;

export const secureTokenStorage: TokenStorage = {
  getRefreshToken: async () => refreshToken,
  setRefreshToken: async (token) => {
    refreshToken = token;
  },
};
