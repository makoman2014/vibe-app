import { Controller, Get, HttpCode, HttpStatus, Param, Put, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { MAX_UPLOAD_BYTES } from '@vibe/shared';
import type { Request, Response } from 'express';
import { createReadStream } from 'node:fs';
import { Public } from '../auth/auth.decorators';
import { ApiError } from '../common/api-error';
import { IMAGE_EXT, StorageService, type LocalSignedQuery } from './storage.service';

const notFound = () => new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Not found');

/**
 * Development only (STORAGE_DRIVER=local): serves stored images and accepts signed
 * uploads, so images work on a laptop without Cloudflare R2. Every route answers
 * 404 with any other driver, and env validation refuses the local driver when deployed.
 */
@ApiExcludeController()
@Public()
@Controller('media')
export class LocalMediaController {
  constructor(private readonly storage: StorageService) {}

  @Get('files/*key')
  @SkipThrottle()
  async file(@Param('key') parts: string[] | string, @Res() res: Response): Promise<void> {
    if (this.storage.driver !== 'local') throw notFound();
    const key = Array.isArray(parts) ? parts.join('/') : parts;
    const head = await this.storage.head(key);
    if (!head) throw notFound();
    res.setHeader('Content-Type', head.contentType);
    res.setHeader('Content-Length', String(head.size));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    // Images are shown by the app and by the admin on another origin.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    createReadStream(this.storage.localPath(key)).pipe(res);
  }

  /**
   * Private user photos: only with a valid, unexpired signed link (like an R2 presigned
   * GET). The public files route above never reads the private folder.
   */
  @Get('private-files/*key')
  @SkipThrottle()
  async privateFile(
    @Param('key') parts: string[] | string,
    @Query() q: LocalSignedQuery,
    @Res() res: Response,
  ): Promise<void> {
    if (this.storage.driver !== 'local') throw notFound();
    const key = Array.isArray(parts) ? parts.join('/') : parts;
    if (!this.storage.verifyLocalPrivateGet(key, q)) throw notFound();
    const head = await this.storage.head(key, 'private');
    if (!head) throw notFound();
    res.setHeader('Content-Type', head.contentType);
    res.setHeader('Content-Length', String(head.size));
    res.setHeader('Cache-Control', 'private, no-store');
    createReadStream(this.storage.localPath(key, 'private')).pipe(res);
  }

  @Put('local-upload/*key')
  @HttpCode(HttpStatus.OK)
  async upload(
    @Param('key') parts: string[] | string,
    @Query() q: LocalSignedQuery,
    @Req() req: Request,
  ): Promise<{ ok: true }> {
    if (this.storage.driver !== 'local') throw notFound();
    const key = Array.isArray(parts) ? parts.join('/') : parts;
    const body = req.body as unknown;
    const contentType = (req.headers['content-type'] ?? '').split(';')[0]?.trim() ?? '';
    const size = Buffer.isBuffer(body) ? body.length : -1;
    const allowed = contentType in IMAGE_EXT && size > 0 && size <= MAX_UPLOAD_BYTES;
    if (!allowed || !this.storage.verifyLocalUpload(key, q, { contentType, size })) {
      throw new ApiError(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Invalid or expired upload URL');
    }
    await this.storage.putObject(key, body as Buffer, contentType, StorageService.localBucket(q));
    return { ok: true };
  }
}
