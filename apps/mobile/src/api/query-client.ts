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
