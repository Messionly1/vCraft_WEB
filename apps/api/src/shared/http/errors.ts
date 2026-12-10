// Định dạng lỗi thống nhất (design §10.1) và bảng ERR → HTTP (design §10.2).
// Service chỉ ném AppError; errorHandler đổi thành phản hồi { code, message, details }.

export type ErrorDetails = Record<string, unknown>;

export class AppError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: ErrorDetails,
  ) {
    super(message);
    this.name = 'AppError';
  }

  get status(): number {
    return httpStatusOf(this.code);
  }
}

/** Bảng ERR → HTTP, chép đúng design §10.2. Mã không có trong bảng → 500 (lỗi lập trình). */
const HTTP_TABLE: Record<number, string> = {
  400:
    'AUTH-05 AUTH-09 AUTH-11 AUTH-13 ADM-01 ADM-02 ADM-05 ADM-06 ADM-11 NEWS-01 NEWS-02 MAP-02 ' +
    'SHOW-01 SHOW-03 SHOW-04 SHOW-05 SHOW-07 SHOW-08 SHOW-09 SHOW-10 PROD-01 PROD-02 PROD-05 PROD-06 ' +
    'BATCH-01 BATCH-02 BATCH-03 BATCH-04 BATCH-05 BATCH-11 MEDIA-01 MEDIA-02 MEDIA-03 MEDIA-05 MEDIA-07 ' +
    'MEDIA-09 MEDIA-10 RFQ-01 RFQ-02 RFQ-03 RFQ-04 RFQ-14 RFQ-16 RFQ-19 RFQ-20 RFQ-23 BID-01 BID-02 ' +
    'BID-03 BID-04 BID-12 BID-13',
  401: 'AUTH-01 AUTH-02 AUTH-06',
  403: 'AUTH-03 AUTH-08 AUTH-10 ADM-10 MEDIA-06 RFQ-24',
  404: 'SYS-01 NEWS-04 SHOW-06 PROD-04 BATCH-09 QR-01 RFQ-15 BID-10 NTF-01',
  409:
    'SYS-04 AUTH-04 ADM-03 ADM-04 ADM-07 ADM-08 ADM-09 ADM-12 NEWS-03 NEWS-05 SHOW-02 PROD-03 PROD-09 ' +
    'BATCH-06 BATCH-07 BATCH-08 RFQ-05 RFQ-06 RFQ-07 RFQ-08 RFQ-09 RFQ-10 RFQ-11 RFQ-12 RFQ-13 RFQ-17 ' +
    'RFQ-18 RFQ-21 RFQ-22 RFQ-25 BID-05 BID-06 BID-07 BID-08 BID-09 BID-11 BID-14 BID-15',
  429: 'SYS-02 AUTH-07',
  500: 'SYS-03 MEDIA-08',
};
// MEDIA-02 khi cả lần tải vượt trần cứng 25 MB → 413 (đặt riêng, xem PAYLOAD_TOO_LARGE)

/** Ba mã chỉ phát sinh ở web, không bao giờ có trong phản hồi API (design §10.2) */
export const WEB_ONLY_CODES = new Set(['ERR-MAP-01', 'ERR-QR-02', 'ERR-NTF-02']);

export const HTTP_BY_CODE: ReadonlyMap<string, number> = new Map(
  Object.entries(HTTP_TABLE).flatMap(([status, list]) =>
    list.split(/\s+/).map((c) => [`ERR-${c}`, Number(status)] as const),
  ),
);

export function httpStatusOf(code: string): number {
  return HTTP_BY_CODE.get(code) ?? 500;
}

type Params = Record<string, string | number>;

/** Thay {tham số} trong thông điệp tiếng Việt; tên tham số có thể có dấu và khoảng trắng, vd. {tên tệp} */
function fill(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{([^{}]+)\}(\.?)/g, (m, key: string, dot: string) =>
    params[key] === undefined ? m : endSentence(String(params[key]), dot),
  );
}

/** A value that already ends a sentence ("…của khách.") does not get the template's full stop too. */
export function endSentence(value: string, dot: string): string {
  return dot && /[.!?…]\s*$/.test(value) ? value.trimEnd() : value + dot;
}

/**
 * Mỗi module khai báo thông điệp của các mã ERR-<MOD>-xx trong <mod>.errors.ts:
 *   export const rfqErrors = defineErrors({ 'ERR-RFQ-01': '…', … });
 *   throw rfqErrors.create('ERR-RFQ-11', { details: { currentVersion: 2 } });
 */
export function defineErrors<const M extends Record<string, string>>(messages: M) {
  return {
    messages,
    create(code: keyof M & string, opts: { params?: Params; details?: ErrorDetails } = {}) {
      return new AppError(code, fill(messages[code] ?? code, opts.params), opts.details);
    },
  };
}
