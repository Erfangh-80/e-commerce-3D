> ⚠️ **این سند معماری «ویدیوی مرجع» (Wix) است و جایگزین شده.** معماری نهایی ما: `docs/11-architecture.md`؛ تصمیم‌ها: `docs/10-decisions.md`.

# معماری (Architecture)

> تصمیم‌های معماری با دلیل و گزینه‌های ردشده. اصل حاکم: **مالکیت صریح** — هر داده یک owner دارد، هیچ داده‌ای دو جا زندگی نمی‌کند.

---

## ۱. نمای کلان (C4 مستوى ۱)

```
                    ┌──────────────────────── Browser ────────────────────────┐
                    │  HTML (server-rendered, 0 JS)  +  جزیره‌های تعاملی      │
                    │  [filters][picker][cart btn][3D viewer][customizer]     │
                    └───────────┬─────────────────────────┬──────────────────┘
                                │ posthog-js              │ fetch (same-origin)
                                ▼                         ▼
                    ┌───────────────────┐    ┌─────────────────────────────────┐
                    │   PostHog Cloud   │    │  Astro server (Wix hosted)      │
                    │  events/funnels   │◀───│  routes + islands + server fns  │
                    │  replay/flags     │    │  storefront data layer          │
                    └───────────────────┘    └──────────┬──────────────────────┘
                                                        │ @wix/sdk (server, tokens)
                                                        ▼
                        ┌────────────────── Wix Headless (backend) ──────────────────┐
                        │ Stores (catalog/variants/inventory)   eCom (cart/checkout) │
                        │ Members (accounts)   Data (CMS)   Media (glb/images)       │
                        │ + Owner Dashboard (catalog, orders, coupons, payments…)    │
                        └───────────────────────────────────────────────────────────┘
```

**مرز اعتماد:** براوزر هرگز توکن Wix نمی‌بیند. `@wix/astro` سشن را سمت سرور نگه می‌دارد؛ همه‌ی صداهای ویکس یا server-side هستند یا از راه routeهای خودمان.

---

## ۲. لایه‌ها و مسئولیت‌ها

| لایه | تکنولوژی | مسئول | **نامالک** |
|---|---|---|---|
| Presentation | Astro pages + components/UI | layout، SEO، فرم‌ها، گالری، برچسب‌گذاری رویداد | منطق قیمت، پرداخت |
| Islands | React + R3F | ۳D viewer، customizer، picker، cart actions،search/filter جزئی | گرفتن سفارش |
| Domain (data layer) | `src/lib/storefront/*` | نگاشت DTO ویکس → view-model، کوئری‌ها، کش | نگه‌داری کپی از قیمت |
| Server | Astro server endpoints + webhooks | cart token، checkout session، order-paid event، identify | اعتبارسنجی کارت |
| Backend | Wix | همه‌ی مسائل تجاری | — |
| Observability | PostHog | همه‌ی رویدادها | داده‌ی شخصی حساس |

### نقشه فولدر پیشنهادی

