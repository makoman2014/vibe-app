import { API_URL } from '../config';
import { ApiClient } from './client';
import { secureTokenStorage } from './token-storage';

export { secureTokenStorage };

let expiredListener: (() => void) | null = null;
export function onSessionExpired(listener: () => void): void {
  expiredListener = listener;
}

export const api = new ApiClient({
  baseUrl: API_URL,
  storage: secureTokenStorage,
  onSessionExpired: () => expiredListener?.(),
});
