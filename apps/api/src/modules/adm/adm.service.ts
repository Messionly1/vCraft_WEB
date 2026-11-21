import type { Schema } from '../../contract';
import { AppError } from '../../shared/http/errors';
import { listFor } from '../media';
import { findOwnProfile } from './adm.repository';

export async function getMyArtisanProfile(userId: string): Promise<Schema<'ArtisanProfileSelf'>> {
  const profile = await findOwnProfile(userId);
  // An artisan without a review profile (e.g. created by an Admin) has nothing to show here;
  // the contract only declares 401/403, so answer 403 instead of letting Prisma throw a 500.
  if (!profile) throw new AppError('ERR-AUTH-03', 'Bạn không có quyền thực hiện thao tác này.');
  const submissionIds = profile.submissions.map(({ id }) => id);
  const [workshops, certificates] = await Promise.all([
    listFor('PROFILE_WORKSHOP', submissionIds),
    listFor('PROFILE_CERTIFICATE', submissionIds),
  ]);
  const [latest] = profile.submissions;
  return {
    id: profile.id,
    status: profile.status,
    submittedAt: profile.submittedAt.toISOString(),
    submissionCount: profile.submissionCount,
    ownerName: profile.ownerName,
    nationalIdMasked: '********' + profile.nationalId.slice(-4),
    phone: profile.phone,
    workshopAddress: profile.workshopAddress,
    workshopImages: latest ? (workshops.get(latest.id) ?? []) : [],
    certificateImages: latest ? (certificates.get(latest.id) ?? []) : [],
    ...(profile.status === 'REJECTED' && {
      rejectReason: profile.rejectReason ?? undefined,
      reviewedAt: profile.reviewedAt?.toISOString(),
    }),
  };
}
