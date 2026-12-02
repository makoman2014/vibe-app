import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { ContentCard, MeResponse, PreferencesInput, ReactionValue } from '@vibe/shared';
import { useSession } from '../auth/session';
import { patchCardEverywhere } from '../lib/cache';
import { endpoints, type BrowsableType, type ListFilters } from './endpoints';
import { api } from './instance';
import { uploadPhoto, type PickedPhoto } from '../photos/upload';

export const ep = endpoints(api);

export const keys = {
  home: ['home'] as const,
  categories: ['categories'] as const,
  list: (type: BrowsableType, filters: ListFilters) => ['list', type, filters] as const,
  detail: (type: BrowsableType, slug: string) => ['detail', type, slug] as const,
  search: (q: string, type?: BrowsableType) => ['search', q, type ?? 'all'] as const,
  saves: (type?: BrowsableType) => ['saves', type ?? 'all'] as const,
  collections: ['collections'] as const,
  collection: (id: string) => ['collection', id] as const,
  me: ['me'] as const,
  /** Never persisted to disk (see query-client.ts): private, and the links expire. */
  photos: ['photos'] as const,
};

const nextCursor = (page: { nextCursor: string | null }) => page.nextCursor ?? undefined;

export function useHome() {
  return useQuery({ queryKey: keys.home, queryFn: ep.home });
}

export function useCategories() {
  return useQuery({ queryKey: keys.categories, queryFn: ep.categories, staleTime: 60 * 60_000 });
}

export function useContentList(type: BrowsableType, filters: ListFilters) {
  return useInfiniteQuery({
    queryKey: keys.list(type, filters),
    queryFn: ({ pageParam }) => ep.list(type, filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
  });
}

export function useDetail(type: BrowsableType, slug: string) {
  return useQuery({ queryKey: keys.detail(type, slug), queryFn: () => ep.detail(type, slug) });
}

export function useSearch(q: string, type?: BrowsableType) {
  return useQuery({
    queryKey: keys.search(q, type),
    queryFn: () => ep.search(q, type),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function useSaves(type?: BrowsableType) {
  const signedIn = useSession((s) => s.status === 'signedIn');
  return useInfiniteQuery({
    queryKey: keys.saves(type),
    queryFn: ({ pageParam }) => ep.saves(type, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    enabled: signedIn,
  });
}

export function useCollections() {
  const signedIn = useSession((s) => s.status === 'signedIn');
  return useQuery({ queryKey: keys.collections, queryFn: ep.collections, enabled: signedIn });
}

export function useCollectionItems(id: string) {
  return useInfiniteQuery({
    queryKey: keys.collection(id),
    queryFn: ({ pageParam }) => ep.collectionItems(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

/** Save / unsave with an optimistic update everywhere the card is shown. */
export function useToggleSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ card, save }: { card: Pick<ContentCard, 'id'>; save: boolean }) =>
      save ? ep.save(card.id) : ep.unsave(card.id),
    onMutate: ({ card, save }) => patchCardEverywhere(qc, card.id, { isSaved: save }),
    onError: (_err, { card, save }) => patchCardEverywhere(qc, card.id, { isSaved: !save }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['saves'] });
      void qc.invalidateQueries({ queryKey: keys.collections });
    },
  });
}

export function useReact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      value,
    }: {
      id: string;
      value: ReactionValue | null;
      previous: ReactionValue | null;
    }) => {
      await ep.react(id, value);
    },
    onMutate: ({ id, value }) => patchCardEverywhere(qc, id, { myReaction: value }),
    onError: (_err, { id, previous }) => patchCardEverywhere(qc, id, { myReaction: previous }),
  });
}

export function useCollectionMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.collections });
    void qc.invalidateQueries({ queryKey: ['collection'] });
  };
  return {
    create: useMutation({ mutationFn: ep.createCollection, onSuccess: refresh }),
    rename: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => ep.renameCollection(id, name),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: ep.deleteCollection, onSuccess: refresh }),
    addItem: useMutation({
      mutationFn: ({ id, contentId }: { id: string; contentId: string }) =>
        ep.addToCollection(id, contentId),
      onSuccess: (_d, { contentId }) => {
        // Adding to a collection also saves the idea.
        patchCardEverywhere(qc, contentId, { isSaved: true });
        void qc.invalidateQueries({ queryKey: ['saves'] });
        refresh();
      },
    }),
    removeItem: useMutation({
      mutationFn: ({ id, contentId }: { id: string; contentId: string }) =>
        ep.removeFromCollection(id, contentId),
      onSuccess: refresh,
    }),
  };
}

export function useUpdatePreferences() {
  const setUser = useSession((s) => s.setUser);
  return useMutation({
    mutationFn: (body: PreferencesInput) => ep.putPreferences(body),
    onSuccess: (preferences) => {
      const user = useSession.getState().user;
      if (user) setUser({ ...user, preferences } satisfies MeResponse);
    },
  });
}

/** The user's own photos. Links expire after an hour, so refetch after 30 minutes. */
export function useMyPhotos() {
  const signedIn = useSession((s) => s.status === 'signedIn');
  return useQuery({
    queryKey: keys.photos,
    queryFn: ep.photos,
    enabled: signedIn,
    staleTime: 30 * 60_000,
    gcTime: 50 * 60_000,
  });
}

export function usePhotoMutations() {
  const qc = useQueryClient();
  const setUser = useSession((s) => s.setUser);
  const refresh = () => void qc.invalidateQueries({ queryKey: keys.photos });
  const setAvatarId = (avatarPhotoId: string | null) => {
    const user = useSession.getState().user;
    if (user) setUser({ ...user, avatarPhotoId } satisfies MeResponse);
  };
  return {
    upload: useMutation({
      mutationFn: (photo: PickedPhoto) => uploadPhoto(ep, photo),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: ep.deletePhoto,
      onSuccess: (_d, id) => {
        if (useSession.getState().user?.avatarPhotoId === id) setAvatarId(null);
        refresh();
      },
    }),
    setAvatar: useMutation({
      mutationFn: ep.setAvatar,
      onSuccess: (_d, id) => {
        setAvatarId(id);
        refresh();
      },
    }),
    clearAvatar: useMutation({
      mutationFn: ep.clearAvatar,
      onSuccess: () => {
        setAvatarId(null);
        refresh();
      },
    }),
  };
}
