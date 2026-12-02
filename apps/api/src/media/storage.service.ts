import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';

export const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const UPLOAD_URL_TTL_SEC = 300;

/** Storage keys: letters, digits, "-", "_", ".", "/" only; no "..", no leading "/". */
const SAFE_KEY = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9/_.-]{0,299}$/;

export function isSafeKey(key: string): boolean {
  return SAFE_KEY.test(key);
}

export interface StoredObject {
  contentType: string;
  size: number;
}

/**
 * One place for image storage, with two drivers:
 * - s3: Cloudflare R2 (S3 API). Clients upload straight to R2 with a short-lived
 *   presigned URL; the API never streams image bytes.
 * - local: a folder on the developer's computer (STORAGE_DRIVER=local). The API
 *   serves the files at /v1/media/files/* and accepts uploads at an HMAC-signed
 *   /v1/media/local-upload/* URL with the same rules (type, exact size, 5 minutes).
 *   Refused in staging/production by env validation.
 * In both, type and exact size are part of the signature, so an upload cannot be
 * swapped for something else, and clients never choose the key.
 */
@Injectable()
export class StorageService {
  private client?: S3Client;

  constructor(private readonly config: ConfigService<Env, true>) {}

  get driver(): 's3' | 'local' | null {
    const explicit = this.config.get('STORAGE_DRIVER', { infer: true });
    if (explicit === 'local') return 'local';
    const c = this.config;
    const s3Ready = Boolean(
      c.get('R2_ACCESS_KEY_ID', { infer: true }) &&
        c.get('R2_SECRET_ACCESS_KEY', { infer: true }) &&
        c.get('R2_BUCKET', { infer: true }) &&
        (c.get('R2_ACCOUNT_ID', { infer: true }) || c.get('S3_ENDPOINT', { infer: true })),
    );
    return s3Ready ? 's3' : null;
  }

  get isConfigured(): boolean {
    return this.driver !== null;
  }

  private notConfigured(): ApiError {
    return new ApiError(
      HttpStatus.SERVICE_UNAVAILABLE,
      'INTERNAL_ERROR',
      'Image storage is not configured yet',
    );
  }

  /** New random key: <prefix>/YYYY/MM/<uuid>.<ext>. Clients never choose the key. */
  newKey(mimeType: string, now = new Date(), prefix = 'uploads'): string {
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    return `${prefix}/${now.getUTCFullYear()}/${month}/${randomUUID()}.${IMAGE_EXT[mimeType]}`;
  }

  /** Public URL of a stored image, or null when there is no image host yet. */
  publicUrl(key: string): string | null {
    const base = this.config.get('CDN_BASE_URL', { infer: true });
    return base ? `${base.replace(/\/$/, '')}/${key}` : null;
  }

