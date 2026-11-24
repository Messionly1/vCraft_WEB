import { expect, it } from 'vitest';
import { describeDb } from '../../test';
import { prisma } from '../../src/shared/db/prisma';
import { artisans } from './accounts.data';
import { runSeed } from './index';

async function counts() {
  return Promise.all([
    prisma.user.count(),
    prisma.artisanProfile.count(),
    prisma.artisanProfileSubmission.count(),
    prisma.showroom.count(),
    prisma.auditLog.count(),
    prisma.news.count(),
    prisma.mediaAttachment.count(),
  ]);
}

describeDb('TASK-SYS-06 demo seed', () => {
  it('preserves row counts and decision history across two runs without showroom media', async () => {
    const steps = ['auth', 'accounts', 'news'];
    await runSeed(prisma, steps);
    const first = await counts();
    // Audit: 3 PROFILE_REJECT + 1 ARTISAN_CREATE (the admin-created account has no PROFILE_APPROVE).
    expect(first).toEqual([14, 6, 8, 1, 4, 12, 0]);
    const audit = await prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
    await runSeed(prisma, steps);
    expect(await counts()).toEqual(first);
    expect(await prisma.auditLog.findMany({ orderBy: { id: 'asc' } })).toEqual(audit);

    for (const artisan of artisans) {
      const profile = await prisma.artisanProfile.findUniqueOrThrow({
        where: { userId: artisan.id },
        include: { submissions: { orderBy: { submissionNo: 'asc' } } },
      });
      expect(profile.submissionCount).toBe(artisan.history.length);
      expect(profile.submissions.map((row) => row.decision)).toEqual(
        artisan.history.map((row) => row.decision),
      );
      expect(profile.status).toBe(profile.submissions[profile.submissionCount - 1]!.decision);
      expect(profile.activeNationalId).toBe(
        profile.status === 'REJECTED' ? null : artisan.nationalId,
      );
      for (const row of profile.submissions.filter((item) => item.decision === 'REJECTED')) {
        expect(audit).toContainEqual(
          expect.objectContaining({
            action: 'PROFILE_REJECT',
            actorId: row.decidedById,
            createdAt: row.decidedAt,
            targetType: 'ARTISAN_PROFILE',
            targetId: profile.id,
            targetLabel: artisan.email,
            reason: row.reason,
          }),
        );
      }
    }
    expect(
      await prisma.news.count({
        where: { isPinned: true, pinnedAt: { not: null }, status: 'PUBLISHED' },
      }),
    ).toBe(2);
    expect(await prisma.news.count({ where: { publishedAt: null, status: 'DRAFT' } })).toBe(1);
  }, 30_000);
});
