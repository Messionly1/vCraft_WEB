-- C8 (design §4.3), NFR-15.3: AuditLog và StatusHistory chỉ thêm, không sửa, không xóa.
-- Lệnh đặt lại toàn bộ dữ liệu demo (seed --reset-all, NFR-15.5) bật cờ phiên:
--   SET LOCAL vcraft.allow_log_reset = 'on';
-- TRUNCATE không kích hoạt trigger theo dòng nên test vẫn dọn dữ liệu được.

CREATE OR REPLACE FUNCTION vcraft_block_audit_log_change() RETURNS trigger AS $$
BEGIN
  IF current_setting('vcraft.allow_log_reset', true) = 'on' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  RAISE EXCEPTION 'AuditLog is append-only (NFR-15.3)' USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_append_only
  BEFORE UPDATE OR DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION vcraft_block_audit_log_change();

-- StatusHistory có hai đường thay đổi hợp lệ do khóa ngoại, không phải do ứng dụng:
--   (1) xóa nháp yêu cầu (FR-RFQ-02): ON DELETE CASCADE từ QuoteRequest. Khi trigger chạy, dòng cha đã bị xóa
--       nên cho phép xóa nếu yêu cầu cha không còn tồn tại.
--   (2) ON DELETE SET NULL trên actorId: cho phép UPDATE chỉ khi duy nhất actorId chuyển thành NULL.
CREATE OR REPLACE FUNCTION vcraft_block_status_history_change() RETURNS trigger AS $$
BEGIN
  IF current_setting('vcraft.allow_log_reset', true) = 'on' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (SELECT 1 FROM "QuoteRequest" WHERE id = OLD."quoteRequestId") THEN
      RETURN OLD;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW."actorId" IS NULL AND OLD."actorId" IS NOT NULL
       AND (to_jsonb(NEW) - 'actorId') = (to_jsonb(OLD) - 'actorId') THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'StatusHistory is append-only (NFR-15.3)' USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER status_history_append_only
  BEFORE UPDATE OR DELETE ON "StatusHistory"
  FOR EACH ROW EXECUTE FUNCTION vcraft_block_status_history_change();
