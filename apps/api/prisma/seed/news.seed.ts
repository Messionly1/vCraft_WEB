import type { PrismaClient } from '@prisma/client';
import { articles, newsImages, RETIRED_NEWS_IDS } from './news.data';
import { workshopImageId } from './seed.data';
import { attachments } from './seed.images';

export async function seed(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const admin1 = await tx.user.findUniqueOrThrow({
      where: { email: 'admin1@vcraft.local' },
      select: { id: true },
    });
    const admin2 = await tx.user.findUniqueOrThrow({
      where: { email: 'admin2@vcraft.local' },
      select: { id: true },
    });
    const authors = { admin1, admin2 };
    await tx.mediaAttachment.deleteMany({
      where: { ownerType: 'NEWS', ownerId: { in: RETIRED_NEWS_IDS } },
    });
    await tx.news.deleteMany({ where: { id: { in: RETIRED_NEWS_IDS } } });
    const now = Date.now();
    for (const { id, author, daysAgo, images: _images, ...article } of articles) {
      const publishedAt = daysAgo === null ? null : new Date(now - daysAgo * 86_400_000);
      const data = {
        ...article,
        authorId: authors[author].id,
        publishedAt,
        pinnedAt: article.isPinned ? publishedAt : null,
      };
      await tx.news.upsert({
        where: { id },
        create: { id, ...data, createdAt: publishedAt ?? new Date(now) },
        update: data,
      });
    }
    await tx.mediaAttachment.deleteMany({
      where: { ownerType: 'NEWS', ownerId: { in: articles.map(({ id }) => id) } },
    });
    const media = await tx.mediaAsset.findMany({
      where: { id: { in: newsImages().map(workshopImageId) } },
      select: { id: true },
    });
    const existingIds = new Set(media.map(({ id }) => id));
    const data = articles.flatMap(({ id, images, title }) => {
      const ids = images.map(workshopImageId).filter((mediaId) => existingIds.has(mediaId));
      return attachments('NEWS', id, ids, title);
    });
    if (data.length > 0) await tx.mediaAttachment.createMany({ data });
  });
}
