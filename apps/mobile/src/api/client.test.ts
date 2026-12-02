import type { AuthTokens } from '@vibe/shared';
import { ApiClient, ApiCallError, type TokenStorage } from './client';

function memoryStorage(initial: string | null = null): TokenStorage & { value: string | null } {
  const s = {
    value: initial,
    getRefreshToken: async () => s.value,
    setRefreshToken: async (t: string | null) => {
      s.value = t;
    },
  };
  return s;
}

const json = (status: number, body?: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  }) as Response;

const tokens = (n: number): AuthTokens => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-token-number-${n}-xxxxxxxx`,
  expiresIn: 900,
  tokenType: 'Bearer',
});

describe('ApiClient', () => {
  it('refreshes once for parallel requests (single flight)', async () => {
    const storage = memoryStorage('refresh-token-number-0-xxxxxxxx');
    let refreshCalls = 0;
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls++;
        expect(JSON.parse(String(init?.body))).toEqual({
          refreshToken: 'refresh-token-number-0-xxxxxxxx',
        });
        await new Promise((r) => setTimeout(r, 10));
        return json(200, tokens(1));
      }
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer access-1');
      return json(200, { ok: true });
    }) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage, fetchFn });

    await Promise.all([
      client.request('/me'),
      client.request('/home'),
      client.request('/me/saves'),
    ]);
    expect(refreshCalls).toBe(1);
    expect(storage.value).toBe('refresh-token-number-1-xxxxxxxx');
  });

  it('uses the in-memory access token until it is about to expire', async () => {
    let now = 0;
    const storage = memoryStorage();
    const fetchFn = jest.fn(async (url: string) =>
      url.endsWith('/auth/refresh') ? json(200, tokens(2)) : json(200, {}),
    ) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage, fetchFn, now: () => now });
    await client.setTokens(tokens(1));

    await client.request('/me');
    expect(fetchFn).toHaveBeenCalledTimes(1);

    now = 880_000; // 20 s before expiry: refresh first
    await client.request('/me');
    const urls = (fetchFn as jest.Mock).mock.calls.map((c) => c[0]);
    expect(urls).toEqual(['http://api/v1/me', 'http://api/v1/auth/refresh', 'http://api/v1/me']);
  });

  it('retries once after a 401 with a fresh token', async () => {
    const storage = memoryStorage();
    const seen: string[] = [];
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return json(200, tokens(2));
      const auth = (init?.headers as Record<string, string>).Authorization!;
      seen.push(auth);
      return auth === 'Bearer access-1'
        ? json(401, { error: { code: 'TOKEN_EXPIRED', message: 'x' } })
        : json(200, { id: 'u' });
    }) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage, fetchFn });
    await client.setTokens(tokens(1));

    await expect(client.request('/me')).resolves.toEqual({ id: 'u' });
    expect(seen).toEqual(['Bearer access-1', 'Bearer access-2']);
  });

  it('ends the session when the refresh token is rejected', async () => {
    const storage = memoryStorage('refresh-token-number-0-xxxxxxxx');
    const onSessionExpired = jest.fn();
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh'))
        return json(401, { error: { code: 'INVALID_TOKEN', message: 'Invalid' } });
      expect((init?.headers as Record<string, string>).Authorization).toBeUndefined();
      return json(401, { error: { code: 'UNAUTHORIZED', message: 'Sign in' } });
    }) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage, fetchFn, onSessionExpired });

    await expect(client.request('/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(storage.value).toBeNull();
    expect(await client.hasSession()).toBe(false);
  });

  it('keeps the refresh token when offline', async () => {
    const storage = memoryStorage('refresh-token-number-0-xxxxxxxx');
    const fetchFn = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage, fetchFn });

    const err = await client.request('/home').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiCallError);
    expect((err as ApiCallError).isNetwork).toBe(true);
    expect(storage.value).toBe('refresh-token-number-0-xxxxxxxx');
  });

  it('builds query strings and skips empty values; maps API errors', async () => {
    const fetchFn = jest.fn(async () =>
      json(409, { error: { code: 'CONFLICT', message: 'Name taken' } }),
    ) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1/', storage: memoryStorage(), fetchFn });
    await expect(
      client.request('/poses', {
        query: { location: 'cafe,street', cursor: undefined, category: '' },
        auth: false,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'CONFLICT', message: 'Name taken' });
    expect((fetchFn as jest.Mock).mock.calls[0][0]).toBe(
      'http://api/v1/poses?location=cafe%2Cstreet',
    );
  });

  it('returns undefined for 204 responses', async () => {
    const fetchFn = jest.fn(async () => json(204)) as unknown as typeof fetch;
    const client = new ApiClient({ baseUrl: 'http://api/v1', storage: memoryStorage(), fetchFn });
    await expect(
      client.request('/me/saves/x', { method: 'PUT', auth: false }),
    ).resolves.toBeUndefined();
  });
});
