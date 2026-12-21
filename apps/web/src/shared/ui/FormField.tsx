// Trường nhập liệu dùng chung (NFR-20.1): nhãn, gợi ý, lỗi tại trường, đánh dấu bắt buộc.
// FormField tự cấp id và aria cho Input / Textarea / Select đặt bên trong, nên trình đọc màn hình đọc
// được nhãn và lỗi mà người dùng không phải tự nối id.
//
//   <FormField label="Tên sản phẩm" required error={errors.name} hint="3–120 ký tự">
//     <Input value={name} onChange={…} onBlur={validateName} />
//   </FormField>
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';

interface FieldContext {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
}

const Ctx = createContext<FieldContext | null>(null);

export interface FormFieldProps {
  label: ReactNode;
  /** Thông điệp lỗi tiếng Việt (từ Zod ở web hoặc details.fields của API). Có giá trị = trường lỗi */
  error?: string | null;
  hint?: ReactNode;
  required?: boolean;
  /** id của ô nhập; bỏ trống thì tự sinh */
  id?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  error,
  hint,
  required = false,
  id,
  className,
  children,
}: FormFieldProps) {
  const autoId = useId();
  const fieldId = id ?? `f${autoId.replace(/:/g, '')}`;
  // Khi có lỗi thì gợi ý bị ẩn, nên chỉ trỏ aria-describedby tới phần tử đang hiển thị
  const hintId = hint && !error ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5 [overflow-wrap:anywhere]', className)}>
      <label htmlFor={fieldId} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="ml-0.5 text-accent" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <Ctx.Provider value={{ id: fieldId, describedBy, invalid: Boolean(error), required }}>
        {children}
      </Ctx.Provider>
      {hintId && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Thuộc tính id / aria lấy từ FormField bao ngoài (nếu có).
 * Dùng `aria-required`, KHÔNG dùng `required` gốc: thuộc tính gốc làm trình duyệt tự chặn submit và hiện
 * bong bóng lỗi theo ngôn ngữ trình duyệt trước khi thông điệp tiếng Việt (Zod / details.fields) kịp hiện.
 */
function useFieldProps(invalidProp?: boolean) {
  const ctx = useContext(Ctx);
  const invalid = invalidProp ?? ctx?.invalid ?? false;
  return {
    id: ctx?.id,
    'aria-required': ctx?.required || undefined,
    'aria-invalid': invalid || undefined,
    'aria-describedby': ctx?.describedBy,
    invalid,
  };
}

/** Class chung của ô nhập; trường lỗi viền đỏ */
export function controlClasses(invalid = false) {
  return cn(
    'w-full min-h-touch min-w-0 rounded-control border bg-paper-light px-3 py-2 text-base text-ink',
    'placeholder:text-ink-muted motion-safe:transition-colors motion-safe:duration-fast',
    'focus:border-brand focus:shadow-focus focus:outline-none',
    'disabled:cursor-not-allowed disabled:bg-paper-dark disabled:text-ink-muted',
    // Viền ink-faint đạt ≥ 3:1 trên nền ô (WCAG 1.4.11): người dùng thấy rõ ranh giới ô nhập
    invalid ? 'border-danger' : 'border-ink-faint hover:border-brand',
  );
}

type WithInvalid = { invalid?: boolean };

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & WithInvalid
>(function Input({ invalid: invalidProp, className, ...rest }, ref) {
  const { invalid, ...field } = useFieldProps(invalidProp);
  return (
    <input ref={ref} {...field} className={cn(controlClasses(invalid), className)} {...rest} />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & WithInvalid
>(function Textarea({ invalid: invalidProp, className, rows = 4, ...rest }, ref) {
  const { invalid, ...field } = useFieldProps(invalidProp);
  return (
    <textarea
      ref={ref}
      rows={rows}
      {...field}
      className={cn(controlClasses(invalid), 'resize-y', className)}
      {...rest}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & WithInvalid
>(function Select({ invalid: invalidProp, className, children, ...rest }, ref) {
  const { invalid, ...field } = useFieldProps(invalidProp);
  return (
    <select
      ref={ref}
      {...field}
      className={cn(controlClasses(invalid), 'cursor-pointer', className)}
      {...rest}
    >
      {children}
    </select>
  );
});
