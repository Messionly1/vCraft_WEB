import type { Schema } from '../../contract';
import { lockRow, withTx } from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import { PAGE_SIZE, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { prisma, type Tx } from '../../shared/db/prisma';
import {
  authErrors,
  hashPassword,
  invalidateUserSnapshot,
  isDuplicateEmail,
  startSession,
  type ClientInfo,
  type StartedSession,
} from '../auth';
import { listFor, prepareProfileImages, type ProfileImageFiles } from '../media';
import { notify, notifyMany } from '../ntf';
import { createDraftShowroom } from '../show';
import { admErrors } from './adm.errors';
import { toAdminDetail, toListItem } from './adm.mapper';
import * as repo from './adm.repository';
import type { ListQuery, RegisterArtisanInput } from './adm.schemas';
import { audit } from './index';

export async function listArtisanProfiles(query: ListQuery) {
  const { rows, total } = await repo.listProfiles(query);
  return toPage(rows.map(toListItem), total, query.page, PAGE_SIZE.admin);
}

export async function getArtisanProfile(id: string) {
  const profile = await repo.findDetail(id);
  if (!profile) throw sysErrors.create('ERR-SYS-01');
  const current = profile.submissions[0];
  if (!current) return toAdminDetail(profile, [], []);
  const [workshop, certificates] = await Promise.all([
    listFor('PROFILE_WORKSHOP', [current.id]),
    listFor('PROFILE_CERTIFICATE', [current.id]),
  ]);
  return toAdminDetail(profile, workshop.get(current.id) ?? [], certificates.get(current.id) ?? []);
}

export async function reviewProfile(id: string, actorId: string, review: repo.Review) {
  const item = await withTx(async (tx) => {
    if (!(await lockRow(tx, 'ArtisanProfile', id))) throw sysErrors.create('ERR-SYS-01');
    const profile = await repo.findForReview(tx, id);
    if (!profile) throw sysErrors.create('ERR-SYS-01');
    if (profile.status !== 'PENDING') throw admErrors.create('ERR-ADM-07');
    if (profile.user.status === 'LOCKED') throw admErrors.create('ERR-ADM-12');

    const updated = await repo.recordReview(tx, id, actorId, review);
    const { userId, ownerName, phone, workshopAddress } = updated;
    const auditTarget = {
      actorId,
      targetType: 'ARTISAN_PROFILE',
      targetId: id,
      targetLabel: ownerName,
    } as const;
    if (review.status === 'APPROVED') {
      const showroom = await createDraftShowroom(tx, userId, {
        name: ownerName,
        contactPhone: phone,
        address: workshopAddress,
      });
      await audit(tx, { ...auditTarget, action: 'PROFILE_APPROVE' });
      await notify(tx, {
        recipientId: userId,
        type: 'NTF_16',
        targetType: 'SHOWROOM',
        targetId: showroom.id,
        summary: 'Hồ sơ của bạn đã được duyệt. Hãy bắt đầu dựng showroom',
      });
    } else {
      await audit(tx, { ...auditTarget, action: 'PROFILE_REJECT', reason: review.reason });
      await notify(tx, {
        recipientId: userId,
        type: 'NTF_17',
        targetType: 'ARTISAN_PROFILE',
        targetId: id,
        summary: 'Hồ sơ của bạn chưa được duyệt. Lý do: ' + review.reason,
      });
    }
    return toListItem(updated);
  });
  await invalidateUserSnapshot(item.userId);
  return item;
}

export async function getMyArtisanProfile(userId: string): Promise<Schema<'ArtisanProfileSelf'>> {
  const profile = await repo.findOwnProfile(userId);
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

const conflictErrors = {
  EMAIL: () => authErrors.create('ERR-AUTH-04'),
  ADMIN_NATIONAL_ID: () => admErrors.create('ERR-ADM-04'),
  ACTIVE_NATIONAL_ID: () => admErrors.create('ERR-ADM-03'),
} as const;

async function assertRegistrable(db: Tx | typeof prisma, input: RegisterArtisanInput) {
  const conflict = await repo.findRegistrationConflict(db, input.email, input.nationalId);
  if (conflict) throw conflictErrors[conflict]();
}

/**
 * FR-ADM-01 (A1): account + PENDING profile + images + NTF-18 to every Admin, atomically; then a session.
 * Text fields and "at least one workshop image" (ERR-ADM-05) are validated by the controller.
 */
export async function registerArtisan(
  input: RegisterArtisanInput,
  files: ProfileImageFiles,
  client: ClientInfo,
) {
  // Cheap checks first, so a duplicate does not pay for image processing; the transaction re-checks.
  await assertRegistrable(prisma, input);
  const passwordHash = await hashPassword(input.password);
  const images = await prepareProfileImages(files);
  let started: StartedSession;
  try {
    // Not withTx: images.attach may run only once, so this callback must never be retried.
    started = await prisma.$transaction(async (tx) => {
      await assertRegistrable(tx, input);
      const { userId, profileId, submissionId } = await repo.createArtisanAccount(tx, {
        ...input,
        passwordHash,
      });
      await images.attach(tx, userId, submissionId);
      const admins = await repo.listAdminIds(tx);
      await notifyMany(
        tx,
        admins.map((recipientId) => ({
          recipientId,
          type: 'NTF_18' as const,
          targetType: 'ARTISAN_PROFILE' as const,
          targetId: profileId,
          summary: 'Có hồ sơ chờ duyệt: ' + input.ownerName,
        })),
      );
      return startSession(tx, userId, client);
    });
  } catch (error) {
    await images.discard();
    if (isDuplicateEmail(error)) throw authErrors.create('ERR-AUTH-04');
    if (repo.isDuplicateActiveNationalId(error)) throw admErrors.create('ERR-ADM-03');
    throw error;
  }
  return started.finish();
}
