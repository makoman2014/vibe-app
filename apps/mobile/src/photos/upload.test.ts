import { USER_PHOTO_MAX_BYTES } from '@vibe/shared';
import { fitWithin, PhotoTooLargeError, uploadPhoto, UploadFailedError } from './upload';

jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));

const PICKED = { uri: 'file:///picked.heic', width: 4032, height: 3024 };

function blobOf(size: number): Blob {
  return { size } as Blob;
}

function setup(sizes: number[], putStatus = 200) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const toJpeg = jest.fn(async (_p: unknown, q: number) => `file:///tmp/out-${q}.jpg`);
  const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.startsWith('file://')) {
      const size = sizes.shift() ?? 1;
      return { blob: async () => blobOf(size) } as Response;
    }
    return { ok: putStatus < 300, status: putStatus } as Response;
  }) as unknown as typeof fetch;
  const ep = {
    photoUploadUrl: jest.fn(async () => ({
      photoId: 'p1',
      uploadUrl: 'https://storage.example/put?sig=1',
      headers: { 'Content-Type': 'image/jpeg' },
      expiresInSec: 300,
    })),
    confirmPhoto: jest.fn(async (id: string) => ({
      id,
      url: 'https://storage.example/get',
      width: 1,
      height: 1,
      isAvatar: false,
      createdAt: '2026-12-02T00:00:00Z',
    })),
  };
  return { ep, toJpeg, fetchFn, calls };
}

describe('fitWithin', () => {
  it('keeps small photos as they are and limits the longest side', () => {
    expect(fitWithin(1000, 800)).toBeNull();
    expect(fitWithin(4032, 3024)).toEqual({ width: 2048 });
    expect(fitWithin(3024, 4032)).toEqual({ height: 2048 });
  });
});

describe('uploadPhoto', () => {
  it('converts to JPEG, uploads with the signed headers, then confirms', async () => {
    const { ep, toJpeg, fetchFn, calls } = setup([123_456]);
    const photo = await uploadPhoto(ep as never, PICKED, { toJpeg, fetchFn });
    expect(toJpeg).toHaveBeenCalledWith(PICKED, 0.8);
    expect(ep.photoUploadUrl).toHaveBeenCalledWith({
      mimeType: 'image/jpeg',
      sizeBytes: 123_456,
      consent: true,
    });
    const put = calls.find((c) => c.init?.method === 'PUT');
    expect(put?.url).toBe('https://storage.example/put?sig=1');
    expect(put?.init?.headers).toEqual({ 'Content-Type': 'image/jpeg' });
    expect(ep.confirmPhoto).toHaveBeenCalledWith('p1');
    expect(photo.id).toBe('p1');
  });

  it('lowers the quality when the photo is too large', async () => {
    const { ep, toJpeg, fetchFn } = setup([USER_PHOTO_MAX_BYTES + 1, 2_000_000]);
    await uploadPhoto(ep as never, PICKED, { toJpeg, fetchFn });
    expect(toJpeg.mock.calls.map((c) => c[1])).toEqual([0.8, 0.6]);
    expect(ep.photoUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ sizeBytes: 2_000_000 }),
    );
  });

  it('gives up on a photo that stays too large, without asking for an upload link', async () => {
    const big = USER_PHOTO_MAX_BYTES + 1;
    const { ep, toJpeg, fetchFn } = setup([big, big, big]);
    await expect(uploadPhoto(ep as never, PICKED, { toJpeg, fetchFn })).rejects.toThrow(
      PhotoTooLargeError,
    );
    expect(ep.photoUploadUrl).not.toHaveBeenCalled();
  });

  it('does not confirm when the upload fails', async () => {
    const { ep, toJpeg, fetchFn } = setup([1000], 403);
    await expect(uploadPhoto(ep as never, PICKED, { toJpeg, fetchFn })).rejects.toThrow(
      UploadFailedError,
    );
    expect(ep.confirmPhoto).not.toHaveBeenCalled();
  });
});
