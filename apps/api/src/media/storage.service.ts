import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const UPLOAD_URL_TTL_SEC = 300;

/**
 * Cloudflare R2 (S3 API). The browser uploads straight to R2 with a short-lived
 * presigned URL; the API never streams image bytes. Type and exact size are part
 * of the signature, so the upload cannot be swapped for something else.
 */
@Injectable()
export class StorageService {
  private client?: S3Client;

  constructor(private readonly config: ConfigService<Env, true>) {}

  get isConfigured(): boolean {
    const c = this.config;
    return Boolean(
      c.get('R2_ACCESS_KEY_ID', { infer: true }) &&
        c.get('R2_SECRET_ACCESS_KEY', { infer: true }) &&
        c.get('R2_BUCKET', { infer: true }) &&
        (c.get('R2_ACCOUNT_ID', { infer: true }) || c.get('S3_ENDPOINT', { infer: true })),
    );
  }

  private s3(): S3Client {
    if (!this.isConfigured) {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'INTERNAL_ERROR',
        'Image storage is not configured yet',
      );
    }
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

  /** New random key: uploads/YYYY/MM/<uuid>.<ext>. Clients never choose the key. */
  newKey(mimeType: string, now = new Date()): string {
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    return `uploads/${now.getUTCFullYear()}/${month}/${randomUUID()}.${EXT[mimeType]}`;
  }

  async presignPut(key: string, mimeType: string, sizeBytes: number): Promise<string> {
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
    try {
      const head = await this.s3().send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return head.ContentType === mimeType && head.ContentLength === sizeBytes;
    } catch {
      return false;
    }
  }
}
