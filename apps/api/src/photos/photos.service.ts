import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { UserPhoto as UserPhotoRow } from '@prisma/client';
import {
  USER_PHOTO_MAX_BYTES,
  USER_PHOTO_MAX_COUNT,
  USER_PHOTO_MIME,
  type PhotoUploadUrlInput,
  type PhotoUploadUrlResponse,
  type UserPhoto,
} from '@vibe/shared';
import { AuditService } from '../audit/audit.service';
import { ApiError } from '../common/api-error';
import { isUuid } from '../content/cursor';
import { StorageService, UPLOAD_URL_TTL_SEC } from '../media/storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { InvalidJpegError, stripJpegMetadata } from './jpeg';
import { PhotoModerationService } from './photo-moderation.service';

/** Signed links to view a photo in the app. */
export const PHOTO_VIEW_URL_TTL_SEC = 60 * 60;
/** Signed links inside the data export (the user downloads them later). */
export const PHOTO_EXPORT_URL_TTL_SEC = 24 * 60 * 60;
/** Uploads not confirmed within this time are cleaned up by the daily job. */
export const PENDING_PHOTO_TTL_MS = 24 * 60 * 60_000;

const KEY_PREFIX = 'user-photos';

const notFound = () => new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Photo not found');

/**
 * User photos (v2). Rules:
 * - private: only the owner gets (short-lived) links; admins cannot browse them;
 * - the file goes straight to the private bucket with a presigned PUT (type and size signed);
 * - on confirm the API reads the file, checks it is a real JPEG, removes EXIF/GPS and other
 *   metadata, and runs the moderation hook;
 * - deleting a photo deletes the file at once; account purge deletes all files.
 */
@Injectable()
export class PhotosService {
  private readonly logger = new Logger(PhotosService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly moderation: PhotoModerationService,
    private readonly audit: AuditService,
  ) {}

  async createUploadUrl(
    userId: string,
    input: PhotoUploadUrlInput,
  ): Promise<PhotoUploadUrlResponse> {
    const count = await this.prisma.userPhoto.count({
      where: { userId, status: { in: ['pending', 'active'] } },
    });
    if (count >= USER_PHOTO_MAX_COUNT) {
      throw new ApiError(
        HttpStatus.CONFLICT,
        'CONFLICT',
        `You can keep up to ${USER_PHOTO_MAX_COUNT} photos. Delete some to add new ones.`,
      );
    }
    const storageKey = this.storage.newKey(USER_PHOTO_MIME, new Date(), KEY_PREFIX);
    const uploadUrl = await this.storage.presignPut(
      storageKey,
      USER_PHOTO_MIME,
      input.sizeBytes,
      'private',
    );
    const photo = await this.prisma.userPhoto.create({
      data: { userId, storageKey, sizeBytes: input.sizeBytes },
      select: { id: true },
    });
    return {
      photoId: photo.id,
      uploadUrl,
      headers: { 'Content-Type': USER_PHOTO_MIME },
      expiresInSec: UPLOAD_URL_TTL_SEC,
    };
  }

