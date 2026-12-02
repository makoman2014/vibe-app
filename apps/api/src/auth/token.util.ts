import { createHash, randomBytes } from 'node:crypto';

/** 256-bit random opaque token, URL-safe. Only its SHA-256 hash is stored. */
export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
