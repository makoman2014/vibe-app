import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config';
import { ApiClient, type TokenStorage } from './client';

const REFRESH_KEY = 'vibe.refreshToken';

/** Refresh token in the iOS Keychain / Android Keystore, readable only after first unlock. */
export const secureTokenStorage: TokenStorage = {
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_KEY),
  setRefreshToken: async (token) => {
    if (token) {
      await SecureStore.setItemAsync(REFRESH_KEY, token, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    } else {
      await SecureStore.deleteItemAsync(REFRESH_KEY);
    }
  },
};

let expiredListener: (() => void) | null = null;
export function onSessionExpired(listener: () => void): void {
  expiredListener = listener;
}

export const api = new ApiClient({
  baseUrl: API_URL,
  storage: secureTokenStorage,
  onSessionExpired: () => expiredListener?.(),
});
