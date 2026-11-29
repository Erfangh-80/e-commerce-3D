> ⚠️ **این سند ابزارهای «ویدیوی مرجع» (Wix/PostHog SaaS) است و جایگزین شده.** استک نهایی: `docs/10-decisions.md` و `docs/11-architecture.md`.

# جعبه‌ابزار (Toolchain) — با نسخه، نقش و جایگزین

> نسخه‌ها در تاریخ 2026-11-29 از `registry.npmjs.org` خوانده شده‌اند. همه «آخرین نسخه» هستند، نه حدس.

---

## ۱. هسته (اجباری)

| # | ابزار | نسخه | نقش | جایگزین / چرا نه |
|---|---|---|---|---|
| 1 | **Node.js** | 22.22+ (LTS 26 در زمان ضبط) | رانتایم CLI و Astro | — |
| 2 | **Astro** | `7.4.13` | فریمورک server-first با جزیره‌ها | Next.js (بدون مزیت ۰JS و SEO/سرعت)، Nuxt |
| 3 | **@wix/cli** + `npm create @wix/headless@latest` | `1.2.20` | ساخت site + dashboard + پروژه Astro + `wix release` | ساخت دستی بک‌اند (رد شد) |
| 4 | **@wix/astro** | `3.1.2` | integration: session/login + SDK در `astro.config.mjs` | — |
| 5 | **@wix/sdk** | `1.21.19` | کلاینت ویکس | — |
| 6 | **Tailwind CSS** | `4.3.5` | design system با `@theme` | CSS-in-JS (رد شد: JS بیشتر) |
| 7 | TypeScript | 5.x | تایپ‌ها از SDK | — |

---

## ۲. کامرس (Wix Headless modules)

| ماژول | نسخه | چه می‌دهد | رویدادهای مهم API |
|---|---|---|---|
| `@wix/stores` | `1.0.1010` | products, options, choices, variants, inventory, categories, ribbons, product info sections | `queryProducts`, `getProduct(slug)`, `getVariant`, `queryCategories` |
| `@wix/ecom` | `1.0.2708` | cart, line items, coupons, checkout session, orders, shipping/tax calc | `currentCart`, `addToCart`, `createCheckoutFromCurrentCart`, `getOrder` |
| `@wix/members` | `1.0.568` | signup/signin، verify email، OAuth، reset password، session | `login`, `register`, `sendEmailVerification`, `updateMember` |
| `@wix/data` | `1.0.552` | collections (`ProductModels`, `SavedDesigns`) | `insert/query/update` |
| `@wix/media` | `1.0.424` | آپلود/سرو glb و تصاویر | `upload`, `importFile` |
| `@wix/dashboard` (اختیاری) | — | اگر بعدا ادمین درون‑داشبورد ساختیم | — |

> همیشه از **`@wix/*` استفاده کن و نساز**: کارت، لاگین و لیست محصول خودساخته = بدهی فنی مادام‌العمر.

---

## ۳. سه‌بعدی

| ابزار | نسخه | نقش | نکته پیاده‌سازی |
|---|---|---|---|
| `three` | `0.187.0` | موتور | `GLTFLoader` + `DRACOLoader` + `MeshoptDecoder` + `KTX2Loader` |
| `@react-three/fiber` | `9.8.2` | رندر React | جزیره با `client:only="react"` |
| `@react-three/drei` | `10.7.9` | `OrbitControls`, `Environment`, `ContactShadows`, `useGLTF`, `Html` | `Suspense` + skeleton |
| `@types/three` | — | تایپ | — |
| `leva` (اختیاری) | — | پنل توسعه/تنظیم نور | فقط dev |

**الگوی کد customizer:**

```tsx
// هر mesh نام پارت دارد: upper / sole / laces / accent
<ShoeModel url={modelUrl} partColors={partColors} />
// internal: scene.traverse(mesh => partColors[mesh.userData.part] && mesh.material.color.set(...))
```

**ابزار ساخت مدل (خارج از runtime):** Tripo، Meshy (انتخاب ویدیو) — گزینه‌های دیگر: Tripo3D AI، Hyper3D، Gen3D Pro، 3D AI Studio.

---

## ۴. آنالیتیکس

| ابزار | نسخه/دستور | نقش |
|---|---|---|
| `posthog-js` | `1.455.4` | client events، feature flags، replay |
| `posthog-node` | latest | server events (`order_paid`, identify) |
| `npx @posthog/wizard@latest` | — | نصب/وایرینگ خودکار (پروژه + SDK + رویدادها) |
| PostHog MCP + skill | — | «instrument-product-analytics» / «instrument-error-tracking» |
| Reverse proxy | — | مسیر `/ingest` روی دامنه‌ی خودمان (بای‌پس ad blocker؛ ادعای ویدیو: +۱۰ تا ۳۰٪ رویداد) |

