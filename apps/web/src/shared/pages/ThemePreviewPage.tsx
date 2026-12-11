// Trang xem thử năm chủ đề nghệ thuật của các khu (chỉ có khi chạy dev, route /__chu-de).
// Mỗi chủ đề: dải đầu trang, rồi một khúc nội dung thật trên nền giấy để thấy chỗ chuyển và độ dễ đọc.
import { Card, CardBody } from '../ui';
import { HeroAction, HeroChip, ThemedHero, type ArtTheme } from '../ui/themes/ThemedHero';
import {
  OrnamentDivider,
  SealHeading,
  VillageNightScene,
  type DividerKind,
} from '../ui/themes/Ornaments';

const SAMPLES: {
  theme: ArtTheme;
  area: string;
  kicker: string;
  title: string;
  tagline: string;
  lead: string;
  stamp?: string;
  chips: string[];
  action: string;
  divider: DividerKind;
  tone: 'brand' | 'accent' | 'cham' | 'ink';
  heading: string;
  cards: [string, string][];
}[] = [
  {
    theme: 'sonmai',
    area: 'Hộ làm nghề · showroom (SCR-02, SCR-03)',
    kicker: 'Xưởng quạt · Chàng Sơn',
    title: 'Cô Tuấn',
    tagline: '“Ba đời giữ nếp nan tre”',
    lead: 'Xưởng gia đình làm quạt giấy dó và quạt lụa vẽ tay, nhận đơn sỉ từ 200 chiếc. Mở cửa đón khách 8:00 – 17:30.',
    stamp: 'Hộ được duyệt',
    chips: ['Quạt giấy dó', 'Quạt lụa vẽ tay', 'Đón khách tham quan'],
    action: 'Gửi yêu cầu báo giá',
    divider: 'may',
    tone: 'brand',
    heading: 'Quạt của xưởng',
    cards: [
      ['Quạt giấy dó hoa sen', '24 nan · 45.000 đ'],
      ['Quạt lụa vẽ phong cảnh', '30 nan · 68.000 đ'],
      ['Quạt thư pháp chữ Tâm', '24 nan · 52.000 đ'],
    ],
  },
  {
    theme: 'lua',
    area: 'Sản phẩm (SCR-04, SCR-05)',
    kicker: 'Mẫu quạt thủ công',
    title: 'Mẫu quạt',
    tagline: '“Một nét mực, một làn gió”',
    lead: 'Hơn năm trăm mẫu quạt của các hộ trong làng: giấy dó, lụa, vải, nan tre. Giá tham khảo, đặt sỉ qua báo giá kín.',
    chips: ['Giấy dó', 'Lụa', 'Nan tre'],
    action: 'Xem tường quạt',
    divider: 'song',
    tone: 'ink',
    heading: 'Mới treo lên sạp',
    cards: [
      ['Quạt lụa vẽ sen', 'Quạt Tứ Tâm'],
      ['Quạt múa đỏ', 'Quạt Bà Thuận'],
      ['Quạt tre mộc', 'Xưởng Hòa An'],
    ],
  },
  {
    theme: 'hoilang',
    area: 'Sàn yêu cầu báo giá (SCR-10 … SCR-14, SCR-34)',
    kicker: 'Sàn đặt hàng sỉ',
    title: 'Hội chợ đơn',
    tagline: '“Một đơn hàng, cả làng cùng làm”',
    lead: 'Người mua đăng yêu cầu, các hộ gửi báo giá kín. Hết hạn, người mua mở thầu và chốt một hoặc nhiều hộ.',
    stamp: 'Báo giá kín',
    chips: ['26 yêu cầu đang mở', '43 báo giá đã niêm phong'],
    action: 'Đăng yêu cầu',
    divider: 'hoivan',
    tone: 'accent',
    heading: 'Yêu cầu mới trên sàn',
    cards: [
      ['Quạt giấy in logo cho bảo tàng', '1.000 chiếc · còn 4 ngày'],
      ['Quạt cưới chữ Song Hỷ', '600 chiếc · còn 6 ngày'],
      ['Quạt vẽ phong cảnh du lịch', '2.000 chiếc · còn 9 ngày'],
    ],
  },
  {
    theme: 'dongho',
    area: 'Tin tức (SCR-08, SCR-09)',
    kicker: 'Báo làng · số tháng chạp',
    title: 'Tin làng',
    tagline: '“Chuyện làng, chuyện nghề”',
    lead: 'Hội chợ, lớp trải nghiệm, mùa nan mới và chuyện những người giữ nghề quạt Chàng Sơn.',
    chips: ['Hội chợ', 'Trải nghiệm', 'Nghệ nhân'],
    action: 'Đọc tin mới nhất',
    divider: 'may',
    tone: 'accent',
    heading: 'Tin mới',
    cards: [
      ['Mùa nan mới về làng', '12/12/2026'],
      ['Lớp làm quạt cho học sinh', '08/12/2026'],
      ['Quạt Chàng Sơn ra hội chợ', '02/12/2026'],
    ],
  },
  {
    theme: 'hoadang',
    area: 'Bản đồ làng, trang QR truy xuất (SCR-07, SCR-06)',
    kicker: 'Đi một vòng làng quạt',
    title: 'Đêm làng',
    tagline: '“Theo ánh đèn tìm về xưởng”',
    lead: 'Năm xưởng, sáu trăm chín mươi mét đường làng. Xưởng nào còn mở cửa thì treo đèn lồng.',
    chips: ['5 xưởng', '2 xưởng đón khách'],
    action: 'Bắt đầu hành trình',
    divider: 'song',
    tone: 'cham',
    heading: 'Các điểm dừng',
    cards: [
      ['1 · Xưởng quạt Hòa An', '07:30 – 17:00'],
      ['2 · Quạt Chàng Sơn – Cô Tuấn', '08:00 – 17:30'],
      ['3 · Quạt Bà Thuận', '07:00 – 18:00'],
    ],
  },
];

