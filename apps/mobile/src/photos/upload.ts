import {
  USER_PHOTO_MAX_BYTES,
  USER_PHOTO_MAX_DIMENSION,
  USER_PHOTO_MIME,
  type UserPhoto,
} from '@vibe/shared';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { Endpoints } from '../api/endpoints';

export class PhotoTooLargeError extends Error {
  constructor() {
    super('This photo is too large. Try another one.');
  }
}

export class UploadFailedError extends Error {
  constructor() {
    super('The upload didn’t finish. Check your connection and try again.');
  }
}

/** Longest side at most USER_PHOTO_MAX_DIMENSION, keeping the aspect ratio. */
export function fitWithin(width: number, height: number, max = USER_PHOTO_MAX_DIMENSION) {
  if (width <= max && height <= max) return null;
  return width >= height ? { width: max } : { height: max };
}

/** What the image picker returns (size in pixels). */
export interface PickedPhoto {
  uri: string;
  width: number;
  height: number;
}

interface Prepared {
  uri: string;
  blob: Blob;
}

export interface UploadDeps {
  /** Re-encode as JPEG: this drops EXIF/GPS and other metadata on the device. */
  toJpeg: (photo: PickedPhoto, quality: number) => Promise<string>;
  fetchFn: typeof fetch;
}

const defaultDeps: UploadDeps = {
  toJpeg: async ({ uri, width, height }, quality) => {
    const ctx = ImageManipulator.manipulate(uri);
    const size = fitWithin(width, height);
    if (size) ctx.resize(size);
    const image = await ctx.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: quality });
    return saved.uri;
  },
  fetchFn: (...args) => fetch(...args),
};

async function prepare(photo: PickedPhoto, deps: UploadDeps): Promise<Prepared> {
  // Lower the quality step by step if a photo is still too large.
  for (const quality of [0.8, 0.6, 0.4]) {
    const jpegUri = await deps.toJpeg(photo, quality);
    const blob = await (await deps.fetchFn(jpegUri)).blob();
    if (blob.size <= USER_PHOTO_MAX_BYTES) return { uri: jpegUri, blob };
  }
  throw new PhotoTooLargeError();
}

/**
 * Photo from the camera or library → JPEG without metadata → private storage.
 * 1. ask the API for a one-time upload link (the user accepted the photo rules)
 * 2. PUT the file straight to storage
 * 3. confirm: the API checks the file and removes any metadata left.
 */
export async function uploadPhoto(
  ep: Pick<Endpoints, 'photoUploadUrl' | 'confirmPhoto'>,
  photo: PickedPhoto,
  deps: UploadDeps = defaultDeps,
): Promise<UserPhoto> {
  const { blob } = await prepare(photo, deps);
  const target = await ep.photoUploadUrl({
    mimeType: USER_PHOTO_MIME,
    sizeBytes: blob.size,
    consent: true,
  });
  let res: Response;
  try {
    res = await deps.fetchFn(target.uploadUrl, {
      method: 'PUT',
      headers: target.headers,
      body: blob,
    });
  } catch {
    throw new UploadFailedError();
  }
  if (!res.ok) throw new UploadFailedError();
  return ep.confirmPhoto(target.photoId);
}
