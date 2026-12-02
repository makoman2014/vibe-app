import { PrismaClient } from '@prisma/client';

/** Remove accounts created by the tests (their saves, reactions and collections cascade). */
export default async function globalTeardown(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await prisma.user.deleteMany({ where: { email: { startsWith: 'e2e-mobile-' } } });
    await prisma.contentItem.deleteMany({ where: { slug: { startsWith: 'e2e-pose-' } } });
  } finally {
    await prisma.$disconnect();
  }
}
