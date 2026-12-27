// "Bến sông phần việc": bốn trạng thái của phần việc (BRULE-28 … 32) là bốn bến dọc một dòng sông,
// thuyền chở bó quạt đậu ở bến ứng với trạng thái hiện tại. Phần tính toán thuần, tách ra để test.
import type { Schemas } from '../../../shared/api/client';

export type AllotmentStatus = Schemas['AllotmentStatus'];

export type Wharf = {
  status: AllotmentStatus;
  /** Tên bến, chỉ để kể chuyện; nhãn trạng thái chính thức vẫn lấy từ STATUS.allotment. */
  name: string;
};

export const WHARVES: readonly Wharf[] = [
  { status: 'AWARDED', name: 'Bến nhận việc' },
  { status: 'IN_PRODUCTION', name: 'Bến xưởng' },
  { status: 'HANDED_OVER', name: 'Bến giao hàng' },
  { status: 'DELIVERED', name: 'Bến người mua' },
];

/** 0 … 3: index of the wharf where the boat is moored; unknown status falls back to the first wharf. */
export function wharfIndex(status: AllotmentStatus): number {
  const index = WHARVES.findIndex((wharf) => wharf.status === status);
  return index < 0 ? 0 : index;
}

/** Where the boat starts when the river first shows: one wharf upstream, so it sails in to its berth. */
export function sailFrom(status: AllotmentStatus): number {
  return Math.max(0, wharfIndex(status) - 1);
}

/** Spoken summary for the river (role="img"). */
export function riverLabel(
  status: AllotmentStatus,
  statusLabel: string,
  isOverdue = false,
): string {
  const index = wharfIndex(status);
  return `Phần việc ở ${WHARVES[index]!.name.toLowerCase()} (${index + 1}/${WHARVES.length}): ${statusLabel}${isOverdue ? ', trễ hạn' : ''}`;
}

/** Number of little boats drawn at a wharf in the overview: at most three, the count says the rest. */
export function boatsShown(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.min(3, Math.floor(count));
}
