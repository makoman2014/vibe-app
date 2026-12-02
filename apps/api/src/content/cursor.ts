import { HttpStatus } from '@nestjs/common';
import { ApiError } from '../common/api-error';

/**
 * Opaque cursor for keyset pagination on (date DESC, id DESC).
 * Stable under inserts and fast at any depth, unlike OFFSET.
 */
export interface Cursor {
  at: Date;
  id: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function encodeCursor(at: Date, id: string): string {
  return Buffer.from(JSON.stringify([at.toISOString(), id])).toString('base64url');
}

export function decodeCursor(raw: string | undefined): Cursor | undefined {
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (Array.isArray(parsed) && parsed.length === 2) {
      const [iso, id] = parsed as [unknown, unknown];
      const at = new Date(String(iso));
      if (!Number.isNaN(at.getTime()) && typeof id === 'string' && UUID_RE.test(id)) {
        return { at, id };
      }
    }
  } catch {
    // fall through
  }
  throw new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'Invalid cursor');
}

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
