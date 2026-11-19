// API công khai của module NTF cho module khác (design §3.3, ADR-09). Phụ trách: Thắng.
// Thông báo được chèn TRONG transaction của sự kiện nghiệp vụ ⇒ có thông báo khi và chỉ khi sự kiện thành công.
// Người gọi tự tính danh sách người nhận và gộp theo AS-SRS-10 (1 thao tác – tối đa 1 thông báo / người nhận).
import type { NotificationTargetType, NotificationType } from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';

export interface NotifyInput {
  recipientId: string;
  type: NotificationType;
  /** ≤ 200 ký tự, tiếng Việt, KHÔNG chứa giá (ntf/templates.ts – TASK-NTF-01) */
  summary: string;
  targetType?: NotificationTargetType;
  targetId?: string;
  quoteRequestId?: string;
}

export interface NotifyOptions {
  /** Người thực hiện thao tác: không tự gửi thông báo cho chính mình (design §3.3) */
  actorId?: string;
}

export async function notifyMany(
  tx: Tx,
  items: NotifyInput[],
  opts: NotifyOptions = {},
): Promise<void> {
  const data = items
    .filter((i) => i.recipientId !== opts.actorId)
    .map((i) => ({ ...i, summary: i.summary.slice(0, 200) }));
  if (data.length > 0) await tx.notification.createMany({ data });
}

export async function notify(tx: Tx, item: NotifyInput, opts: NotifyOptions = {}): Promise<void> {
  await notifyMany(tx, [item], opts);
}
