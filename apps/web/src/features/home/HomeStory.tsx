import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '../../shared/ui';
import { BuildingFan } from './fan/BuildingFan';
import { currentStep, progressFromCentres } from './fan/build';
import step01s from './assets/steps/01-480.webp';
import step01 from './assets/steps/01-lg.webp';
import step02s from './assets/steps/02-480.webp';
import step02 from './assets/steps/02-lg.webp';
import step03s from './assets/steps/03-480.webp';
import step03 from './assets/steps/03-lg.webp';
import step04s from './assets/steps/04-480.webp';
import step04 from './assets/steps/04-lg.webp';
import step05s from './assets/steps/05-480.webp';
import step05 from './assets/steps/05-lg.webp';
import step06s from './assets/steps/06-480.webp';
import step06 from './assets/steps/06-lg.webp';
import step07s from './assets/steps/07-480.webp';
import step07 from './assets/steps/07-lg.webp';
import step08s from './assets/steps/08-480.webp';
import step08 from './assets/steps/08-lg.webp';
import step09s from './assets/steps/09-480.webp';
import step09 from './assets/steps/09-lg.webp';
import village1200 from './assets/village-1200.webp';
import village1600 from './assets/village-1600.webp';
import village800 from './assets/village-800.webp';

// Static story of the village (SCR-01). Facts come from the partner workshops' own stories
// (apps/api/prisma/seed/assets/workshops/*/workshop.json); photos from the partner workshops, see assets/CREDITS.md.

const STEPS = [
  [
    'Chọn tre, nứa',
    'Chọn cây tre già ba, bốn năm tuổi, cưa thành từng khúc theo chiều dài nan quạt.',
    step01s,
    step01,
    913,
    'Thợ chẻ tre ngồi giữa những bó tre vừa cưa',
  ],
  [
    'Chẻ và vót nan',
    'Chẻ khúc tre thành nan rồi vót mỏng, đều tay để quạt gấp gọn và xòe tròn.',
    step02s,
    step02,
    1020,
    'Hai người thợ vót nan bên đống nan tre',
  ],
  [
    'Phơi, nhuộm nan',
    'Nan được phơi hai, ba nắng cho khô hẳn, tránh mối mọt, cong vênh; nhiều mẫu nhuộm màu nan.',
    step03s,
    step03,
    953,
    'Nan quạt nhuộm màu xếp thành từng bó trên nền nhà',
  ],
  [
    'Khoan lỗ, xâu chốt, ghép khung',
    'Khoan lỗ đầu nan, xâu chốt và đóng chặt để các nan mở đều quanh trục.',
    step04s,
    step04,
    945,
    'Người thợ ghép nan thành khung quạt',
  ],
  [
    'Bồi giấy, vải',
    'Phết hồ, bồi giấy hoặc vải lên khung rồi miết từng nếp gấp. Lệch một chút là giấy nhăn, nan kênh.',
    step05s,
    step05,
    911,
    'Bàn tay người thợ miết vải đỏ lên khung nan',
  ],
  [
    'Vẽ, viết, in hoa văn',
    'Viết thư pháp, vẽ tay hoa sen, khóm trúc, phong cảnh; có xưởng in chuyển nhiệt lên vải, lụa.',
    step06s,
    step06,
    840,
    'Chiếc quạt vải tím viết thư pháp',
  ],
  [
    'Hoàn thiện',
    'Cắt mép giấy, dán nan cái hai bên, gắn chốt và tua trang trí.',
    step07s,
    step07,
    979,
    'Thợ mài và hoàn thiện mép quạt bằng máy',
  ],
  [
    'Kiểm phẩm',
    'Mở thử từng chiếc: nan xòe đều, giấy không rách, chữ không lem. Chiếc lỗi được làm lại.',
    step08s,
    step08,
    1200,
    'Hai người thợ ngồi phân loại những chiếc quạt đỏ vừa làm xong',
  ],
  [
    'Thành phẩm',
    'Quạt được xếp bó, đóng gói và giao đến tay khách.',
    step09s,
    step09,
    1200,
    'Những chiếc quạt vải in hoa văn xòe trước mái đình',
  ],
] as const;

function Eyebrow({ children, dark }: { children: string; dark?: boolean }) {
  return (
    <p
      className={cn(
        'text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm',
        dark ? 'text-brand-300' : 'text-brand-dark',
      )}
    >
      {children}
    </p>
  );
}

