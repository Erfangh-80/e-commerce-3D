import { useMemo, useRef, useState } from 'react';
import { useCart } from '../../lib/cart-store';
import { money, COUPONS } from '../../lib/cart';

type Lang = 'fa' | 'en';
type Step = 'contact' | 'payment' | 'done';

const T = {
  fa: {
    steps: ['اطلاعات', 'پرداخت', 'تأیید'],
    contact: 'اطلاعات تحویل', payment: 'پرداخت', review: 'تأیید سفارش',
    email: 'ایمیل', emailPh: 'you@example.com',
    name: 'نام و نام خانوادگی', namePh: 'مثلاً سارا محمدی',
    phone: 'شمارهٔ موبایل', phonePh: '۰۹۱۲ ۳۴۵ ۶۷۸۹', phoneHint: 'فقط برای هماهنگی ارسال',
    address: 'نشانی', addressPh: 'خیابان، پلاک، واحد',
    city: 'شهر', cityPh: 'تهران',
    postal: 'کد پستی', postalPh: '۱۰ رقم',
    next: 'ادامه به پرداخت', back: 'بازگشت',
    card: 'شمارهٔ کارت', cardPh: '۴۲۴۲ ۴۲۴۲ ۴۲۴۲ ۴۲۴۲',
    expiry: 'تاریخ انقضا', expiryPh: 'MM/YY', cvc: 'CVV', cvcPh: '۱۲۳',
    pay: (v: string) => `پرداخت ${v}`,
    demoNote: 'این پرداخت شبیه‌سازی‌شده است — هیچ داده‌ای ارسال نمی‌شود و پولی جابه‌جا نمی‌شود. از کارت تست استفاده کن.',
    testCard: 'کارت تست را پر کن',
    processing: 'در حال پردازش…',
    orderDone: 'سفارش ثبت شد', orderBody: 'این یک فروشگاه نمایشی است؛ پرداخت واقعی انجام نشد.',
    orderNo: 'شمارهٔ سفارش', keep: 'ذخیرهٔ رسید', home: 'بازگشت به فروشگاه',
    summary: 'خلاصهٔ سفارش', items: 'کالاها', subtotal: 'جمع', shipping: 'ارسال', tax: 'مالیات', discount: 'تخفیف', total: 'مبلغ نهایی',
    required: 'این فیلد لازم است', badEmail: 'ایمیل معتبر نیست', badPhone: '۱۰ رقم وارد کن',
    badCard: 'شمارهٔ کارت باید ۱۶ رقم باشد', badExpiry: 'قالب MM/YY', badCvc: '۳ یا ۴ رقم',
    empty: 'سبد خالی است', backToCart: 'بازگشت به سبد',
    fields: 'بخش‌های الزامی علامت‌گذاری شده‌اند',
  },
  en: {
    steps: ['Details', 'Payment', 'Done'],
    contact: 'Delivery details', payment: 'Payment', review: 'Review order',
    email: 'Email', emailPh: 'you@example.com',
    name: 'Full name', namePh: 'e.g. Sara Mohammadi',
    phone: 'Mobile number', phonePh: 'e.g. 0912 345 6789', phoneHint: 'Only used for delivery updates',
    address: 'Address', addressPh: 'Street, number, unit',
    city: 'City', cityPh: 'Amsterdam',
    postal: 'Postcode', postalPh: '10 digits',
    next: 'Continue to payment', back: 'Back',
    card: 'Card number', cardPh: '4242 4242 4242 4242',
    expiry: 'Expiry', expiryPh: 'MM/YY', cvc: 'CVV', cvcPh: '123',
    pay: (v: string) => `Pay ${v}`,
    demoNote: 'This payment is simulated — nothing is sent and no money moves. Use a test card.',
    testCard: 'Fill the test card',
    processing: 'Processing…',
    orderDone: 'Order placed', orderBody: 'This is a demo store; no real payment was taken.',
    orderNo: 'Order number', keep: 'Save receipt', home: 'Back to shop',
    summary: 'Order summary', items: 'Items', subtotal: 'Subtotal', shipping: 'Shipping', tax: 'Tax', discount: 'Discount', total: 'Total',
    required: 'This field is required', badEmail: 'Enter a valid email', badPhone: 'Enter 10 digits',
    badCard: 'Card number must be 16 digits', badExpiry: 'Use MM/YY', badCvc: '3 or 4 digits',
    empty: 'Your cart is empty', backToCart: 'Back to cart',
    fields: 'Required fields are marked',
  },
};

