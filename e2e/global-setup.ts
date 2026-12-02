import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

/** Accounts and media the tests rely on. Idempotent, so it can run on a reused database. */
export const E2E = {
  admin: { email: 'e2e-admin@e2e.vibe.test', password: 'e2e admin password' },
  user: { email: 'e2e-user@e2e.vibe.test', password: 'e2e user password' },
  ownedCoverSource: 'E2E owned cover',
};

export default async function globalSetup(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    for (const [role, acc] of [
      ['admin', E2E.admin],
      ['user', E2E.user],
    ] as const) {
      const passwordHash = await argon2.hash(acc.password, { type: argon2.argon2id });
      await prisma.user.upsert({
        where: { email: acc.email },
        create: {
          email: acc.email,
          passwordHash,
          role,
          ageConfirmedAt: new Date(),
          termsAcceptedAt: new Date(),
          termsVersion: 'e2e',
        },
        update: { passwordHash, role, deletionRequestedAt: null },
      });
    }
    const existing = await prisma.mediaAsset.findFirst({ where: { source: E2E.ownedCoverSource } });
    if (existing) {
      await prisma.mediaAsset.update({
        where: { id: existing.id },
        data: { altText: E2E.ownedCoverSource },
      });
    } else {
      await prisma.mediaAsset.create({
        data: {
          storageKey: 'uploads/e2e/owned-cover.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 1000,
          source: E2E.ownedCoverSource,
          altText: E2E.ownedCoverSource,
          license: 'owned',
        },
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}