  async confirm(userId: string, photoId: string): Promise<UserPhoto> {
    const photo = await this.findOwn(userId, photoId);
    if (photo.status === 'active') return this.toDto(photo, false);
    if (photo.status !== 'pending') throw notFound();

    const uploaded = await this.storage.verifyUpload(
      photo.storageKey,
      USER_PHOTO_MIME,
      photo.sizeBytes,
      'private',
    );
    if (!uploaded) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'The uploaded file was not found or does not match',
      );
    }

    const original = await this.storage.getObject(photo.storageKey, 'private');
    let clean: ReturnType<typeof stripJpegMetadata>;
    try {
      clean = stripJpegMetadata(original);
    } catch (e) {
      if (!(e instanceof InvalidJpegError)) throw e;
      await this.discard(photo);
      throw new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'This file is not a photo');
    }
    if (clean.data.length > USER_PHOTO_MAX_BYTES) {
      await this.discard(photo);
      throw new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'The photo is too large');
    }

    if ((await this.moderation.review(clean.data)) === 'blocked') {
      await this.storage.deleteObject(photo.storageKey, 'private');
      await this.prisma.userPhoto.update({ where: { id: photo.id }, data: { status: 'blocked' } });
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'VALIDATION_ERROR',
        'This photo can’t be uploaded because it breaks the photo rules',
      );
    }

    if (clean.changed) {
      await this.storage.putObject(photo.storageKey, clean.data, USER_PHOTO_MIME, 'private');
    }
    const saved = await this.prisma.userPhoto.update({
      where: { id: photo.id },
      data: {
        status: 'active',
        confirmedAt: new Date(),
        sizeBytes: clean.data.length,
        width: clean.width,
        height: clean.height,
      },
    });
    return this.toDto(saved, false);
  }

  async list(userId: string): Promise<{ items: UserPhoto[] }> {
    const [rows, user] = await Promise.all([
      this.prisma.userPhoto.findMany({
        where: { userId, status: 'active' },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { avatarPhotoId: true } }),
    ]);
    return {
      items: await Promise.all(rows.map((r) => this.toDto(r, r.id === user?.avatarPhotoId))),
    };
  }

  async remove(userId: string, photoId: string): Promise<void> {
    const photo = await this.findOwn(userId, photoId);
    await this.discard(photo);
  }

  async setAvatar(userId: string, photoId: string): Promise<void> {
    const photo = await this.findOwn(userId, photoId);
    if (photo.status !== 'active') throw notFound();
    await this.prisma.user.update({ where: { id: userId }, data: { avatarPhotoId: photo.id } });
  }

  async clearAvatar(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { avatarPhotoId: null } });
  }

  /** Legal takedown by an admin (e.g. a court order or police request). Audit-logged. */
  async adminTakedown(actorId: string, photoId: string, reason: string, ip?: string) {
    if (!isUuid(photoId)) throw notFound();
    const photo = await this.prisma.userPhoto.findUnique({ where: { id: photoId } });
    if (!photo) throw notFound();
    await this.discard(photo);
    await this.audit.log({
      actorId,
      ip,
      action: 'user_photo.takedown',
      entityType: 'user_photo',
      entityId: photo.id,
      changes: { ownerId: photo.userId, reason },
    });
  }

  /** For the GDPR export: every active photo with a download link valid for 24 hours. */
  async exportList(userId: string) {
    const rows = await this.prisma.userPhoto.findMany({
      where: { userId, status: 'active' },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(
      rows.map(async (r) => ({
        id: r.id,
        createdAt: r.createdAt.toISOString(),
        width: r.width,
        height: r.height,
        sizeBytes: r.sizeBytes,
        downloadUrl: await this.storage.presignGet(
          r.storageKey,
          'private',
          PHOTO_EXPORT_URL_TTL_SEC,
        ),
        downloadUrlExpiresInSec: PHOTO_EXPORT_URL_TTL_SEC,
      })),
    );
  }

  /**
   * Deletes the files of these users. Returns the ids whose files are all gone; a user
   * whose files could not be deleted is kept and retried by the next daily run, so
   * no file is ever left without its database row.
   */
  async deleteFilesOfUsers(userIds: string[]): Promise<string[]> {
    if (userIds.length === 0) return [];
    const photos = await this.prisma.userPhoto.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, storageKey: true, status: true },
    });
    const failed = new Set<string>();
    for (const p of photos) {
      if (p.status === 'blocked') continue; // file already deleted
      try {
        await this.storage.deleteObject(p.storageKey, 'private');
      } catch (e) {
        failed.add(p.userId);
        this.logger.error({ err: e, key: p.storageKey }, 'Could not delete user photo');
      }
    }
    return userIds.filter((id) => !failed.has(id));
  }

  /** Daily: removes uploads that were started but never confirmed. */
  async purgeStalePending(now = new Date()): Promise<number> {
    const stale = await this.prisma.userPhoto.findMany({
      where: {
        status: 'pending',
        createdAt: { lt: new Date(now.getTime() - PENDING_PHOTO_TTL_MS) },
      },
      take: 1000,
    });
    let count = 0;
    for (const p of stale) {
      try {
        await this.discard(p);
        count++;
      } catch (e) {
        this.logger.error({ err: e, id: p.id }, 'Could not purge pending photo');
      }
    }
    return count;
  }

  private async findOwn(userId: string, photoId: string): Promise<UserPhotoRow> {
    if (!isUuid(photoId)) throw notFound();
    const photo = await this.prisma.userPhoto.findUnique({ where: { id: photoId } });
    // Someone else's photo looks exactly like a missing one.
    if (!photo || photo.userId !== userId) throw notFound();
    return photo;
  }

  /** File first, then the row: a failure leaves a row pointing to nothing, never a lost file. */
  private async discard(photo: UserPhotoRow): Promise<void> {
    if (photo.status !== 'blocked') {
      await this.storage.deleteObject(photo.storageKey, 'private');
    }
    await this.prisma.userPhoto.delete({ where: { id: photo.id } }).catch(() => undefined);
  }

  private async toDto(r: UserPhotoRow, isAvatar: boolean): Promise<UserPhoto> {
    return {
      id: r.id,
      url: await this.storage.presignGet(r.storageKey, 'private', PHOTO_VIEW_URL_TTL_SEC),
      width: r.width,
      height: r.height,
      isAvatar,
      createdAt: r.createdAt.toISOString(),
    };
  }
}