type Fields = Record<string, string>;
type Errors = Record<string, string>;

const TEST_CARD = { card: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' };

export default function Checkout({ lang = 'fa' }: { lang?: Lang }) {
  const t = T[lang];
  const cart = useCart();
  const [step, setStep] = useState<Step>('contact');
  const [fields, setFields] = useState<Fields>({ email: '', name: '', phone: '', address: '', city: '', postal: '', card: '', expiry: '', cvc: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [processing, setProcessing] = useState(false);
  const [orderNo, setOrderNo] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const n = (v: number) => money(v, lang);
  const set = (k: string, v: string) => {
    setFields((f) => ({ ...f, [k]: v }));
    // clear a field error as soon as the user starts fixing it
    setErrors((e) => (e[k] ? { ...e, [k]: '' } : e));
  };

  const validate = (keys: string[]): Errors => {
    const e: Errors = {};
    const digits = (s: string) => s.replace(/\D/g, '');
    for (const k of keys) {
      const v = (fields[k] ?? '').trim();
      if (!v) { e[k] = t.required; continue; }
      if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) e[k] = t.badEmail;
      // Iranian mobiles are 11 digits and start 09; a landline uses an area code
      if (k === 'phone' && !/^09\d{9}$/.test(digits(v).replace(/^0*/, '0'))) {
        // accept a pasted +98 number too
        const normalised = digits(v).replace(/^98/, '0');
        if (!/^09\d{9}$/.test(normalised)) e[k] = t.badPhone;
      }
      if (k === 'card' && digits(v).length !== 16) e[k] = t.badCard;
      if (k === 'expiry' && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(v)) e[k] = t.badExpiry;
      if (k === 'cvc' && !/^\d{3,4}$/.test(digits(v))) e[k] = t.badCvc;
    }
    return e;
  };

  /**
   * Errors go to the top summary AND inline under each field, and focus moves to
   * the summary so keyboard/screen-reader users land on the problem.
   */
  const submitContact = () => {
    const e = validate(['email', 'name', 'phone', 'address', 'city', 'postal']);
    setErrors(e);
    if (Object.keys(e).length) { summaryRef.current?.focus(); return; }
    setStep('payment');
  };

  const pay = async () => {
    const e = validate(['card', 'expiry', 'cvc']);
    setErrors(e);
    if (Object.keys(e).length) { summaryRef.current?.focus(); return; }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1400)); // simulated gateway round-trip
    const no = `KC-${Date.now().toString().slice(-6)}`;
    setOrderNo(no);
    cart.clear();
    setProcessing(false);
    setStep('done');
  };

  const errorList = useMemo(() => Object.entries(errors).filter(([, v]) => v), [errors]);

  if (cart.count === 0 && step !== 'done') {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-sm text-muted">{t.empty}</p>
        <a href={lang === 'fa' ? '/cart' : '/en/cart'} className="btn btn-primary mt-4">{t.backToCart}</a>
      </div>
    );
  }

  if (step === 'done') {
    const usedCard = fields.card.replace(/\d(?=\d{4})/g, '•').slice(-19);
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-lg rounded-xl border border-line bg-white p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 13 4 4L19 7" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t.orderDone}</h1>
          <p className="mt-2 text-sm text-muted">{t.orderBody}</p>
          <dl className="mt-6 divide-y divide-line rounded-md border border-line text-start text-sm">
            <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">{t.orderNo}</dt><dd className="font-mono">{orderNo}</dd></div>
            <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">{t.card}</dt><dd className="font-mono" dir="ltr">{usedCard}</dd></div>
            <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">{t.total}</dt><dd className="font-semibold tabular">{n(lastTotal.current)}</dd></div>
          </dl>
          <a href={lang === 'fa' ? '/shop' : '/en/shop'} className="btn btn-primary mt-6 w-full">{t.home}</a>
        </div>
      </div>
    );
  }

  lastTotal.current = cart.total;

  return (
    <div className="container-page py-10">
      <h1 className="text-title">{t.review}</h1>

      {/* stepper: orientation matters more than decoration */}
      <ol className="mt-6 flex items-center gap-2 text-xs" aria-label="steps">
        {t.steps.slice(0, 2).map((label, i) => {
          const current = (i === 0 && step === 'contact') || (i === 1 && step === 'payment');
          const done = i === 0 && step === 'payment';
          return (
            <li key={label} className="flex items-center gap-2">
              <span className={`grid size-6 place-items-center rounded-full text-[11px] font-semibold ${current ? 'bg-ink text-white' : done ? 'bg-ink/10 text-ink' : 'bg-paper-3 text-muted'}`}>
                {done ? '✓' : i + 1}
              </span>
              <span className={current ? 'font-medium text-ink' : 'text-muted'}>{label}</span>
              {i === 0 && <span className="mx-1 h-px w-6 bg-line" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="rounded-md border border-line bg-white p-5">
          {/* focusable error summary, linked to fields */}
          {errorList.length > 0 && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              aria-labelledby="err-title"
              className="mb-5 rounded-sm border border-red-200 bg-red-50 p-3"
            >
              <h2 id="err-title" className="text-sm font-semibold text-red-900">
                {lang === 'fa' ? 'چند مورد را باید اصلاح کنی' : 'Please fix these fields'}
              </h2>
              <ul className="mt-1 list-inside list-disc text-xs text-red-800">
                {errorList.map(([k, msg]) => (
                  <li key={k}><a href={`#f-${k}`} className="underline">{labelFor(k, t)}: {msg}</a></li>
                ))}
              </ul>
            </div>
          )}

          {step === 'contact' ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold">{t.contact}</h2>
              <p className="text-[11px] text-muted">{t.fields}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="email" label={t.email} value={fields.email} onChange={(v) => set('email', v)} error={errors.email} placeholder={t.emailPh} type="email" dir="ltr" required />
                <Field id="name" label={t.name} value={fields.name} onChange={(v) => set('name', v)} error={errors.name} placeholder={t.namePh} required />
                <Field id="phone" label={t.phone} value={fields.phone} onChange={(v) => set('phone', v)} error={errors.phone} placeholder={t.phonePh} hint={t.phoneHint} dir="ltr" required />
                <Field id="city" label={t.city} value={fields.city} onChange={(v) => set('city', v)} error={errors.city} placeholder={t.cityPh} required />
                <div className="sm:col-span-2">
                  <Field id="address" label={t.address} value={fields.address} onChange={(v) => set('address', v)} error={errors.address} placeholder={t.addressPh} required />
                </div>
                <Field id="postal" label={t.postal} value={fields.postal} onChange={(v) => set('postal', v)} error={errors.postal} placeholder={t.postalPh} dir="ltr" required />
              </div>
              <div className="flex gap-2 pt-2">
                <a href={lang === 'fa' ? '/cart' : '/en/cart'} className="btn btn-outline">{t.back}</a>
                <button type="button" onClick={submitContact} className="btn btn-accent flex-1">{t.next}</button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold">{t.payment}</h2>
              <div className="rounded-sm border border-sand/40 bg-[#fdf8ec] p-3 text-xs leading-relaxed text-ink-soft">
                {t.demoNote}
                <button
                  type="button"
                  onClick={() => setFields((f) => ({ ...f, ...TEST_CARD }))}
                  className="ms-2 cursor-pointer font-semibold underline decoration-dotted"
                >
                  {t.testCard}
                </button>
              </div>

              <Field id="card" label={t.card} value={fields.card} onChange={(v) => set('card', formatCard(v))} error={errors.card} placeholder={t.cardPh} dir="ltr" inputMode="numeric" required />
              <div className="grid grid-cols-2 gap-4">
                <Field id="expiry" label={t.expiry} value={fields.expiry} onChange={(v) => set('expiry', formatExpiry(v))} error={errors.expiry} placeholder={t.expiryPh} dir="ltr" inputMode="numeric" required />
                <Field id="cvc" label={t.cvc} value={fields.cvc} onChange={(v) => set('cvc', v.replace(/\D/g, '').slice(0, 4))} error={errors.cvc} placeholder={t.cvcPh} dir="ltr" inputMode="numeric" required />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setStep('contact')} className="btn btn-outline" disabled={processing}>{t.back}</button>
                <button type="button" onClick={pay} disabled={processing} className="btn btn-accent flex-1">
                  {processing ? (
                    <><span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> {t.processing}</>
                  ) : t.pay(n(cart.total))}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="rounded-md border border-line bg-white p-5 lg:sticky lg:top-20">
          <h2 className="text-sm font-semibold">{t.summary}</h2>
          <ul className="mt-3 space-y-3">
            {cart.cart.lines.map((l) => (
              <li key={l.key} className="flex gap-3">
                <img src={l.image} alt="" width="1200" height="900" loading="lazy" className="size-12 shrink-0 rounded-xs border border-line object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{l.name[lang]}</p>
                  <p className="text-[11px] text-muted">
                    {lang === 'fa' ? 'سایز' : 'Size'} {l.size} · × {l.qty}
                  </p>
                </div>
                <span className="shrink-0 text-xs tabular">{n(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-xs">
            <SumRow label={t.subtotal} value={n(cart.subtotal)} />
            {cart.discount > 0 && <SumRow label={t.discount} value={`−${n(cart.discount)}`} />}
            <SumRow label={t.shipping} value={cart.shipping === 0 ? (lang === 'fa' ? 'رایگان' : 'Free') : n(cart.shipping)} />
            <SumRow label={t.tax} value={n(cart.tax)} />
            <div className="flex justify-between border-t border-line pt-2 text-sm font-semibold">
              <dt>{t.total}</dt><dd className="tabular">{n(cart.total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[10px] leading-relaxed text-muted">
            {COUPONS.map((c) => c.code).join(' · ')}
          </p>
        </aside>
      </div>
    </div>
  );
}

/** Total captured for the receipt — the cart is cleared before the done screen. */
const lastTotal = { current: 0 };

function labelFor(key: string, t: typeof T.fa) {
  const map: Record<string, string> = {
    email: t.email, name: t.name, phone: t.phone, address: t.address, city: t.city,
    postal: t.postal, card: t.card, expiry: t.expiry, cvc: t.cvc,
  };
  return map[key] ?? key;
}

function formatCard(v: string) {
  return v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function formatExpiry(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

function SumRow({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><dt className="text-muted">{label}</dt><dd className="tabular">{value}</dd></div>;
}

function Field({
  id, label, value, onChange, error, placeholder, hint, type = 'text', dir, inputMode, required,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string;
  placeholder?: string; hint?: string; type?: string; dir?: 'ltr' | 'rtl';
  inputMode?: 'numeric' | 'text' | 'email'; required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="mb-1.5 block text-xs font-medium text-ink-soft">
        {label} {required && <span className="text-accent" aria-hidden="true">*</span>}
      </label>
      <input
        id={`f-${id}`}
        name={id}
        type={type}
        value={value}
        dir={dir}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={`${error ? `e-${id} ` : ''}${hint ? `h-${id}` : ''}`.trim() || undefined}
        className="field"
      />
      {error && <p id={`e-${id}`} className="mt-1 text-[11px] text-red-700">{error}</p>}
      {hint && !error && <p id={`h-${id}`} className="mt-1 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}
