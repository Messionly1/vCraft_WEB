// API công khai của module SHOW cho module khác (design §3.3). Phụ trách: Trí.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-SHOW-01 (createDraftShowroom, getShowroomRefs hạn 24/11;
// findMatchingArtisanIds, isMatch hạn 26/11). Không đổi chữ ký.
import type { Schema } from '../../contract';
import type { Tx } from '../../shared/db/prisma';

export type ShowroomRef = Schema<'ShowroomRef'>;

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
export async function getShowroomRefs(_userIds: string[]): Promise<Map<string, ShowroomRef>> {
  return new Map();
}

export interface MatchCriteria {
  categoryId: string;
  stageIds: string[];
  referenceProductId?: string | null;
}

/** userId của các Artisan Đã duyệt, không khóa, có danh mục / công đoạn chuyên môn trùng (FR-RFQ-05) */
export async function findMatchingArtisanIds(_tx: Tx, _criteria: MatchCriteria): Promise<string[]> {
  return [];
}

/** Hộ có phù hợp với yêu cầu không (nhãn "Phù hợp với xưởng của bạn") */
export async function isMatch(_artisanId: string, _request: MatchCriteria): Promise<boolean> {
  return false;
}
