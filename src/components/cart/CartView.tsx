import { useState } from 'react';
import { useCart } from '../../lib/cart-store';
import { money, MAX_QTY, FREE_SHIPPING_THRESHOLD, type CartLine } from '../../lib/cart';

type Lang = 'fa' | 'en';

const T = {
  fa: {
    title: 'سبد خرید', empty: 'سبد خالی است', emptyBody: 'چیزی که انتخاب کردی اینجا نگه داشته می‌شود — رنگ‌ها و سایز، همه ذخیره می‌شوند.',
    startShopping: 'شروع خرید', items: (n: string) => `${n} کالا`,
    size: 'سایز', design: 'طراحی', qty: 'تعداد', price: 'قیمت', remove: 'حذف',
    removeAria: (n: string) => `حذف ${n}`, freeShip: 'ارسال رایگان', ofFree: 'تا ارسال رایگان',
    subtotal: 'جمع کالاها', discount: 'تخفیف', shipping: 'ارسال', tax: 'مالیات (۹٪)', total: 'مبلغ نهایی',
    shippingFree: 'رایگان', coupon: 'کد تخفیف', apply: 'اعمال', removeCoupon: 'حذف کد',
    couponPlaceholder: 'مثلاً KICKS10', checkout: 'ادامهٔ سفارش', continueShopping: 'ادامهٔ خرید',
    trust1: '۳۰ روز بازگشت بدون سؤال', trust2: 'پرداخت در محیط آزمایشی', trust3: 'ارسال ۲ تا ۴ روز کاری',
    notSure: 'مطمئن نیستی؟', seeAll: 'دیدن همهٔ محصولات',
    viewDesign: 'کد طراحی', copied: 'کپی شد', copy: 'کپی',
  },
  en: {
    title: 'Your cart', empty: 'Your cart is empty', emptyBody: 'Whatever you pick is kept here — colours and sizes included.',
    startShopping: 'Start shopping', items: (n: string) => `${n} item${n === '1' ? '' : 's'}`,
    size: 'Size', design: 'Design', qty: 'Qty', price: 'Price', remove: 'Remove',
    removeAria: (n: string) => `Remove ${n}`, freeShip: 'Free shipping', ofFree: 'away from free shipping',
    subtotal: 'Subtotal', discount: 'Discount', shipping: 'Shipping', tax: 'Tax (9%)', total: 'Total',
    shippingFree: 'Free', coupon: 'Coupon code', apply: 'Apply', removeCoupon: 'Remove code',
    couponPlaceholder: 'e.g. KICKS10', checkout: 'Continue to checkout', continueShopping: 'Continue shopping',
    trust1: '30-day returns', trust2: 'Simulated payment', trust3: 'Ships in 2–4 working days',
    notSure: 'Not sure yet?', seeAll: 'Browse all products',
    viewDesign: 'Design code', copied: 'Copied', copy: 'Copy',
  },
};