  async presignPut(key: string, mimeType: string, sizeBytes: number): Promise<string> {
    const driver = this.driver;
    if (driver === 'local') return this.localUploadUrl(key, mimeType, sizeBytes);
    if (driver !== 's3') throw this.notConfigured();
    return getSignedUrl(
      this.s3(),
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: mimeType,
        ContentLength: sizeBytes,
      }),
      // Sign the type too, so the uploaded file must be the declared image type.
      { expiresIn: UPLOAD_URL_TTL_SEC, signableHeaders: new Set(['content-type']) },
    );
  }

  /** Confirms the object really exists with the declared type and size. */
  async verifyUpload(key: string, mimeType: string, sizeBytes: number): Promise<boolean> {
    const head = await this.head(key).catch(() => null);
    return head?.contentType === mimeType && head.size === sizeBytes;
  }

  /** Server-side upload (seed scripts, generated images). */
  async putObject(key: string, body: Buffer, mimeType: string): Promise<void> {
    if (!isSafeKey(key)) throw new Error(`Unsafe storage key: ${key}`);
    const driver = this.driver;
    if (driver === 'local') {
      const file = this.localPath(key);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, body);
      await writeFile(`${file}.type`, mimeType);
      return;
    }
    if (driver !== 's3') throw this.notConfigured();
    const input: PutObjectCommandInput = {
      Bucket: this.bucket,
      Key: key,
      Body: body,
      ContentType: mimeType,
      ContentLength: body.length,
      CacheControl: 'public, max-age=31536000, immutable',
    };
    await this.s3().send(new PutObjectCommand(input));
  }

  async head(key: string): Promise<StoredObject | null> {
    const driver = this.driver;
    if (driver === 'local') {
      if (!isSafeKey(key)) return null;
      try {
        const file = this.localPath(key);
        const [info, type] = await Promise.all([stat(file), readFile(`${file}.type`, 'utf8')]);
        return { contentType: type, size: info.size };
      } catch {
        return null;
      }
    }
    if (driver !== 's3') throw this.notConfigured();
    const head = await this.s3().send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
    return { contentType: head.ContentType ?? '', size: head.ContentLength ?? -1 };
  }

  // ───────────── local driver ─────────────

  /** Absolute file path for a key in the public folder; never escapes the media folder. */
  localPath(key: string): string {
    const root = resolve(this.config.get('LOCAL_MEDIA_DIR', { infer: true }), 'public');
    const file = resolve(root, key);
    if (!isSafeKey(key) || !file.startsWith(root + sep)) {
      throw new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'Invalid storage key');
    }
    return file;
  }

  private signature(key: string, mimeType: string, sizeBytes: number, expires: number): string {
    const secret = this.config.get('JWT_ACCESS_SECRET', { infer: true });
    return createHmac('sha256', `local-upload:${secret}`)
      .update(`${key}\n${mimeType}\n${sizeBytes}\n${expires}`)
      .digest('hex');
  }

  private localUploadUrl(key: string, mimeType: string, sizeBytes: number): string {
    const files = this.publicUrl('');
    if (!files) throw this.notConfigured();
    const base = files.replace(/\/files\/?$/, '/local-upload');
    const expires = Math.floor(Date.now() / 1000) + UPLOAD_URL_TTL_SEC;
    const sig = this.signature(key, mimeType, sizeBytes, expires);
    const qs = new URLSearchParams({
      type: mimeType,
      size: String(sizeBytes),
      expires: String(expires),
      sig,
    });
    return `${base}/${key}?${qs.toString()}`;
  }

  /** Checks a local upload URL's signature, expiry and declared type/size. */
  verifyLocalUpload(
    key: string,
    q: { type?: string; size?: string; expires?: string; sig?: string },
    actual: { contentType: string; size: number },
    now = Date.now(),
  ): boolean {
    if (!q.type || !q.size || !q.expires || !q.sig || !isSafeKey(key)) return false;
    const expires = Number(q.expires);
    if (!Number.isFinite(expires) || expires * 1000 < now) return false;
    const expected = Buffer.from(this.signature(key, q.type, Number(q.size), expires), 'hex');
    const given = Buffer.from(q.sig, 'hex');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
    return actual.contentType === q.type && actual.size === Number(q.size);
  }

  // ───────────── s3 driver ─────────────

  private s3(): S3Client {
    this.client ??= new S3Client({
      region: 'auto',
      endpoint:
        this.config.get('S3_ENDPOINT', { infer: true }) ??
        `https://${this.config.get('R2_ACCOUNT_ID', { infer: true })}.r2.cloudflarestorage.com`,
      forcePathStyle: Boolean(this.config.get('S3_ENDPOINT', { infer: true })),
      credentials: {
        accessKeyId: this.config.get('R2_ACCESS_KEY_ID', { infer: true }) as string,
        secretAccessKey: this.config.get('R2_SECRET_ACCESS_KEY', { infer: true }) as string,
      },
    });
    return this.client;
  }

  private get bucket(): string {
    return this.config.get('R2_BUCKET', { infer: true }) as string;
  }
}