```
kicks/
├─ AGENTS.md                     ← حافظه پروژه (مالکیت، قوانین، gotchas)
├─ prompts/
│  ├─ README.md                  ← ایندکس پلن‌ها + وضعیت
│  ├─ template.md                ← قالب پلن
│  └─ 01-design-system.md … 16-experiments.md
├─ seed/                         ← catalog.json + محصولات + مدل‌های glb
├─ public/
├─ src/
│  ├─ pages/
│  │  ├─ index.astro             ← /
│  │  ├─ shop.astro              ← /shop (لیست + فیلتر)
│  │  ├─ category/[slug].astro
│  │  ├─ product/[slug].astro
│  │  ├─ cart.astro
│  │  ├─ checkout/thank-you.astro
│  │  ├─ account/index.astro
│  │  ├─ auth/signin.astro  auth/create-account.astro  auth/forgot-password.astro
│  │  ├─ design-system.astro     ← test bench
│  │  └─ api/
│  │     ├─ cart/add.ts  cart/remove.ts  cart/coupon.ts
│  │     ├─ checkout/session.ts
│  │     ├─ designs/save.ts  designs/list.ts
│  │     └─ webhooks/order-paid.ts
│  ├─ layouts/BaseLayout.astro   ← header/footer/slot + PostHog provider
│  ├─ components/
│  │  ├─ ui/                     ← Button, Input, Pill, Card, Badge, Nav, Thumbnail…
│  │  ├─ commerce/               ← ProductCard, PriceBlock, ColorSwatches, SizePicker, CartLine
│  │  ├─ sections/               ← Hero, CategoryRow, NewArrivals, Banner, Popular
│  │  └─ three/                  ← ShoeViewer.tsx, CustomizerPanel.tsx, CartBadge.tsx
│  ├─ lib/
│  │  ├─ storefront/             ← products.ts, categories.ts, cart.ts, checkout.ts, designs.ts
│  │  ├─ designs/                ← part-color schema + designCode encode/decode (zod)
│  │  ├─ analytics/              ← events.ts (ثابت‌های نام رویداد), server capture
│  │  ├─ types.ts                ← DTO های کپی‌شده از wix/stores (منبع حقیقت تایپ)
│  │  └─ env.ts                  ← zod validation برای ENV
│  ├─ styles/global.css          ← @theme توکن‌ها
│  └─ middleware.ts              ← cart token، locale، identify
├─ astro.config.mjs              ← react() + wix() + tailwind()
└─ .env.local
```

---

## ۳. مدل داده

### ۳.۱ از Wix (منبع حقیقت)

```
Product ──1:N── ProductOption ──1:N── OptionChoice
   │
   └──1:N── Variant( id, choices{color,size}, price, stock/SKU )
Category (درختی: men/women/kids → lifestyle/running/basketball)
Ribbon (new / bestseller)
Cart( id, lineItems[], appliedCoupon, totals )
Checkout( sessionId, url )  →  Order( id, lineItems, totals, paymentStatus )
Member( id, loginEmail, profile{ first,last } )
```

### ۳.۲ CMS collections ما (در Wix Data)

| Collection | فیلدها | کلید |
|---|---|---|
| `ProductModels` | `productId`, `modelUrl` (Wix Media), `parts[]`, `colorPresets[]`, `meshCount`, `size` | unique روی `productId` |
| `SavedDesigns` | `memberId`, `productId`, `partColors{part:hex}`, `designCode`, `thumbnailRef`, `createdAt` | ایندکس روی `memberId` |

### ۳.۳ قرارداد Design Code (مهم‌ترین بخش تمایز)

```
designCode = base64url( productId|upper:HEX|sole:HEX|laces:HEX|accent:HEX|v:1 )
             →  مثال کوتاه:  "kc1.U3RyaW5nOnJlZDoy..."
```
- **کنونیکال و مرتب** (پارت‌ها همیشه به ترتیب ثابت) تا کد قابل مقایسه و کش‌شدنی باشد.
- در کارت به‌عنوان **modifier/note** روی line item ویکس نوشته می‌شود تا در سفارش داشبورد دیده شود.
- `decode` سمت سرور انجام و اسکیما با **zod** اعتبارسنجی می‌شود (کد از کاربر می‌آید → ورودی غیرقابل‌اعتماد).
- نسخه‌دار (`v:1`) تا اگر بعدا پارتی اضافه شد، طراحی قدیمی نسوزد.

### ۳.۴ شکل داده در مرز (DTO-first)

```ts
// منبع: تایپ‌های @wix/stores (کپی در src/lib/types.ts)
export type ProductSummaryDTO = {
  _id: string; name: string; slug: string;
  price: { amount: string; currency: string };
  compareAtPrice?: { amount: string } | null;
  media: { url: string; alt: string }[];
  ribbon?: 'new' | 'bestseller';
  colorOptions: { name: string; hex: string; available: boolean }[];
};
```
> Mock و Wix هر دو دقیقا همین shape را می‌دهند ⇒ **swap نه rewrite**. `npm run check` تضمین می‌کند.

