import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

function service(env: Record<string, string | undefined>) {
  return new StorageService(new ConfigService(env) as never);
}

describe('StorageService', () => {
  const configured = {
    R2_ACCOUNT_ID: 'acc123',
    R2_ACCESS_KEY_ID: 'test-key-id',
    R2_SECRET_ACCESS_KEY: 'test-secret',
    R2_BUCKET: 'vibe-media-test',
  };

  it('reports 503 when storage is not configured', async () => {
    const s = service({});
    expect(s.isConfigured).toBe(false);
    await expect(s.presignPut('uploads/x.jpg', 'image/jpeg', 10)).rejects.toMatchObject({
      status: 503,
    });
  });

  it('generates random keys under uploads/YYYY/MM with the right extension', () => {
    const key = service(configured).newKey('image/webp', new Date('2026-12-02T00:00:00Z'));
    expect(key).toMatch(/^uploads\/2026\/12\/[0-9a-f-]{36}\.webp$/);
  });

  it('presigns a short-lived PUT for the R2 endpoint with type and size signed', async () => {
    const url = new URL(
      await service(configured).presignPut('uploads/2026/12/a.jpg', 'image/jpeg', 1234),
    );
    expect(url.host).toBe('vibe-media-test.acc123.r2.cloudflarestorage.com');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    const signed = url.searchParams.get('X-Amz-SignedHeaders') ?? '';
    expect(signed).toContain('content-length');
    expect(signed).toContain('content-type');
    expect(url.toString()).not.toContain('test-secret');
  });

  it('uses the private bucket for user photos and refuses when it is not configured', async () => {
    await expect(
      service(configured).presignPut('user-photos/2026/12/a.jpg', 'image/jpeg', 10, 'private'),
    ).rejects.toMatchObject({ status: 503 });
    const s = service({ ...configured, R2_PRIVATE_BUCKET: 'vibe-private-test' });
    expect(s.isPrivateConfigured).toBe(true);
    const put = new URL(
      await s.presignPut('user-photos/2026/12/a.jpg', 'image/jpeg', 10, 'private'),
    );
    expect(put.host).toBe('vibe-private-test.acc123.r2.cloudflarestorage.com');
    const get = new URL(await s.presignGet('user-photos/2026/12/a.jpg', 'private', 3600));
    expect(get.host).toBe('vibe-private-test.acc123.r2.cloudflarestorage.com');
    expect(get.searchParams.get('X-Amz-Expires')).toBe('3600');
  });

  it('puts user photos under their own prefix', () => {
    const key = service(configured).newKey(
      'image/jpeg',
      new Date('2026-12-02T00:00:00Z'),
      'user-photos',
    );
    expect(key).toMatch(/^user-photos\/2026\/12\/[0-9a-f-]{36}\.jpg$/);
  });
});
