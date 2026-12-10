// Ảnh làng quạt thật cạnh form đăng nhập; trên điện thoại thu lại thành dải ảnh phía trên form.
import village from '../assets/village.webp';

export function VillagePhoto() {
  return (
    <div aria-hidden="true" className="relative hidden min-h-[34rem] overflow-hidden rounded-card bg-ink shadow-raised md:block">
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[30%_50%]"
      />
      <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-ink/70 to-transparent px-8 pb-16 pt-8">
        <p className="font-display text-3xl font-semibold leading-tight text-paper-light lg:text-4xl">
          Mời vào làng quạt
        </p>
        <p className="mt-2 max-w-xs text-sm text-paper-light/90">
          Hơn trăm năm nan tre, giấy dó và màu son, nay đón khách mua sỉ.
        </p>
      </div>
      <p className="absolute bottom-3 right-4 rounded-pill bg-ink/70 px-3 py-1 text-xs text-paper-light">
        Ảnh: Quạt Chàng Sơn (quatchangson.vn)
      </p>
    </div>
  );
}

/** Mobile: a short photo banner above the form. */
export function VillageBanner() {
  return (
    <div aria-hidden="true" className="relative -mx-4 mb-6 h-32 overflow-hidden md:hidden">
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="h-full w-full object-cover object-[30%_45%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-paper to-transparent" />
    </div>
  );
}
