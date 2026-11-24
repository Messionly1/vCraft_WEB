import type { PrismaClient } from '@prisma/client';
import { articles } from './news.data';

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
    const now = Date.now();
    for (const { id, author, daysAgo, ...article } of articles) {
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
  });
}