export default function CartView({ lang = 'fa' }: { lang?: Lang }) {
  const t = T[lang];
  const { cart, count, subtotal, discount, shipping, tax, total, freeShippingGap, couponError, coupon, update, remove, applyCoupon } = useCart();
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const n = (v: number) => (lang === 'fa' ? money(v, 'fa') : money(v, 'en'));
  const digits = (v: number) => (lang === 'fa' ? String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]) : String(v));

  if (count === 0) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md rounded-xl border border-line bg-white p-10 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-paper-2 text-ink" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M3 7h12v7H3z" stroke-linejoin="round" />
              <path d="M15 10h4l3 3v1h-7z" stroke-linejoin="round" />
              <circle cx="7" cy="17" r="1.7" />
              <circle cx="17.5" cy="17" r="1.7" />
            </svg>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t.empty}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t.emptyBody}</p>
          <a href={lang === 'fa' ? '/shop' : '/en/shop'} className="btn btn-primary mt-6 w-full">{t.startShopping}</a>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-title">{t.title}</h1>
        <p className="text-sm text-muted tabular">{t.items(digits(count))}</p>
      </div>

      {/* free-shipping progress: a concrete goal beats a surprise at checkout */}
      <div className="mt-6 rounded-md border border-line bg-paper-2 p-4">
        {freeShippingGap === 0 ? (
          <p className="text-xs font-medium text-emerald-700">✓ {t.freeShip}</p>
        ) : (
          <>
            <p className="text-xs text-ink-soft">
              <span className="font-semibold tabular">{n(freeShippingGap)}</span> {t.ofFree}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-paper-3" role="presentation">
              <div
                className="h-full rounded-pill bg-ink transition-[width] duration-500 ease-out-soft"
                style={{ width: `${Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100))}%` }}
              />
            </div>
          </>
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        {/* ------------------------------------------------------- lines */}
        <ul className="divide-y divide-line rounded-md border border-line bg-white">
          {cart.lines.map((line) => (
            <li key={line.key} className="flex gap-4 p-4">
              <a href={`${lang === 'fa' ? '' : '/en'}/product/${line.slug}`} className="shrink-0">
                <img
                  src={line.image}
                  alt={line.name[lang]}
                  width="1200" height="900" loading="lazy"
                  className="size-24 rounded-sm border border-line object-cover sm:size-28"
                />
              </a>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a href={`${lang === 'fa' ? '' : '/en'}/product/${line.slug}`} className="block truncate text-sm font-medium hover:text-accent">
                      {line.name[lang]}
                    </a>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>{t.size} <span className="font-medium text-ink-soft tabular">{digits(line.size)}</span></span>
                      <span className="inline-flex items-center gap-1.5">
                        {t.design}
                        <span className="size-3 rounded-full border border-black/10" style={{ background: line.colors.mesh }} />
                        {line.colorwayName[lang]}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.key)}
                    aria-label={t.removeAria(line.name[lang])}
                    className="shrink-0 cursor-pointer rounded-xs p-1.5 text-muted transition hover:bg-accent-soft hover:text-accent"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className="sr-only">{t.qty}</span>
                    <div className="inline-flex items-center rounded-sm border border-line">
                      <button
                        type="button"
                        onClick={() => update(line.key, line.qty - 1)}
                        aria-label={lang === 'fa' ? 'کاهش تعداد' : 'Decrease quantity'}
                        className="grid size-9 cursor-pointer place-items-center text-sm text-ink-soft transition hover:bg-paper-2"
                      >−</button>
                      <span className="w-9 text-center text-sm font-medium tabular" aria-live="polite">{digits(line.qty)}</span>
                      <button
                        type="button"
                        onClick={() => update(line.key, line.qty + 1)}
                        disabled={line.qty >= MAX_QTY}
                        aria-label={lang === 'fa' ? 'افزایش تعداد' : 'Increase quantity'}
                        className="grid size-9 cursor-pointer place-items-center text-sm text-ink-soft transition hover:bg-paper-2 disabled:cursor-not-allowed disabled:opacity-40"
                      >+</button>
                    </div>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-semibold tabular">{n(line.unitPrice * line.qty)}</p>
                    {line.qty > 1 && <p className="text-[11px] text-muted tabular">{n(line.unitPrice)} × {digits(line.qty)}</p>}
                  </div>
                </div>

                <details className="mt-2">
                  <summary className="cursor-pointer text-[11px] text-muted hover:text-ink">{t.viewDesign}</summary>
                  <div className="mt-1.5 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-xs bg-paper-2 px-2 py-1 font-mono text-[10px] text-ink-soft">{line.designCode}</code>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(line.designCode);
                          setCopied(line.key);
                          setTimeout(() => setCopied(null), 2000);
                        } catch { /* clipboard blocked */ }
                      }}
                      className="shrink-0 cursor-pointer rounded-xs border border-line px-2 py-1 text-[10px] hover:bg-paper-2"
                    >
                      {copied === line.key ? t.copied : t.copy}
                    </button>
                  </div>
                </details>
              </div>
            </li>
          ))}
        </ul>

        {/* ------------------------------------------------------ summary */}
        <aside className="space-y-4 lg:sticky lg:top-20">
          <div className="rounded-md border border-line bg-white p-5">
            <h2 className="text-sm font-semibold">{lang === 'fa' ? 'خلاصهٔ سفارش' : 'Order summary'}</h2>

            <dl className="mt-4 space-y-2 text-sm">
              <Row label={t.subtotal} value={n(subtotal)} />
              {discount > 0 && <Row label={`${t.discount}${coupon ? ` · ${coupon.code}` : ''}`} value={`−${n(discount)}`} accent />}
              <Row label={t.shipping} value={shipping === 0 ? t.shippingFree : n(shipping)} />
              <Row label={t.tax} value={n(tax)} />
            </dl>

            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold">{t.total}</span>
              <span className="text-xl font-semibold tabular" aria-live="polite">{n(total)}</span>
            </div>

            {/* coupon: errors stay visible until the code changes — never a toast */}
            <form
              className="mt-4"
              onSubmit={(e) => { e.preventDefault(); applyCoupon(code.trim() || null); }}
            >
              <label htmlFor="coupon" className="block text-[11px] font-medium uppercase tracking-wider text-muted">{t.coupon}</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="coupon"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t.couponPlaceholder}
                  aria-invalid={!!couponError}
                  aria-describedby={couponError ? 'coupon-error' : undefined}
                  className="field flex-1"
                  dir="ltr"
                />
                <button type="submit" className="btn btn-outline shrink-0 px-4">{t.apply}</button>
              </div>
              {couponError && (
                <p id="coupon-error" role="alert" className="mt-1.5 text-xs text-red-700">{couponError[lang]}</p>
              )}
              {coupon && !couponError && (
                <p className="mt-1.5 flex items-center justify-between text-xs text-emerald-700">
                  <span>✓ {coupon.label[lang]}</span>
                  <button type="button" onClick={() => { applyCoupon(null); setCode(''); }} className="cursor-pointer text-muted underline hover:text-ink">
                    {t.removeCoupon}
                  </button>
                </p>
              )}
            </form>

            <a href={lang === 'fa' ? '/checkout' : '/en/checkout'} className="btn btn-accent mt-5 w-full">
              {t.checkout}
            </a>
            <a href={lang === 'fa' ? '/shop' : '/en/shop'} className="btn btn-outline mt-2 w-full">
              {t.continueShopping}
            </a>

            <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-[11px] text-muted">
              {[t.trust1, t.trust2, t.trust3].map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m5 13 4 4L19 7" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular ${accent ? 'font-medium text-accent' : 'text-ink'}`}>{value}</dd>
    </div>
  );
}

export type { CartLine };
