import type {
  AuthResponse,
  CategoriesResponse,
  CollectionSummary,
  ContentCard,
  ContentDetail,
  ContentType,
  CursorPage,
  FeedbackInput,
  HomeResponse,
  LoginInput,
  MeResponse,
  PhotoUploadUrlInput,
  PhotoUploadUrlResponse,
  PreferencesInput,
  ReactionValue,
  RegisterInput,
  UpdateMeInput,
  UserPhoto,
} from '@vibe/shared';
import type { ApiClient } from './client';

/** Content types that have a library and a detail screen in the MVP. */
export type BrowsableType = Exclude<ContentType, 'beauty'>;

export const typePath: Record<BrowsableType, string> = {
  pose: 'poses',
  reel: 'reels',
  outfit: 'outfits',
};

export type ListFilters = {
  category?: string;
  difficulty?: string;
  /** Tag filters by group, e.g. { location: ['cafe', 'street'] }. */
  tags?: Record<string, string[]>;
};

export function endpoints(api: ApiClient) {
  return {
    // Auth
    login: (body: LoginInput) =>
      api.request<AuthResponse>('/auth/login', { method: 'POST', body, auth: false }),
    register: (body: RegisterInput) =>
      api.request<AuthResponse>('/auth/register', { method: 'POST', body, auth: false }),
    logout: (refreshToken: string) =>
      api.request<void>('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }),
    forgotPassword: (email: string) =>
      api.request<void>('/auth/password/forgot', { method: 'POST', body: { email }, auth: false }),
    resetPassword: (token: string, password: string) =>
      api.request<void>('/auth/password/reset', {
        method: 'POST',
        body: { token, password },
        auth: false,
      }),

    // Me
    me: () => api.request<MeResponse>('/me'),
    updateMe: (body: UpdateMeInput) => api.request<MeResponse>('/me', { method: 'PATCH', body }),
    deleteMe: () => api.request<void>('/me', { method: 'DELETE' }),
    exportMe: () => api.request<Record<string, unknown>>('/me/export'),
    putPreferences: (body: PreferencesInput) =>
      api.request<MeResponse['preferences']>('/me/preferences', { method: 'PUT', body }),

    // My photos (private)
    photos: () => api.request<{ items: UserPhoto[] }>('/me/photos'),
    photoUploadUrl: (body: PhotoUploadUrlInput) =>
      api.request<PhotoUploadUrlResponse>('/me/photos/upload-url', { method: 'POST', body }),
    confirmPhoto: (id: string) =>
      api.request<UserPhoto>(`/me/photos/${id}/confirm`, { method: 'POST' }),
    deletePhoto: (id: string) => api.request<void>(`/me/photos/${id}`, { method: 'DELETE' }),
    setAvatar: (photoId: string) =>
      api.request<void>('/me/avatar', { method: 'PUT', body: { photoId } }),
    clearAvatar: () => api.request<void>('/me/avatar', { method: 'DELETE' }),

    // Content
    home: () => api.request<HomeResponse>('/home'),
    categories: () => api.request<CategoriesResponse>('/categories', { auth: false }),
    list: (type: BrowsableType, filters: ListFilters, cursor?: string) =>
      api.request<CursorPage<ContentCard>>(`/${typePath[type]}`, {
        query: {
          cursor,
          limit: 20,
          category: filters.category,
          difficulty: filters.difficulty,
          ...Object.fromEntries(
            Object.entries(filters.tags ?? {})
              .filter(([, v]) => v.length > 0)
              .map(([g, v]) => [g, v.join(',')]),
          ),
        },
      }),
    detail: (type: BrowsableType, slug: string) =>
      api.request<ContentDetail>(`/${typePath[type]}/${encodeURIComponent(slug)}`),
    search: (q: string, type?: BrowsableType) =>
      api.request<{ items: ContentCard[] }>('/search', { query: { q, type, limit: 30 } }),
    react: (contentId: string, value: ReactionValue | null) =>
      value
        ? api.request<{ value: ReactionValue }>(`/content/${contentId}/reaction`, {
            method: 'PUT',
            body: { value },
          })
        : api.request<void>(`/content/${contentId}/reaction`, { method: 'DELETE' }),

    // Library
    saves: (type: BrowsableType | undefined, cursor?: string) =>
      api.request<CursorPage<ContentCard>>('/me/saves', { query: { type, cursor, limit: 20 } }),
    save: (contentId: string) => api.request<void>(`/me/saves/${contentId}`, { method: 'PUT' }),
    unsave: (contentId: string) =>
      api.request<void>(`/me/saves/${contentId}`, { method: 'DELETE' }),
    collections: () => api.request<CollectionSummary[]>('/me/collections'),
    createCollection: (name: string) =>
      api.request<CollectionSummary>('/me/collections', { method: 'POST', body: { name } }),
    renameCollection: (id: string, name: string) =>
      api.request<void>(`/me/collections/${id}`, { method: 'PATCH', body: { name } }),
    deleteCollection: (id: string) =>
      api.request<void>(`/me/collections/${id}`, { method: 'DELETE' }),
    collectionItems: (id: string, cursor?: string) =>
      api.request<CursorPage<ContentCard>>(`/me/collections/${id}/items`, {
        query: { cursor, limit: 20 },
      }),
    addToCollection: (id: string, contentId: string) =>
      api.request<void>(`/me/collections/${id}/items/${contentId}`, { method: 'PUT' }),
    removeFromCollection: (id: string, contentId: string) =>
      api.request<void>(`/me/collections/${id}/items/${contentId}`, { method: 'DELETE' }),

    feedback: (body: FeedbackInput) =>
      api.request<{ id: string }>('/feedback', { method: 'POST', body }),
  };
}

export type Endpoints = ReturnType<typeof endpoints>;
