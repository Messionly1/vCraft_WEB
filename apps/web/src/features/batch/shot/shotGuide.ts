// "Khung ngắm công đoạn" (SCR-26): how to photograph each of the 9 template stages so the public
// QR page (SCR-06) reads as one consistent story across workshops. Matched by stage name, because
// stage ids are generated per database.

export type ShotKind = 'wide' | 'hands' | 'detail';

export interface ShotGuide {
  kind: ShotKind;
  tip: string;
}

const GUIDES: [RegExp, ShotGuide][] = [
  [
    /chọn tre|nứa/iu,
    { kind: 'wide', tip: 'Chụp cả bó tre, nứa đã chọn, thấy rõ độ dài và màu cật.' },
  ],
  [
    /chẻ|vót/iu,
    {
      kind: 'hands',
      tip: 'Chụp cận tay người thợ đang chẻ hoặc vót, để nan nằm ngang khung hình.',
    },
  ],
  [
    /phơi|sấy/iu,
    { kind: 'wide', tip: 'Chụp toàn cảnh nan đang phơi, đứng xuôi nắng để màu nan lên đúng.' },
  ],
  [
    /khoan|xâu|ghép khung/iu,
    { kind: 'hands', tip: 'Chụp cận đầu quạt, thấy chốt và các nan đã xâu thành khung.' },
  ],
  [
    /bồi/iu,
    { kind: 'hands', tip: 'Chụp tay đang bồi giấy hoặc vải lên nan, thấy mép giấy và lớp hồ.' },
  ],
  [
    /vẽ|in hoa/iu,
    { kind: 'detail', tip: 'Chụp thẳng góc một mảng hoa văn, tránh bóng tay đổ lên giấy.' },
  ],
  [
    /hoàn thiện/iu,
    { kind: 'detail', tip: 'Chụp chi tiết mép giấy, đầu nan đã gọt và lớp phủ ngoài.' },
  ],
  [/kiểm/iu, { kind: 'wide', tip: 'Chụp một hàng quạt xòe để kiểm, đếm được số chiếc trong ảnh.' }],
  [
    /thành phẩm/iu,
    { kind: 'wide', tip: 'Chụp chính diện quạt xòe hết trên nền trơn, thêm một ảnh quạt gập.' },
  ],
];

const GENERIC: ShotGuide = {
  kind: 'hands',
  tip: 'Chụp người thợ đang làm công đoạn này, thấy rõ tay, dụng cụ và vật liệu.',
};

export function shotGuideFor(stageName: string | undefined): ShotGuide {
  const name = stageName?.trim() ?? '';
  return GUIDES.find(([pattern]) => pattern.test(name))?.[1] ?? GENERIC;
}

export const SHOT_LABEL: Record<ShotKind, string> = {
  wide: 'Toàn cảnh',
  hands: 'Cận tay thợ',
  detail: 'Cận chi tiết',
};
