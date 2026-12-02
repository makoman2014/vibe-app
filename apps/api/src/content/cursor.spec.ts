import { decodeCursor, encodeCursor } from './cursor';

describe('cursor', () => {
  it('round-trips date and id', () => {
    const at = new Date('2026-12-01T09:00:00.000Z');
    const id = '9bddc878-f49f-4e1e-aa75-203c59279d6a';
    expect(decodeCursor(encodeCursor(at, id))).toEqual({ at, id });
  });

  it('returns undefined when absent', () => {
    expect(decodeCursor(undefined)).toBeUndefined();
  });

  it.each([
    'garbage',
    Buffer.from('["x","y"]').toString('base64url'),
    Buffer.from('{}').toString('base64url'),
  ])('rejects a tampered cursor (%s)', (raw) => {
    expect(() => decodeCursor(raw)).toThrow(expect.objectContaining({ status: 400 }));
  });
});
