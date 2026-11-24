// API công khai của module SHOW cho module khác (design §3.3). Phụ trách: Trí.
import type { Schema } from '../../contract';
import type { Tx } from '../../shared/db/prisma';
import { diffDays, vnDate } from '../../shared/time/vn';
import { toShowroomCard, toShowroomRef } from './show.mapper';
import * as repository from './show.repository';
import { idSchema } from './show.schemas';

export type ShowroomRef = Schema<'ShowroomRef'>;

export async function listFeaturedShowrooms(
  n: number,
  now = new Date(),
): Promise<Schema<'ShowroomCard'>[]> {
  if (!Number.isSafeInteger(n) || n <= 0) return [];
  const rows = await repository.listPublicShowroomCards();
  if (!rows.length) return [];
  const day = diffDays('1970-01-01', vnDate(now));
  const offset = (((day * n) % rows.length) + rows.length) % rows.length;
  const size = Math.min(n, rows.length);
  const selected = rows.slice(offset, offset + size);
  return selected.concat(rows.slice(0, size - selected.length)).map(toShowroomCard);
}

export interface DraftShowroomInput {
  name: string;
  contactPhone: string;
  address: string;
}

/** Tạo showroom Nháp khi hồ sơ được duyệt hoặc Admin tạo hộ (A2, A3). Gọi trong transaction của adm. */
export async function createDraftShowroom(
  tx: Tx,
  userId: string,
  input: DraftShowroomInput,
): Promise<{ id: string }> {
  // Bản khung đã đủ dùng; Trí bổ sung khởi tạo 7 dòng giờ mở cửa nếu cần (FR-SHOW-06).
  const showroom = await tx.showroom.create({
    data: {
      ownerId: userId,
      name: input.name,
      contactPhone: input.contactPhone,
      address: input.address,
    },
    select: { id: true },
  });
  return showroom;
}

/** Tên hộ + slug (vắng slug khi chưa công khai hoặc hộ bị khóa), theo userId của chủ hộ */
export async function getShowroomRefs(userIds: string[]): Promise<Map<string, ShowroomRef>> {
  const keys = userIds.flatMap((id) => {
    const parsed = idSchema.safeParse(id);
    return parsed.success ? [parsed.data] : [];
  });
  if (!keys.length) return new Map();
  const rows = await repository.findRefs([...new Set(keys)]);
  const refs = new Map(rows.map((row) => [row.ownerId, toShowroomRef(row)]));
  const result = new Map<string, ShowroomRef>();
  for (const id of userIds) {
    const ref = refs.get(id.toLowerCase());
    if (ref) result.set(id, ref);
  }
  return result;
}

export interface MatchCriteria {
  categoryId: string;
  stageIds: string[];
  referenceProductId?: string | null;
}

export interface MatchCandidate extends MatchCriteria {
  id: string;
}

/** userId của các Artisan đã duyệt và phù hợp theo danh mục, công đoạn hoặc sản phẩm mẫu. */
export async function findMatchingArtisanIds(tx: Tx, criteria: MatchCriteria): Promise<string[]> {
  const rows = await repository.findMatchingOwners(tx, criteria);
  return rows.map(({ ownerId }) => ownerId);
}

/** Hộ có phù hợp với yêu cầu không (nhãn "Phù hợp với xưởng của bạn") */
export async function isMatch(artisanId: string, request: MatchCriteria): Promise<boolean> {
  if (!idSchema.safeParse(artisanId).success) return false;
  return Boolean(await repository.findMatchingShowroom(artisanId, request));
}

/** Batch equivalent of isMatch for request boards; avoids one SHOW query per RFQ. */
export async function findMatchingRequestIds(
  artisanId: string,
  requests: MatchCandidate[],
): Promise<Set<string>> {
  if (!idSchema.safeParse(artisanId).success || requests.length === 0) return new Set();
  const profile = await repository.findMatchProfile(artisanId);
  if (!profile) return new Set();

  const categoryIds = new Set(profile.categories.map(({ id }) => id));
  const stageIds = new Set(profile.stages.map(({ id }) => id));
  const productIds = new Set(profile.products.map(({ id }) => id));
  return new Set(
    requests.flatMap((request) => {
      const matches =
        categoryIds.has(request.categoryId) ||
        request.stageIds.some((id) => stageIds.has(id)) ||
        (request.referenceProductId != null && productIds.has(request.referenceProductId));
      return matches ? [request.id] : [];
    }),
  );
}

// Used by MAP (TASK-MAP-01): same public-showroom rule, open-now rule and category filter check as the showroom pages.
export { isShowroomOpen } from './show.mapper';
export { arePublicFiltersValid, listMapPinRows, type MapPinRow } from './show.repository';
