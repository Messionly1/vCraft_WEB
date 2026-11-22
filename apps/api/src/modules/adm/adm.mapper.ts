import type { Schema } from '../../contract';
import type { findDetail, findForReview } from './adm.repository';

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