export default function ThemePreviewPage() {
  return (
    <div className="bg-paper">
      <nav
        aria-label="Các chủ đề"
        className="relative z-30 flex sm:sticky sm:top-0 flex-wrap gap-2 border-b border-paper-edge bg-paper-light/95 px-4 py-2 text-sm backdrop-blur"
      >
        {SAMPLES.map((s) => (
          <a
            key={s.theme}
            href={`#${s.theme}`}
            className="rounded-pill border border-paper-edge px-3 py-1 hover:border-brand"
          >
            {s.area.split(' (')[0]}
          </a>
        ))}
        <a
          href="#footer"
          className="rounded-pill border border-paper-edge px-3 py-1 hover:border-brand"
        >
          Chân trang
        </a>
      </nav>
      {SAMPLES.map((s) => (
        <article key={s.theme} id={s.theme} className="scroll-mt-12">
          <p className="mx-auto max-w-page px-4 pt-6 text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted sm:px-6">
            {s.area}
          </p>
          <div className="mt-2">
            <ThemedHero
              theme={s.theme}
              kicker={s.kicker}
              title={s.title}
              tagline={s.tagline}
              lead={s.lead}
              stamp={s.stamp}
            >
              <HeroAction to={`#${s.theme}`}>{s.action}</HeroAction>
              {s.chips.map((c) => (
                <HeroChip key={c}>{c}</HeroChip>
              ))}
            </ThemedHero>
          </div>
          <section className="mx-auto grid max-w-page gap-5 px-4 pb-10 pt-4 sm:px-6">
            <SealHeading kicker={s.area.split(' (')[0]}>{s.heading}</SealHeading>
            <ul className="grid gap-4 sm:grid-cols-3">
              {s.cards.map(([title, meta]) => (
                <Card as="li" key={title}>
                  <CardBody>
                    <p className="font-display text-lg font-semibold">{title}</p>
                    <p className="text-sm text-ink-muted">{meta}</p>
                  </CardBody>
                </Card>
              ))}
            </ul>
            <OrnamentDivider kind={s.divider} tone={s.tone} />
          </section>
        </article>
      ))}
      <div id="footer">
        <VillageNightScene>
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <p className="font-display text-2xl font-semibold text-brand-200">vCraft</p>
              <p className="mt-1 text-sm text-paper-light/80">
                Tinh hoa làng nghề, muôn phương lan tỏa · Làng quạt Chàng Sơn
              </p>
            </div>
            <ul className="grid gap-1 text-sm text-paper-light/85">
              <li>Hộ làm nghề</li>
              <li>Mẫu quạt</li>
              <li>Sàn đặt hàng sỉ</li>
            </ul>
            <ul className="grid gap-1 text-sm text-paper-light/85">
              <li>Bản đồ làng</li>
              <li>Tin tức</li>
              <li>Xã Tây Phương · Hà Nội</li>
            </ul>
          </div>
        </VillageNightScene>
      </div>
    </div>
  );
}
