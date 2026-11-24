import type { Schema } from '../../contract';
import type {
  createArtisanAccount,
  findDetail,
  findForReview,
  listAuditRows,
  findOwnProfile,
} from './adm.repository';

type Profile = NonNullable<Awaited<ReturnType<typeof findForReview>>>;
type Detail = NonNullable<Awaited<ReturnType<typeof findDetail>>>;

export function toListItem(profile: Profile): Schema<'ArtisanProfileListItem'> {
  return {
    id: profile.id,
    userId: profile.userId,
    ownerName: profile.ownerName,
    email: profile.user.email,
    nationalIdMasked: '********' + profile.nationalId.slice(-4),
    workshopAddress: profile.workshopAddress,
    submittedAt: profile.submittedAt.toISOString(),
    submissionCount: profile.submissionCount,
    status: profile.status,
    accountStatus: profile.user.status,
  };
}

export function toAdminDetail(
  profile: Detail,
  workshopImages: Schema<'ImageRef'>[],
  certificateImages: Schema<'ImageRef'>[],
): Schema<'ArtisanProfileAdminDetail'> {
  return {
    id: profile.id,
    userId: profile.userId,
    email: profile.user.email,
    status: profile.status,
    accountStatus: profile.user.status,
    ...(profile.user.lockReason != null && { lockReason: profile.user.lockReason }),
    ownerName: profile.ownerName,
    nationalId: profile.nationalId,
    phone: profile.phone,
    workshopAddress: profile.workshopAddress,
    submittedAt: profile.submittedAt.toISOString(),
    submissionCount: profile.submissionCount,
    workshopImages,
    certificateImages,
    submissions: profile.submissions.map((submission) => ({
      submissionNo: submission.submissionNo,
      submittedAt: submission.submittedAt.toISOString(),
      decision: submission.decision,
      ...(submission.decidedBy && { decidedByName: submission.decidedBy.displayName }),
      ...(submission.decidedAt && { decidedAt: submission.decidedAt.toISOString() }),
      ...(submission.reason != null && { reason: submission.reason }),
    })),
  };
}

export function toCreateResult(
  user: Awaited<ReturnType<typeof createArtisanAccount>>['user'],
  initialPassword: string,
): Schema<'AdminCreateArtisanResult'> {
  const { id, email, displayName, role, status, createdAt } = user;
  return {
    initialPassword,
    user: {
      id,
      email,
      displayName,
      role,
      status,
      createdAt: createdAt.toISOString(),
      artisanProfileStatus: 'APPROVED',
    },
  };
}

export function toAuditItem(
  row: Awaited<ReturnType<typeof listAuditRows>>['rows'][number],
): Schema<'AuditLogItem'> {
  const { id, actor, action, targetId, targetLabel, targetType, reason, createdAt } = row;
  return {
    id,
    actor,
    action,
    targetId,
    targetLabel,
    targetType,
    ...(reason !== null && { reason }),
    createdAt: createdAt.toISOString(),
  };
}

export function toSelf(
  profile: NonNullable<Awaited<ReturnType<typeof findOwnProfile>>>,
  workshopImages: Schema<'ImageRef'>[],
  certificateImages: Schema<'ImageRef'>[],
): Schema<'ArtisanProfileSelf'> {
  return {
    id: profile.id,
    status: profile.status,
    submittedAt: profile.submittedAt.toISOString(),
    submissionCount: profile.submissionCount,
    ownerName: profile.ownerName,
    nationalIdMasked: '********' + profile.nationalId.slice(-4),
    phone: profile.phone,
    workshopAddress: profile.workshopAddress,
    workshopImages,
    certificateImages,
    ...(profile.status === 'REJECTED' && {
      rejectReason: profile.rejectReason ?? undefined,
      reviewedAt: profile.reviewedAt?.toISOString(),
    }),
  };
}
