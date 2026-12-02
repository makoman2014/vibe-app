import type { ApiErrorBody, AuthTokens } from '@vibe/shared';

export class ApiCallError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody['error'] | undefined,
  ) {
    super(body?.message ?? (status === 0 ? 'Network error' : `API error ${status}`));
  }

  get code(): string | undefined {
    return this.body?.code;
  }

  get isNetwork(): boolean {
    return this.status === 0;
  }
}

/** Where the refresh token lives between app launches (SecureStore in the app). */
export interface TokenStorage {
  getRefreshToken(): Promise<string | null>;
  setRefreshToken(token: string | null): Promise<void>;
}

export interface ClientOptions {
  baseUrl: string;
  storage: TokenStorage;
  fetchFn?: typeof fetch;
  /** Called when the session cannot be refreshed any more (signed out elsewhere, revoked). */
  onSessionExpired?: () => void;
  now?: () => number;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  /** Send the access token if there is one (default true). */
  auth?: boolean;
}

/** Refresh this many ms before the access token expires. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * API client for the app.
 * - The access token is kept in memory only; the refresh token in secure storage.
 * - Refresh is single-flight: parallel requests that need a new token share one
 *   /auth/refresh call, so a rotated refresh token is never sent twice.
 * - A 401 on an authenticated request triggers one refresh and one retry.
 */
export class ApiClient {
  private accessToken: string | null = null;
  private accessExpiresAt = 0;
  private refreshing: Promise<boolean> | null = null;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;

  constructor(private readonly opts: ClientOptions) {
    this.fetchFn = opts.fetchFn ?? ((...args) => fetch(...args));
    this.now = opts.now ?? Date.now;
  }

  /** Store tokens from login / register / refresh. */
  async setTokens(tokens: AuthTokens): Promise<void> {
    this.accessToken = tokens.accessToken;
    this.accessExpiresAt = this.now() + tokens.expiresIn * 1000;
    await this.opts.storage.setRefreshToken(tokens.refreshToken);
  }

  async clearTokens(): Promise<void> {
    this.accessToken = null;
    this.accessExpiresAt = 0;
    await this.opts.storage.setRefreshToken(null);
  }

  async hasSession(): Promise<boolean> {
    return this.accessToken !== null || (await this.opts.storage.getRefreshToken()) !== null;
  }

  /** Exchange the stored refresh token for new tokens. Shared by concurrent callers. */
  refresh(): Promise<boolean> {
    if (!this.refreshing) {
      this.refreshing = this.doRefresh().finally(() => {
        this.refreshing = null;
      });
    }
    return this.refreshing;
  }

  private async doRefresh(): Promise<boolean> {
    const refreshToken = await this.opts.storage.getRefreshToken();
    if (!refreshToken) return false;
    let res: Response;
    try {
      res = await this.fetchFn(this.url('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Offline: keep the refresh token and try again later.
      throw new ApiCallError(0, undefined);
    }
    if (res.ok) {
      await this.setTokens((await res.json()) as AuthTokens);
      return true;
    }
    if (res.status === 401) {
      // Revoked, expired or reused: the session is over.
      await this.clearTokens();
      this.opts.onSessionExpired?.();
      return false;
    }
    // 429 / 5xx: temporary, keep the token.
    const body = (await res.json().catch(() => undefined)) as ApiErrorBody | undefined;
    throw new ApiCallError(res.status, body?.error);
  }

  private async validAccessToken(): Promise<string | null> {
    if (this.accessToken && this.now() < this.accessExpiresAt - EXPIRY_MARGIN_MS) {
      return this.accessToken;
    }
    if (!(await this.opts.storage.getRefreshToken())) return null;
    return (await this.refresh()) ? this.accessToken : null;
  }

  private url(path: string, query?: RequestOptions['query']): string {
    const base = this.opts.baseUrl.replace(/\/$/, '');
    const qs = query
      ? Object.entries(query)
          .filter(([, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&')
      : '';
    return `${base}${path}${qs ? `?${qs}` : ''}`;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, auth = true } = options;
    const send = async (token: string | null): Promise<Response> => {
      try {
        return await this.fetchFn(this.url(path, query), {
          method,
          headers: {
            Accept: 'application/json',
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
      } catch {
        throw new ApiCallError(0, undefined);
      }
    };

    const token = auth ? await this.validAccessToken() : null;
    let res = await send(token);
    if (res.status === 401 && token) {
      // Token rejected (e.g. server restarted with a new secret): refresh once and retry.
      this.accessToken = null;
      if (await this.refresh()) res = await send(this.accessToken);
    }
    if (res.status === 204 || res.status === 202) {
      return (await res.json().catch(() => undefined)) as T;
    }
    const json: unknown = await res.json().catch(() => undefined);
    if (!res.ok) throw new ApiCallError(res.status, (json as ApiErrorBody | undefined)?.error);
    return json as T;
  }
}
