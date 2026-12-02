import { photoUploadUrlSchema, USER_PHOTO_MAX_BYTES } from './photos';

describe('photoUploadUrlSchema', () => {
  const ok = { mimeType: 'image/jpeg', sizeBytes: 1000, consent: true };

  it('accepts a JPEG within the size limit with consent', () => {
    expect(photoUploadUrlSchema.parse(ok)).toEqual(ok);
  });

  it.each([
    ['no consent', { ...ok, consent: false }],
    ['missing consent', { mimeType: 'image/jpeg', sizeBytes: 1000 }],
    ['PNG', { ...ok, mimeType: 'image/png' }],
    ['too large', { ...ok, sizeBytes: USER_PHOTO_MAX_BYTES + 1 }],
    ['empty', { ...ok, sizeBytes: 0 }],
  ])('rejects %s', (_name, input) => {
    expect(photoUploadUrlSchema.safeParse(input).success).toBe(false);
  });
});
