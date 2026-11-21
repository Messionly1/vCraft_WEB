import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { passwordPolicy } from '../../src/modules/auth/auth.schemas';

export async function seed(prisma: Pick<PrismaClient, 'user'>): Promise<void> {
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'admin2026';
  if (!passwordPolicy.safeParse(password).success) {
    throw new Error('SEED_ADMIN_PASSWORD must meet the registration password policy.');
  }
  for (const [email, displayName, adminNationalId] of [
    ['admin1@vcraft.local', 'Admin 1', '001200000001'],
    ['admin2@vcraft.local', 'Admin 2', '001200000002'],
  ] as const) {
    const admin = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        displayName,
        adminNationalId,
        role: 'ADMIN',
        passwordHash: await bcrypt.hash(password, 10),
      },
      select: { role: true, adminNationalId: true },
    });
    if (admin.role !== 'ADMIN' || admin.adminNationalId !== adminNationalId) {
      throw new Error(`Seed identity conflict for ${email}.`);
    }
  }
}
