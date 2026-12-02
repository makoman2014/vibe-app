import type { Bucket } from '../src/media/storage.service';

/**
 * In-memory stand-in for StorageService (R2) in e2e tests. Same method signatures;
 * "uploading" is done by the test with upload().
 */
export class FakeStorage {
  readonly objects = new Map<string, { body: Buffer; type: string }>();
  failDeletes = false;
  isConfigured = true;
  isPrivateConfigured = true;

  private id(bucket: Bucket, key: string) {
    return `${bucket}:${key}`;
  }

  newKey(mimeType: string, now = new Date(), prefix = 'uploads'): string {
    const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType.split('/')[1];
    return `${prefix}/${now.getUTCFullYear()}/01/${crypto.randomUUID()}.${ext}`;
  }

  /** Signed URL format: https://fake-storage/<bucket>/<key>?op=put&type=..&size=.. */
  async presignPut(key: string, type: string, size: number, bucket: Bucket = 'public') {
    return `https://fake-storage/${bucket}/${key}?op=put&type=${encodeURIComponent(type)}&size=${size}`;
  }

  /** What the app does with the presigned URL. */
  upload(url: string, body: Buffer, type = 'image/jpeg'): void {
    const u = new URL(url);
    const [, bucket, ...rest] = u.pathname.split('/');
    this.objects.set(this.id(bucket as Bucket, rest.join('/')), { body, type });
  }

  async verifyUpload(key: string, type: string, size: number, bucket: Bucket = 'public') {
    const o = this.objects.get(this.id(bucket, key));
    return Boolean(o && o.type === type && o.body.length === size);
  }

  async presignGet(key: string, bucket: Bucket, ttl: number) {
    return `https://fake-storage/${bucket}/${key}?op=get&ttl=${ttl}`;
  }

  async getObject(key: string, bucket: Bucket): Promise<Buffer> {
    const o = this.objects.get(this.id(bucket, key));
    if (!o) throw new Error('NoSuchKey');
    return o.body;
  }

  async putObject(key: string, body: Buffer, type: string, bucket: Bucket) {
    this.objects.set(this.id(bucket, key), { body, type });
  }

  async deleteObject(key: string, bucket: Bucket) {
    if (this.failDeletes) throw new Error('storage down');
    this.objects.delete(this.id(bucket, key));
  }

  has(bucket: Bucket, key: string): boolean {
    return this.objects.has(this.id(bucket, key));
  }
}
