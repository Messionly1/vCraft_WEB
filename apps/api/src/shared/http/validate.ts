// Middleware kiểm tra dữ liệu vào bằng Zod (design §4.2, §10.1).
// Trả TẤT CẢ trường lỗi trong một lần: 400 { code: <mã kiểm tra của module>, details.fields[] }.
import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from './errors';

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

type Schemas = { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType };

/** Đổi ZodError thành danh sách FieldError; `field` theo request body, vd. `images[2]` */
export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((i) => ({
    field: i.path.reduce<string>(
      (acc, p) =>
        typeof p === 'number' ? `${acc}[${p}]` : acc ? `${acc}.${String(p)}` : String(p),
      '',
    ),
    code: i.code,
    message: i.message,
  }));
}

/**
 * @param code mã lỗi dữ liệu vào của module, vd. 'ERR-RFQ-01'
 * @param message thông điệp chung (lấy từ <mod>.errors.ts)
 * Dữ liệu đã chuẩn hóa được gán lại vào req.body / req.query / req.params (dùng `res.locals.input`).
 */
export function validate(schemas: Schemas, code: string, message: string): RequestHandler {
  return (req, res, next) => {
    const fields: FieldError[] = [];
    const input: Record<string, unknown> = {};
    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (result.success) input[part] = result.data;
      else fields.push(...toFieldErrors(result.error));
    }
    if (fields.length > 0) return next(new AppError(code, message, { fields }));
    res.locals.input = input;
    next();
  };
}
