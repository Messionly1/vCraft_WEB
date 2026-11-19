// API công khai của module ADM cho module khác (design §3.3, §11.1). Phụ trách: Thắng.
import type { AuditAction, AuditTargetType } from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';

export interface AuditInput {
  actorId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  /** Nhãn đọc được tại thời điểm ghi (email, tiêu đề). KHÔNG chứa CCCD đầy đủ, mật khẩu, nội dung báo giá */
  targetLabel: string;
  reason?: string;
}

/**
 * Ghi audit log trong CÙNG transaction của thao tác (NFR-15.2): thao tác lỗi → 0 bản ghi, thành công → đúng 1.
 * Với thao tác xem dữ liệu kín: gọi audit TRƯỚC khi đọc dữ liệu (design §4.3 C7).
 */
export async function audit(tx: Tx, input: AuditInput): Promise<void> {
  await tx.auditLog.create({
    data: { ...input, targetLabel: input.targetLabel.slice(0, 250) },
  });
}