قرارداد نام‌گذاری رویداد (پیشنهاد، از ویدیو وام گرفته و یکدست شده):

```
product_viewed            { productId, slug, price }
product_image_clicked     { productId, index }
product_3d_opened         { productId, loadMs, meshCount }        ← قدیمی: viewer use
product_part_recolored    { productId, part, fromHex, toHex }
product_added_to_cart     { productId, variantId, qty, hasCustomDesign, designCode }
promotion_clicked         { promotionId, placement }
filter_applied            { category, priceMin, priceMax, color, sort }
search_performed          { query, resultCount }
cart_viewed               { itemCount, subtotal }
coupon_applied            { code, discount }
checkout_started          { cartId, itemCount, value }
order_paid                { orderId, revenue, currency, itemCount }   ← سرور
member_signin_completed / member_registration_submitted /
email_verification_completed / password_reset_requested /
profile_name_updated / member_signout_requested
three_d_error              { productId, reason, ua }               ← error tracking
```

---

## ۵. لایه agentic (نکته‌ی اصلی ویدیو)

| قطعه | چیست | دستور/محل |
|---|---|---|
| Claude Code (یا هر agent) | اجراکننده | VS Code extension یا CLI |
| **Wix plugin** (skills + MCP با هم) | دانش ویکس + دسترسی زنده | `plugin marketplace add wix-skills` سپس `plugin install … --scope user` |
| skills مورد استفاده | `wix-headless-kit`, `wix-app`, `wix-design`, `wix-manage`, `instrument-product-analytics`, `instrument-error-tracking` | داخل agent با `/skills` |
| **AGENTS.md** | حافظه پروژه | ریشه ریپو (کلود هم `CLAUDE.md` را می‌خواند، اما لازم نیست) |
| `prompts/template.md` | قالب پلن | `prompts/` |
| `prompts/README.md` | ایندکس پلن‌ها | `prompts/` |
| Git | commit بعد از هر قدم | — |
| Headless Chrome | اسکرین‌شات و مقایسه با دیزاین | از طریق agent |

> مهارت‌های JSM هم open-source منتشر شده‌اند (از جمله `scope` و `architect` که ایده را به scope + build spec تبدیل می‌کنند) — قابل استفاده، اختیاری.

---

## ۶. سرویس‌های خارجی و متغیرهای محیطی

```dotenv
# .env.local  (اعتبارسنجی با zod در src/lib/env.ts)
WIX_CLIENT_ID=            # از پروژه هدلس (بدون این هیچ APIای جواب نمی‌دهد)
WIX_CLIENT_SECRET=        # فقط سرور
WIX_SITE_ID=              # برای پست‌هاگ/API key manager
WIX_ADMIN_API_KEY=        # فقط برای اسکریپت seed/آپلود (server-only)
PUBLIC_POSTHOG_KEY=
PUBLIC_POSTHOG_HOST=      # یا /ingest برای reverse proxy
UNSPLASH_ACCESS_KEY=      # اختیاری، فقط اسکریپت دارایی‌ها
```

**قانون سخت‌گیرانه:** هیچ کلیدی که با `PUBLIC_` شروع نشده به bundle براوزر نمی‌رسد.

---

## ۷. اسکریپت‌ها (package.json)

```json
{
  "scripts": {
    "dev": "astro dev --port 4321 --host",
    "build": "astro build",
    "check": "astro check && tsc --noEmit",
    "test": "vitest run",
    "e2e": "playwright test",
    "shots": "node scripts/screenshots.mjs",     // 1440 + 390 → .artifacts/
    "seed:catalog": "tsx scripts/seed-catalog.ts",      // idempotent، از seed/catalog.json
    "seed:3d": "tsx scripts/upload-models.ts",          // یک مدل اول، بعد بقیه
    "release": "wix release"
  }
}
```

---

## ۸. چه چیزهایی لازم **نیست** (برای جلوگیری از over-engineering)

- ❌ دیتابیس جدا / ORM — Wix Data همان است
- ❌ Auth.js / Clerk — Wix Members
- ❌ Stripe SDK — checkout میزبانی‌شده
- ❌ State manager سنگین (Redux/Zustand) — جزیره‌ها state محلی دارند
- ❌ پنل ادمین — داشبورد ویکس
- ❌ CMS جدا — Wix CMS
- ❌ i18n در MVP (فاز P4)
