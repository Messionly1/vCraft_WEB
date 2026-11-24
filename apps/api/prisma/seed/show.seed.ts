import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { env } from '../../src/config/env';
import { withSuffix } from '../../src/modules/show/show.slug';
import {
  buildFixtures,
  DEMO_OWNER_ID,
  DEMO_SEED,
  demoReferenceDate,
  seedProfile,
} from './seed.data';
import { attachments, prepareDemoImages } from './seed.images';

// Mật khẩu demo của các tài khoản artisanNN@demo.vcraft.vn: ChangSonDemo3306!
export const DEMO_PASSWORD = 'ChangSonDemo3306!';
const BCRYPT_COST = 10;
export const village = {
  lat: env.VILLAGE_CENTER_LAT,
  lng: env.VILLAGE_CENTER_LNG,
  radiusKm: env.VILLAGE_RADIUS_KM,
};

export async function seed(prisma: PrismaClient): Promise<void> {
  const existingOwner = await prisma.user.findUnique({
    where: { id: DEMO_OWNER_ID },
    select: { createdAt: true },
  });
  const asOf = existingOwner ? demoReferenceDate(existingOwner.createdAt) : new Date();
  const profile = seedProfile();
  const { showrooms: fixtures, hiddenShowroomIds } = buildFixtures(
    DEMO_SEED,
    asOf,
    village,
    profile,
  );
  const [media, passwords] = await Promise.all([
    prepareDemoImages(profile === 'demo'),
    Promise.all(fixtures.map(() => bcrypt.hash(DEMO_PASSWORD, BCRYPT_COST))),
  ]);

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(3306, 4)`;
      for (const [index, { user }] of fixtures.entries()) {
        const { id, createdAt, ...fields } = user;
        const data = {
          ...fields,
          role: 'ARTISAN' as const,
          passwordHash: passwords[index]!,
          mustChangePassword: false,
          lockedById: null,
        };
        // Giữ ID tài khoản để nhật ký và dữ liệu RFQ luôn tham chiếu được.
        await tx.user.upsert({ where: { id }, create: { id, createdAt, ...data }, update: data });
      }

      for (const row of media) {
        await tx.mediaAsset.upsert({ where: { id: row.id }, create: row, update: row });
      }

      const showroomIds = fixtures.map(({ showroom }) => showroom.id);
      const existingSlugs = await tx.showroom.findMany({
        where: { slug: { not: null } },
        select: { id: true, slug: true },
      });
      const slugOwners = new Map(existingSlugs.map(({ slug, id }) => [slug, id]));
      const slugsById = new Map(existingSlugs.map(({ slug, id }) => [id, slug]));
      for (const { user, profile, showroom, categories, stages } of fixtures) {
        const data = { ...profile, status: 'APPROVED' as const };
        const { id: profileId } = await tx.artisanProfile.upsert({
          where: { userId: user.id },
          create: { userId: user.id, ...data },
          update: data,
        });
        const snapshot = {
          ownerName: profile.ownerName,
          nationalId: profile.nationalId,
          phone: profile.phone,
          workshopAddress: profile.workshopAddress,
          submittedAt: profile.submittedAt,
          decision: data.status,
          decidedAt: profile.reviewedAt,
        };
        await tx.artisanProfileSubmission.upsert({
          where: { profileId_submissionNo: { profileId, submissionNo: 1 } },
          create: { profileId, submissionNo: 1, ...snapshot },
          update: snapshot,
        });

        const { id, slug: base, ...fields } = showroom;
        let slug = base && (slugsById.get(id) ?? base);
        if (base && slug) {
          for (let suffix = 2; slugOwners.has(slug) && slugOwners.get(slug) !== id; suffix++) {
            slug = withSuffix(base, suffix);
          }
          slugOwners.set(slug, id);
        }
        const categoryRefs = categories.map((name) => ({ name }));
        const stageRefs = stages.map((name) => ({ name }));
        await tx.showroom.upsert({
          where: { id },
          create: {
            id,
            ...fields,
            slug,
            categories: { connect: categoryRefs },
            stages: { connect: stageRefs },
          },
          update: {
            ...fields,
            slug,
            categories: { set: categoryRefs },
            stages: { set: stageRefs },
          },
        });
      }

      // Bộ demo: hộ chỉ có ở bộ perf (từ lần seed trước) về Nháp để rời danh bạ, bản đồ, sản phẩm.
      await tx.showroom.updateMany({
        where: { id: { in: hiddenShowroomIds }, status: 'PUBLISHED' },
        data: { status: 'DRAFT', slug: null, publishedAt: null },
      });

      await tx.mediaAttachment.deleteMany({
        where: { ownerType: 'SHOWROOM_GALLERY', ownerId: { in: showroomIds } },
      });
      await tx.showroomArtisan.deleteMany({ where: { showroomId: { in: showroomIds } } });
      await tx.certificate.deleteMany({ where: { showroomId: { in: showroomIds } } });
      await tx.openingHour.deleteMany({ where: { showroomId: { in: showroomIds } } });
      await tx.showroomArtisan.createMany({
        data: fixtures.flatMap(({ showroom, artisans }) =>
          artisans.map((row) => ({ ...row, showroomId: showroom.id })),
        ),
      });
      await tx.certificate.createMany({
        data: fixtures.flatMap(({ showroom, certificates }) =>
          certificates.map((row) => ({ ...row, showroomId: showroom.id })),
        ),
      });
      await tx.openingHour.createMany({
        data: fixtures.flatMap(({ showroom, hours }) =>
          hours.map((row) => ({ ...row, showroomId: showroom.id })),
        ),
      });
      await tx.mediaAttachment.createMany({
        data: fixtures.flatMap(({ showroom, gallery }) =>
          attachments('SHOWROOM_GALLERY', showroom.id, gallery, showroom.name),
        ),
      });
    },
    { timeout: 60_000 },
  );
}
