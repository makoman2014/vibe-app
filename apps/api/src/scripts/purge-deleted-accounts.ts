/**
 * Daily job: erases accounts whose deletion grace period is over.
 * Run: node dist/scripts/purge-deleted-accounts.js (scheduled in Phase 9 deployment).
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/users.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  try {
    const count = await app.get(UsersService).purgeDeletedAccounts();
    process.stdout.write(`${JSON.stringify({ job: 'purge-deleted-accounts', deleted: count })}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
