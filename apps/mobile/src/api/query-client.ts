import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { ApiCallError } from './client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Keep data a day so the persisted cache can show ideas offline.
      gcTime: 24 * 60 * 60_000,
      retry: (count, err) =>
        count < 2 && (!(err instanceof ApiCallError) || err.isNetwork || err.status >= 500),
    },
  },
});

/** Cached ideas survive app restarts, so screens open instantly and work offline. */
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'vibe.queryCache',
  throttleTime: 2000,
});

/**
 * Only public content is written to the device (unencrypted AsyncStorage): ideas,
 * categories and search results. The user's own lists (saves, collections) stay in
 * memory and are fetched again after a restart.
 */
const PERSISTED_KEYS = new Set(['home', 'categories', 'list', 'detail', 'search']);

export const persistDehydrateOptions = {
  shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
    query.state.status === 'success' && PERSISTED_KEYS.has(String(query.queryKey[0])),
};

/** Sign-out, account deletion, expired session: forget everything, also on disk. */
export async function clearQueryCache(): Promise<void> {
  queryClient.clear();
  await queryPersister.removeClient();
}
