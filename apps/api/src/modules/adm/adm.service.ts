import { randomInt } from 'node:crypto';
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
  passwordPolicy,
  startSession,
  type ClientInfo,
  type StartedSession,
} from '../auth';
import { attach, listFor, prepareProfileImages, type ProfileImageFiles } from '../media';
import { notify, notifyMany } from '../ntf';
import { createDraftShowroom } from '../show';
import { admErrors } from './adm.errors';
import { toAdminDetail, toListItem, toSelf, toCreateResult, toAuditItem } from './adm.mapper';
import * as repo from './adm.repository';
import type {
  AdminArtisanInput,
  AuditQuery,
  ListQuery,
  ProfileInput,
  RegisterArtisanInput,
} from './adm.schemas';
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
  if (!profile) throw new AppError('ERR-AUTH-03', 'Bạn không có quyền thực hiện thao tác này.');
  return loadSelfImages(profile);
}

async function loadSelfImages(
  profile: NonNullable<Awaited<ReturnType<typeof repo.findOwnProfile>>>,
) {
  const submissionIds = profile.submissions.map(({ id }) => id);
  const [workshops, certificates] = await Promise.all([
    listFor('PROFILE_WORKSHOP', submissionIds),
    listFor('PROFILE_CERTIFICATE', submissionIds),
  ]);
  const [latest] = profile.submissions;
  return toSelf(
    profile,
    latest ? (workshops.get(latest.id) ?? []) : [],
    latest ? (certificates.get(latest.id) ?? []) : [],
  );
}

const conflictErrors = {
  EMAIL: () => authErrors.create('ERR-AUTH-04'),
  ADMIN_NATIONAL_ID: () => admErrors.create('ERR-ADM-04'),
  ACTIVE_NATIONAL_ID: () => admErrors.create('ERR-ADM-03'),
} as const;

async function assertRegistrable(
  db: Tx | typeof prisma,
  input: { email?: string; nationalId: string },
) {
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
      await notifyAdmins(tx, profileId, input.ownerName);
      return startSession(tx, userId, client);
    });
  } catch (error) {
    await images.discard();
    throwRegistrationError(error);
  }
  return started.finish();
}

async function notifyAdmins(tx: Tx, profileId: string, ownerName: string) {
  const admins = await repo.listAdminIds(tx);
  await notifyMany(
    tx,
    admins.map((recipientId) => ({
      recipientId,
      type: 'NTF_18' as const,
      targetType: 'ARTISAN_PROFILE' as const,
      targetId: profileId,
      summary: 'Có hồ sơ chờ duyệt: ' + ownerName,
    })),
  );
}

function throwRegistrationError(error: unknown): never {
  if (isDuplicateEmail(error)) throw authErrors.create('ERR-AUTH-04');
  if (repo.isDuplicateActiveNationalId(error)) throw admErrors.create('ERR-ADM-03');
  throw error;
}

async function attachSubmissionImages(
  tx: Tx,
  submissionId: string,
  uploaderId: string,
  input: ProfileInput,
) {
  const options = { context: 'PROFILE', uploaderId, max: 5 } as const;
  await attach(tx, 'PROFILE_WORKSHOP', submissionId, input.workshopImages, options);
  await attach(tx, 'PROFILE_CERTIFICATE', submissionId, input.certificateImages ?? [], options);
}

export async function resubmitArtisanProfile(userId: string, input: ProfileInput) {
  const profile = await prisma
    .$transaction(async (tx) => {
      await lockRow(tx, 'User', userId);
      const id = await repo.findProfileId(tx, userId);
      if (!id || !(await lockRow(tx, 'ArtisanProfile', id))) throw admErrors.create('ERR-ADM-08');
      const current = await repo.findForReview(tx, id);
      if (current?.status !== 'REJECTED') throw admErrors.create('ERR-ADM-08');
      await assertRegistrable(tx, input);
      const submission = await repo.recordResubmission(tx, id, current.submissionCount + 1, input);
      await attachSubmissionImages(tx, submission.id, userId, input);
      await notifyAdmins(tx, id, input.ownerName);
      return (await repo.findOwnProfile(userId, tx))!;
    })
    .catch(throwRegistrationError);
  await invalidateUserSnapshot(userId);
  return loadSelfImages(profile);
}

function initialPassword() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  // Rejection sampling keeps each policy-compliant 12-character password equally likely.
  for (;;) {
    const candidate = Array.from({ length: 12 }, () => alphabet[randomInt(alphabet.length)]).join(
      '',
    );
    if (passwordPolicy.safeParse(candidate).success) return candidate;
  }
}

export async function createArtisanByAdmin(actorId: string, input: AdminArtisanInput) {
  await assertRegistrable(prisma, input);
  const password = initialPassword();
  const passwordHash = await hashPassword(password);
  return prisma
    .$transaction(async (tx) => {
      await assertRegistrable(tx, input);
      const { user, submissionId } = await repo.createArtisanAccount(
        tx,
        { ...input, passwordHash },
        actorId,
      );
      await createDraftShowroom(tx, user.id, {
        name: input.ownerName,
        contactPhone: input.phone,
        address: input.workshopAddress,
      });
      await attachSubmissionImages(tx, submissionId, actorId, input);
      await audit(tx, {
        actorId,
        action: 'ARTISAN_CREATE',
        targetType: 'USER',
        targetId: user.id,
        targetLabel: user.email,
      });
      return toCreateResult(user, password);
    })
    .catch(throwRegistrationError);
}

export async function listAuditLogs(query: AuditQuery) {
  const { rows, total } = await repo.listAuditRows(query);
  return toPage(rows.map(toAuditItem), total, query.page, PAGE_SIZE.auditLogs);
}