export function VillageStory() {
  return (
    <section id="cau-chuyen" aria-labelledby="cau-chuyen-title" className="scroll-mt-20 bg-paper">
      <div className="mx-auto max-w-page px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
          <div>
            <Eyebrow>Chương 01 · Không gian làng nghề</Eyebrow>
            <h2
              id="cau-chuyen-title"
              className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl"
            >
              Làng của những nếp gấp
            </h2>
          </div>
          <div className="space-y-4 text-lg leading-relaxed text-ink">
            <p className="first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-semibold first-letter:leading-[0.85] first-letter:text-brand-dark">
              Ở Chàng Sơn, nghề làm quạt được truyền qua nhiều thế hệ trong từng gia đình. Có nhà đã
              bốn đời làm quạt; ký ức tuổi thơ của nhiều nghệ nhân gắn với mùi hồ dán, mùi tre nứa
              và những buổi ngồi vót nan bên hiên nhà.
            </p>
            <p className="text-ink-muted">
              Đã có lúc làng chạy theo số lượng và chất lượng đi xuống. Nhiều xưởng chọn cách khác:
              cải tiến khung, vải, chốt quạt, đưa danh lam thắng cảnh lên mặt quạt, đưa máy vào
              những khâu nặng nhọc nhưng vẫn giữ đôi tay người thợ ở khâu phất quạt. Hôm nay quạt
              Chàng Sơn đi theo các đơn quà tặng, sự kiện, và nhiều xưởng mở cửa đón khách đến tự
              tay làm quạt.
            </p>
          </div>
        </div>
        <figure className="mt-10 sm:mt-14">
          <img
            src={village800}
            srcSet={`${village800} 800w, ${village1200} 1200w, ${village1600} 1600w`}
            sizes="(min-width: 1200px) 1104px, 100vw"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            alt="Hai người phụ nữ và một cậu bé ngồi giữa sân trải kín những chiếc quạt nhiều màu"
            className="aspect-video w-full rounded-card object-cover"
          />
          <figcaption className="mt-3 text-sm text-ink-muted">
            Quạt vừa phất bày kín sân xưởng nhà bà Thuận ở Chàng Sơn.{' '}
            <span className="text-xs">Ảnh: NVCC, qua báo Dân Việt</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

/** Scroll progress through the steps (0 … 9), updated at most once per frame. */
function useStepProgress(items: RefObject<(HTMLLIElement | null)[]>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const centres = (items.current ?? []).map((item) => {
        const rect = item?.getBoundingClientRect();
        return rect ? rect.top + rect.height / 2 : 0;
      });
      setProgress(progressFromCentres(centres, window.innerHeight * 0.5));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items]);
  return progress;
}

export function FanSteps() {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const progress = useStepProgress(items);
  const step = currentStep(progress);
  return (
    <section
      id="cong-doan"
      aria-labelledby="cong-doan-title"
      className="scroll-mt-20 bg-ink text-paper-light"
    >
      <div className="mx-auto max-w-page px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-6 border-b border-paper-light/15 pb-10 lg:grid-cols-[2fr_3fr] lg:gap-12">
          <div>
            <Eyebrow dark>Chương 02 · Quy trình thủ công</Eyebrow>
            <h2
              id="cong-doan-title"
              className="mt-3 text-4xl font-semibold leading-tight text-paper-light sm:text-5xl"
            >
              Chín công đoạn làm một chiếc quạt
            </h2>
          </div>
          <p className="self-end text-lg leading-relaxed text-paper-light/85">
            Từ cây tre già ngoài bãi đến chiếc quạt xòe tròn trên tay khách. Cuộn xuống để xem chiếc
            quạt thành hình qua từng bước. Trên vCraft, mỗi lô hàng ghi lại các công đoạn này kèm
            ảnh; quét mã QR trên lô để xem lô đó đã đi qua những bước nào.
          </p>
        </div>
        <div className="mt-12 lg:grid lg:grid-cols-[5fr_6fr] lg:gap-14">
          {/* The fan builds itself while the steps scroll past (decorative; the list carries the content) */}
          <div className="hidden lg:block">
            <div className="sticky top-[max(6rem,calc(50vh-16rem))] flex flex-col items-center">
              <BuildingFan progress={progress} />
              <p
                className="mt-4 min-h-[1.75rem] font-display text-lg text-brand-200"
                aria-hidden="true"
              >
                {step === 0
                  ? 'Cuộn để xem chiếc quạt thành hình'
                  : `Công đoạn ${String(step).padStart(2, '0')} · ${STEPS[step - 1]![0]}`}
              </p>
              <div className="mt-3 flex gap-1.5" aria-hidden="true">
                {STEPS.map(([title], index) => (
                  <span
                    key={title}
                    className={cn(
                      'h-1.5 w-6 rounded-pill transition-colors duration-base',
                      index < step ? 'bg-brand-300' : 'bg-paper-light/15',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
          <ol className="space-y-14 sm:space-y-20 lg:space-y-28 lg:py-[20vh]">
            {STEPS.map(([title, text, small, large, largeWidth, alt], index) => (
              <li
                key={title}
                ref={(element) => {
                  items.current[index] = element;
                }}
                className={cn(
                  'grid gap-5 transition-opacity duration-base',
                  step > 0 && step !== index + 1 && 'lg:opacity-50',
                )}
              >
                <img
                  src={small}
                  srcSet={`${small} 480w, ${large} ${largeWidth}w`}
                  sizes="(min-width: 1024px) 600px, 100vw"
                  width={largeWidth}
                  height={Math.round((largeWidth * 3) / 4)}
                  loading="lazy"
                  decoding="async"
                  alt={alt}
                  className="aspect-[4/3] w-full rounded-card object-cover"
                />
                <div className="flex gap-5">
                  <p
                    className="font-display text-5xl leading-none text-brand-300 sm:text-6xl"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <div>
                    <h3 className="text-2xl font-semibold text-paper-light sm:text-3xl">
                      <span className="sr-only">Công đoạn {index + 1}: </span>
                      {title}
                    </h3>
                    <p className="mt-2 text-lg leading-relaxed text-paper-light/85">{text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-12 text-xs text-paper-light/70">
          Ảnh: Quạt Chàng Sơn; Quạt Từ Tâm (công đoạn 09); xưởng bà Thuận, NVCC qua báo Dân Việt
          (công đoạn 08).
        </p>
      </div>
    </section>
  );
}
