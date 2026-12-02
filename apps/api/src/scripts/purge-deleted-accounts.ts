/**
 * Daily job: erases accounts whose deletion grace period is over (with their photo
 * files), sign-in tokens that have expired, and photo uploads never confirmed
 * (data minimisation).
 * Run: node dist/scripts/purge-deleted-accounts.js (scheduled in Phase 9 deployment).
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PhotosService } from '../photos/photos.service';
import { UsersService } from '../users/users.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  try {
    const users = app.get(UsersService);
    const count = await users.purgeDeletedAccounts();
    const tokens = await users.purgeExpiredTokens();
    const stalePhotoUploads = await app.get(PhotosService).purgeStalePending();
    process.stdout.write(
      `${JSON.stringify({ job: 'purge-deleted-accounts', deleted: count, expiredTokens: tokens, stalePhotoUploads })}\n`,
    );
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
