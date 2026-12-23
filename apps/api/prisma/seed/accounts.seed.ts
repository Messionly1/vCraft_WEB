import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { artisans, buyers, DEMO_BUYER_IDS } from './accounts.data';
import { fixtureId, imageId } from './seed.data';
import { attachments } from './seed.images';
import { DEMO_PASSWORD } from './show.seed';

const day = 86_400_000;

export async function seed(prisma: PrismaClient): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await prisma.$transaction(
    async (tx) => {
      const now = new Date();
      const firstBuyer = await tx.user.findUnique({
        where: { id: DEMO_BUYER_IDS[0]! },
        select: { createdAt: true },
      });
      // Preserve historical decision dates while keeping the pending queue relative to today.
      const reference = firstBuyer?.createdAt ?? now;
      const admin1 = await tx.user.findUniqueOrThrow({ where: { email: 'admin1@vcraft.local' } });
      const admin2 = await tx.user.findUniqueOrThrow({ where: { email: 'admin2@vcraft.local' } });
      const reviewers = { admin1: admin1.id, admin2: admin2.id };

      for (const { id, ...buyer } of buyers) {
        const locked = buyer.status === 'LOCKED';
        const data = {
          ...buyer,
          role: 'BUYER' as const,
          passwordHash,
          lockedById: locked ? admin1.id : null,
          lockedAt: locked ? reference : null,
          lockReason: locked ? 'Tạm khóa theo yêu cầu của đại diện công ty.' : null,
        };
        await tx.user.upsert({
          where: { id },
          create: { id, ...data, createdAt: reference },
          update: data,
        });
      }

      const photoIds = [imageId('SHOWROOM', 0), imageId('SHOWROOM', 1)];
      const photoCount = await tx.mediaAsset.count({ where: { id: { in: photoIds } } });
      for (const { id, profileId, email, history, ...identity } of artisans) {
        const latest = history[history.length - 1]!;
        const approved = latest.decision === 'APPROVED';
        const user = {
          email,
          role: 'ARTISAN' as const,
          passwordHash,
          displayName: identity.ownerName,
          phone: identity.phone,
          mustChangePassword: approved,
          status: 'ACTIVE' as const,
          lockedAt: null,
          lockReason: null,
          lockedById: null,
        };
        const createdAt = new Date(reference.getTime() - history[0]!.daysAgo * day);
        await tx.user.upsert({ where: { id }, create: { id, ...user, createdAt }, update: user });

        const submissions = history.map((row) => {
          const base = row.decision === 'PENDING' ? now : reference;
          const submittedAt = new Date(base.getTime() - row.daysAgo * day);
          const decidedAt = row.reviewer
            ? new Date(submittedAt.getTime() + (approved ? 0 : day))
            : null;
          return {
            ...identity,
            id: row.id,
            submissionNo: row.submissionNo,
            submittedAt,
            decision: row.decision,
            decidedAt,
            decidedById: row.reviewer ? reviewers[row.reviewer] : null,
            reason: row.reason ?? null,
          };
        });
        const current = submissions[submissions.length - 1]!;
        const profile = {
          ...identity,
          status: current.decision,
          submissionCount: submissions.length,
          submittedAt: current.submittedAt,
          reviewedAt: current.decidedAt,
          reviewedById: current.decidedById,
          rejectReason: current.reason,
          activeNationalId: current.decision === 'REJECTED' ? null : identity.nationalId,
        };
        await tx.artisanProfile.upsert({
          where: { id: profileId },
          create: { id: profileId, userId: id, createdAt, ...profile },
          update: profile,
        });
        for (const submission of submissions) {
          await tx.artisanProfileSubmission.upsert({
            where: { id: submission.id },
            create: { profileId, ...submission },
            update: submission,
          });
          if (photoCount === photoIds.length) {
            await tx.mediaAttachment.createMany({
              data: attachments(
                'PROFILE_WORKSHOP',
                submission.id,
                photoIds,
                `Xưởng của ${identity.ownerName}`,
              ),
              skipDuplicates: true,
            });
          }
          // createArtisanByAdmin records ARTISAN_CREATE only (below), not a profile decision.
          if (submission.decidedById && submission.decidedAt && !approved) {
            const auditId = fixtureId(`decision:${submission.id}`);
            await tx.auditLog.upsert({
              where: { id: auditId },
              update: {},
              create: {
                id: auditId,
                actorId: submission.decidedById,
                createdAt: submission.decidedAt,
                action: submission.decision === 'APPROVED' ? 'PROFILE_APPROVE' : 'PROFILE_REJECT',
                targetType: 'ARTISAN_PROFILE',
                targetId: profileId,
                targetLabel: email,
                reason: submission.reason,
              },
            });
          }
        }
        if (!approved) {
          // A demo run may have approved this profile (K1), which created a draft showroom and
          // sent NTF-16. The profile goes back to the queue here, so drop both: otherwise the next
          // approval fails on Showroom.ownerId (unique) with HTTP 500.
          const stale = await tx.showroom.findUnique({
            where: { ownerId: id },
            select: { id: true, _count: { select: { products: true, batches: true } } },
          });
          if (stale) {
            if (stale._count.products || stale._count.batches) {
              throw new Error(
                `${email}: showroom from an earlier approval has products or batches; remove them before reseeding`,
              );
            }
            await tx.mediaAttachment.deleteMany({
              where: { ownerType: 'SHOWROOM_GALLERY', ownerId: stale.id },
            });
            await tx.showroom.delete({ where: { id: stale.id } });
          }
          await tx.notification.deleteMany({ where: { recipientId: id } });
        }
        if (approved) {
          const showroom = {
            name: `Xưởng quạt ${identity.ownerName}`,
            contactPhone: identity.phone,
            status: 'DRAFT' as const,
            slug: null,
            publishedAt: null,
          };
          await tx.showroom.upsert({
            where: { ownerId: id },
            create: { id: fixtureId(`showroom:${id}`), ownerId: id, ...showroom },
            update: showroom,
          });
          const auditId = fixtureId(`artisan-create:${id}`);
          await tx.auditLog.upsert({
            where: { id: auditId },
            update: {},
            create: {
              id: auditId,
              actorId: admin1.id,
              action: 'ARTISAN_CREATE',
              createdAt,
              targetType: 'USER',
              targetId: id,
              targetLabel: email,
            },
          });
        }
      }
    },
    { timeout: 60_000 },
  );
}
