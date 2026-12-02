import { Body, Controller, Get, HttpStatus, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createMediaSchema,
  uploadUrlSchema,
  type CreateMediaInput,
  type UploadUrlInput,
  type UploadUrlResponse,
} from '@vibe/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators';
import { ApiError } from '../common/api-error';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StorageService, UPLOAD_URL_TTL_SEC } from '../media/storage.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Image upload in two steps:
 * 1. POST /admin/media/upload-url → presigned URL (type and size are signed)
 * 2. the browser PUTs the file to R2, then POST /admin/media registers it with
 *    its rights information (source, license, credit). The API checks the file exists.
 */
@ApiTags('admin')
@ApiBearerAuth()
@Roles('editor', 'admin')
@Controller('admin/media')
export class AdminMediaController {
  constructor(
    private readonly storage: StorageService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Post('upload-url')
  async uploadUrl(
    @Body(new ZodValidationPipe(uploadUrlSchema)) body: UploadUrlInput,
  ): Promise<UploadUrlResponse> {
    const storageKey = this.storage.newKey(body.mimeType);
    const uploadUrl = await this.storage.presignPut(storageKey, body.mimeType, body.sizeBytes);
    return {
      uploadUrl,
      storageKey,
      headers: { 'Content-Type': body.mimeType },
      expiresInSec: UPLOAD_URL_TTL_SEC,
    };
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(createMediaSchema)) body: CreateMediaInput,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<{ id: string; storageKey: string }> {
    const ok = await this.storage.verifyUpload(body.storageKey, body.mimeType, body.sizeBytes);
    if (!ok) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'The uploaded file was not found or does not match',
      );
    }
    const media = await this.prisma.mediaAsset.create({
      data: { ...body, uploadedById: user.id },
      select: { id: true, storageKey: true },
    });
    await this.audit.log({
      actorId: user.id,
      ip: req.ip,
      action: 'media.create',
      entityType: 'media',
      entityId: media.id,
      changes: { license: body.license, source: body.source },
    });
    return media;
  }

  @Get()
  async list(
    @Query(
      new ZodValidationPipe(
        z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }),
      ),
    )
    q: {
      limit: number;
    },
  ) {
    const rows = await this.prisma.mediaAsset.findMany({
      orderBy: { createdAt: 'desc' },
      take: q.limit,
      select: {
        id: true,
        storageKey: true,
        mimeType: true,
        width: true,
        height: true,
        altText: true,
        license: true,
        source: true,
        credit: true,
        createdAt: true,
      },
    });
    return { items: rows };
  }
}
