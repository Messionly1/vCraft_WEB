import { prisma } from '../../shared/db/prisma';

export function findOwnProfile(userId: string) {
  return prisma.artisanProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      submissionCount: true,
      rejectReason: true,
      reviewedAt: true,
      ownerName: true,
      nationalId: true,
      phone: true,
      workshopAddress: true,
      submissions: { orderBy: { submissionNo: 'desc' }, take: 1, select: { id: true } },
    },
  });
}
