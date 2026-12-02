import { checkApiUrl } from './config';

describe('checkApiUrl', () => {
  it('accepts https everywhere and http only in development or on this machine', () => {
    expect(checkApiUrl('https://api.vibe.example/v1', false)).toBe('https://api.vibe.example/v1');
    expect(checkApiUrl('http://192.168.1.5:3000/v1', true)).toBe('http://192.168.1.5:3000/v1');
    expect(checkApiUrl('http://localhost:3998/v1', false)).toBe('http://localhost:3998/v1');
    expect(() => checkApiUrl('http://api.vibe.example/v1', false)).toThrow(/https/);
    expect(() => checkApiUrl('http://localhost.evil.example/v1', false)).toThrow(/https/);
  });
});