---

## ۴. جریان‌های کلیدی (Sequence)

### A) دیدن محصول
```
GET /product/:slug  →  server: storefront.getProduct(slug)  →  HTML (گالری، قیمت، واریانت‌ها)
                    →  hydration: ColorSwatches / SizePicker / ShoeViewer (فقط این‌ها JS)
                    →  posthog.capture('product_viewed', {productId, slug, price})
```

### B) افزودن طراحی‌شده به کارت
```
[Customizer] partColors (client state)
   → POST /api/designs/save  (member required)  →  SavedDesigns + designCode
   → POST /api/cart/add { productId, variantId, qty, designCode }
        server: cart.addLineItems({ catalogReference, quantity, ... })
                + designCode به‌عنوان modifier/note
   → posthog.capture('product_added_to_cart', {productId, variantId, hasCustomDesign, designCode})
```

### C) چک‌اوت (بدون لمس کارت)
```
GET /cart → totals از Wix (each refresh)
POST /api/checkout/session  → wix.ecom.createCheckoutFromCurrentCart({ channelType: 'WEB' })
   → redirect( checkoutUrl )            ← صفحه‌ی میزبانی‌شده ویکس
        └ پرداخت → redirect به /checkout/thank-you?orderId=...
POST /api/webhooks/order-paid (سرور، امضاشده)
   → posthog.capture('order_paid', { orderId, revenue, currency, designCodes })  + revenue property
```
> **قانون:** هیچ‌جا جمع نمی‌زنیم. `subtotal + tax + shipping − discount` فقط از پاسخ ویکس.

### D) اکانت
```
[form action="/auth/signin" method="post"]  ← HTML واقعی
   server: members.login(...) → session cookie (httpOnly) → redirect /account
   identify: posthog.identify(distinctId, { email })  ← سمت سرور
```
> signup فقط با **reCAPTCHA visible** (رفتار مستندشده ویکس در تست ویدیو).

---

## ۵. تصمیم‌های معماری (ADR خلاصه)

| # | تصمیم | گزینه‌های ردشده | دلیل |
|---|---|---|---|
| A1 | **Astro** با جزیره‌های React | Next.js CSR/SSR | صفحه فروشگاه = محتوا؛ ۹۸٪ صفحه HTML خالص، ~۲KB JS، SEO و LCP بهتر |
| A2 | **Wix Headless** به‌جای ساختن بک‌اند | Supabase/Medusa/custom؛ Shopify | پرداخت/مالیات/ارسال/اکانت/داشبورد آماده و قابل تحویل به مشتری غیرفنی |
| A3 | **checkout میزبانی‌شده** | چک‌اوت سفارشی + Stripe Elements | PCI، کارت هرگز به کد ما نمی‌رسد؛ هزینه‌ی نگه‌داری صفر |
| A4 | **DTO-first mock** | mock دلخواه، بعدا refactor | تبدیل mock→real یک swap است؛ تایپ‌چک جلوی drift را می‌گیرد |
| A5 | **۳D به‌صورت جزیره جدا + lazy** | ۳D در همه‌جا | هر بازدید نباید three.js دانلود کند؛ fallback عکس |
| A6 | **glb در Wix Media + CMS mapping** | glb در repo، یا CDN جدا | مدل‌ها artifact سنگین‌اند؛ CMS = قابل ویرایش توسط owner؛ یک منبع |
| A7 | **رنگ پارت با material color override** (نه تکستچر) | سواپ تکسچر/مدل | instant، بدون دانلود اضافه؛ نیازمندی: مدل mesh-per-part |
| A8 | **designCode در line item** | ذخیره فقط در CMS، یا metadata سفارش بعد از checkout | سفارش باید خودش حامل سفارشِ تولید باشد؛ CMS از دست می‌رود |
| A9 | **فیلترها در URL** (server-rendered) | فیلتر client-side | قابل share، کار بدون JS، SEO |
| A10 | **PostHog از روز اول** | افزودن در انتها | baseline برای آزمایش «۳D می‌فروشد؟» |
| A11 | **AGENTS.md + skills + پلن‌فایل** | prompt آزاد | جلوگیری از drift معماری، هزینه context، و «فیچرهای ناخواسته» |
| A12 | **همه‌ی رویدادها با نام ثابت در `lib/analytics/events.ts`** | رشته‌ای نوشتن رویداد در کد | یک منبع نام؛ فانل و گزارش یکدست |

