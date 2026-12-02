import { z } from 'zod';

/**
 * User photos (v2). Private to their owner: never public, never shown to other users.
 * The app converts every photo to JPEG (which also drops EXIF/GPS) before upload;
 * the API checks the file again and removes any metadata that is left.
 */
export const USER_PHOTO_MIME = 'image/jpeg' as const;
export const USER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
/** Longest side after the app resizes the photo. */
export const USER_PHOTO_MAX_DIMENSION = 2048;
/** Per account, counting photos that are still uploading. */
export const USER_PHOTO_MAX_COUNT = 200;

export const photoUploadUrlSchema = z.object({
  mimeType: z.literal(USER_PHOTO_MIME),
  sizeBytes: z.number().int().min(1).max(USER_PHOTO_MAX_BYTES),
  /** The user accepted the photo rules (only themselves or people who agreed, no nudity). */
  consent: z.literal(true),
});
export type PhotoUploadUrlInput = z.infer<typeof photoUploadUrlSchema>;

export interface PhotoUploadUrlResponse {
  photoId: string;
  uploadUrl: string;
  /** Headers the app must send with the PUT request. */
  headers: Record<string, string>;
  expiresInSec: number;
}

export const setAvatarSchema = z.object({ photoId: z.string().uuid() });
export type SetAvatarInput = z.infer<typeof setAvatarSchema>;

export interface UserPhoto {
  id: string;
  /** Short-lived signed link; do not store it. */
  url: string;
  width: number | null;
  height: number | null;
  isAvatar: boolean;
  createdAt: string;
}

export const adminPhotoTakedownSchema = z.object({ reason: z.string().trim().min(3).max(300) });
export type AdminPhotoTakedownInput = z.infer<typeof adminPhotoTakedownSchema>;