---

## ۶. امنیت

1. هیچ توکن ویکس در براوزر؛ فقط `httpOnly` cookie سشن.
2. `app` identity (site-wide) **فقط** سمت سرور و بعد از چک «چه کسی می‌پرسد».
3. `designCode` و هر ورودی کاربر → **zod** + رندر escape‌شده.
4. webhook سفارش: امضا/توکن + idempotency key (روی `orderId`).
5. PostHog: PII حداقلی؛ ویدیو خودش به تضاد «identify ایمیل» با قانون «no PII» اشاره کرد → تصمیم: ایمیل هش یا حذف.
6. rate limit روی `/api/*` عمومی (add to cart، coupon).
7. `Content-Security-Policy` با allow-list برای posthog + wix static.

---

## ۷. Performance Budget

| صفحه | HTML | JS (خودمان) | سه‌بعدی | LCP هدف |
|---|---|---|---|---|
| `/` | ~30KB | ~2KB | — | < 1.8s |
| `/product/*` | ~40KB | ~6KB | lazy، `<canvas>` بعد از تعامل | < 2s |
| 3D viewer فعال | — | R3F chunk | 300–900KB glb (draco/meshopt) | تعاملی بودن گالری قبل از ۳D |

قواعد: مدل با **draco/meshopt** فشرده؛ تکسچر **KTX2**؛ `Suspense` + skeleton; `prefers-reduced-motion`; بدون فونت بلاکینگ.

---

## ۸. تست و DevOps

| سطح | ابزار |
|---|---|
| Type | `astro check` (npm run check) |
| Unit | Vitest برای `designCode`، price guard، DTO mapper |
| E2E | Playwright: signup (mock)، filter URL، add-to-cart، ۳D fallback، coupon |
| بصری | اسکرین‌شات ۱۴۴۰/۳۹۰ و diff با دیزاین (headless chrome — همان چیزی که agent انجام می‌داد) |
| Perf | Lighthouse CI + بودجه JS per-route |
| Analytics | smoke: هر event در PostHog با یک تست |
| Deploy | `wix release` (هوستینگ ویکس) + preview URL برای هر تغییر |

---

## ۹. ریسک‌ها و کاهش

| ریسک | اثر | کاهش |
|---|---|---|
| قفل شدن به Wix (vendor lock-in) | مهاجرت سخت | لایه `lib/storefront` تنها نقطه‌ی تماس؛ DTOها استاندارد؛ checkout قابل جایگزینی |
| هزینه پلن Premium برای پرداخت واقعی | راه‌اندازی | manual payments برای تست؛ Stripe فقط در go-live |
| کیفیت مدل‌های glb | تجربه ۳D | budget پالی‌گان (مثلا ≤ 40k tri)، کنوانسیون نام پارت‌ها، QA اتوماتیک meshCount |
| ثابت ماندن schema پارت‌ها | designCode خراب | `v` نسخه‌دار + مهاجرت‌پذیر |
| PostHog و ad blocker | داده ناقص | reverse proxy روی دامنه خودمان |
| محدودیت CPU سمت سرور ویکس | تایم‌اوت | منطق سنگین client-side یا قبل از deploy؛ در AGENTS.md به‌عنوان قانون |
| Astro 7 + R3F جزیره | مشکلات SSR | `client:only="react"` برای viewer، guard `typeof window` |
