# معماری سیستم (Express + Astro + three.js)

> جایگزین `docs/02-architecture.md` (که معماری Wix را توصیف می‌کند). این نسخه با تصمیم‌های `docs/10-decisions.md` هم‌راستاست.

---

## ۱. نمای کلان

```
┌────────────────────────────── Browser ──────────────────────────────┐
│  Astro SSR → HTML کامل (بدون JS برای محتوا)                          │
│  ایزوله‌ها (islands): [فیلتر] [پیکر رنگ/سایز] [کارت] [۳D viewer] [کاستومایزر] │
└───────────┬──────────────────────────────┬─────────────────────────┘
            │ fetch /api/* (same-origin, cookie)      │ dynamic import three.js
            ▼                              ▼
┌───────────────────────┐        ┌─────────────────────────────┐
│  Express 5 API        │        │  assets (repo/local)        │
│  /api/v1/*            │        │  shoes/*.glb (Draco)        │
│  /api/docs (Swagger)  │        │  shoes/*.jpg (رندرشده)      │
│  session cookie       │        │  در prod: /assets روی disk  │
└──────────┬────────────┘        └─────────────────────────────┘
           │ node:sqlite (بدون ORM)
           ▼
┌──────────────────────────────────────────────────────────────────┐
│  SQLite: users, sessions, products, variants, categories,        │
│          carts, cart_lines, orders, order_lines, coupons,        │
│          saved_designs, model_parts, analytics_events            │
└──────────────────────────────────────────────────────────────────┘
```

**اصل:** مرورگر فقط با `/api/v1` حرف می‌زند. هیچ کلیدی، هیچ منطق قیمتی، هیچ کوئری‌ای در فرانت نیست.

---

## ۲. تفکیک مسئولیت

| لایه | مسئول | نامالک |
|---|---|---|
| `apps/web` (Astro) | HTML، SEO، فرم‌ها، دیزاین سیستم، جزیره‌های ۳D | قیمت، موجودی، پرداخت |
| `apps/api` (Express) | کاتالوگ، کارت، سفارش، اکانت، طراحی‌های ذخیره‌شده، آنالیتیکس | رندر ۳D |
| `packages/contracts` | zod schema + تایپ‌ها + OpenAPI | منطق |
| `packages/3d` | کامپوننت‌های R3F، قرارداد پارتیشن مدل، توابع رنگ | داده |
| `assets/` (تولیدشده) | glb + تصاویر رندرشده | — |

---

## ۳. ساختار ریپو (npm workspaces، بدون ابزار اضافه)

```
e-commerce-3D/
├─ package.json                 # workspaces: apps/*, packages/*
├─ AGENTS.md
├─ prompts/
├─ assets/
│  ├─ generated/                # خروجی اسکریپت تولید (glb، jpg) — در git
│  └─ manifest.json             # ایندکس مدل‌ها و پارت‌ها
├─ apps/
│  ├─ api/
│  │  ├─ src/index.ts           # bootstrap express
│  │  ├─ src/openapi.ts         # تولید OpenAPI از zod
│  │  ├─ src/db/{schema.sql, migrate.ts, seed.ts}
│  │  ├─ src/repositories/*.ts  # تنها جایی که SQL دارد
│  │  ├─ src/routes/*.ts        # endpoints، هم‌زمان با openapi
│  │  ├─ src/services/*.ts      # منطق: cart، pricing، checkout، design code
│  │  ├─ src/lib/{session,password,errors}.ts
│  │  └─ test/*.test.ts
│  └─ web/
│     ├─ astro.config.mjs
│     ├─ src/pages/*.astro
│     ├─ src/i18n/{fa,en}.json
│     ├─ src/styles/global.css  # @theme tokens + rtl
│     └─ src/components/{ui,commerce,three}
└─ packages/
   ├─ contracts/                # zod، تایپ‌ها، نام رویدادها
   └─ three/                    # ShoeViewer، Customizer، partColors contract
```

**چرا workspaces؟** یک `npm install`، تایپ مشترک بین api و web بدون build زنجیره‌ای.

---

## ۴. قرارداد API (خلاصه؛ کامل در `docs/14-api.md` و Swagger UI)

```
POST   /api/v1/auth/register        { email, password, firstName, lastName }
POST   /api/v1/auth/login           { email, password }
POST   /api/v1/auth/logout
GET    /api/v1/auth/me
PATCH  /api/v1/auth/me              { firstName?, lastName? }

GET    /api/v1/products             ?category&color&size&priceMin&priceMax&q&sort&page
GET    /api/v1/products/:slug
GET    /api/v1/products/:slug/variants
GET    /api/v1/categories

GET    /api/v1/cart
POST   /api/v1/cart/lines           { productId, variantId, quantity, designCode? }
PATCH  /api/v1/cart/lines/:id       { quantity }
DELETE /api/v1/cart/lines/:id
POST   /api/v1/cart/coupon          { code }

POST   /api/v1/checkout/sessions    ← mock provider
POST   /api/v1/checkout/sessions/:id/pay   { method: 'mock-card' }
GET    /api/v1/orders
GET    /api/v1/orders/:id

GET    /api/v1/designs
POST   /api/v1/designs              { productId, partColors }
GET    /api/v1/designs/:code        ← عمومی، برای share

GET    /api/v1/models/:productId    { modelUrl, parts[], presets[] }

POST   /api/v1/events               { name, props }      ← آنالیتیکس
GET    /api/v1/health
GET    /api/docs                    ← Swagger UI
GET    /api/openapi.json
```

قواعد: پاسخ‌ها همیشه `{ data }` یا `{ error: { code, message, details? } }`؛ همه با zod اعتبارسنجی؛ همه در OpenAPI ظاهر می‌شوند (تست CI: spec ⊆ routes و routes ⊆ spec).

---

## ۵. مدل داده (SQLite)

```
users(id, email UNIQUE, password_hash, first_name, last_name, locale, created_at)
sessions(id, user_id, expires_at, created_at)
categories(id, slug, parent_id, name_fa, name_en, sort)
products(id, slug UNIQUE, name_fa, name_en, desc_fa, desc_en, base_price, currency,
         category_id, silhouette, ribbon, created_at)
product_images(id, product_id, url, alt_fa, alt_en, sort)
product_options(id, product_id, code)            -- 'color' | 'size'
option_choices(id, option_id, value, hex, sort)
variants(id, product_id, color, size, sku UNIQUE, price, stock)
model_parts(id, product_id, part_code, label_fa, label_en, default_hex, sort)
carts(id, user_id NULL, anon_token, currency, coupon_code, created_at)
cart_lines(id, cart_id, variant_id, quantity, design_code NULL, unit_price)
orders(id, user_id, email, status, subtotal, discount, tax, shipping, total, currency,
       shipping_json, design_codes_json, created_at)
order_lines(id, order_id, variant_id, product_name, quantity, unit_price, design_code)
coupons(code UNIQUE, kind, value, min_subtotal, max_uses, uses, expires_at)
saved_designs(id, user_id, product_id, part_colors_json, design_code UNIQUE, created_at)
analytics_events(id, name, props_json, session_id, user_id, created_at)
```

**قوانین:**
- قیمت واریانت = منبع حقیقت؛ `unit_price` در `cart_lines` فقط **snapshot** برای شناسایی تغییر قیمت (سرور در هر GET اختلاف را گزارش می‌کند).
- `totals` همیشه در سرور محاسبه و برگردانده می‌شود؛ کلاینت هیچ‌وقت جمع نمی‌زند.
- `design_code` هم در کارت و هم در سفارش؛ سفارش یک رکورد تغییرناپذیر است.

---

## ۶. قرارداد مدل ۳D (مهم‌ترین بخش محصول)

هر `glb` باید این قرارداد را رعایت کند، وگرنه CI رد می‌کند:

```jsonc
// assets/generated/sneaker-a1/meta.json  (کنار هر مدل)
{
  "id": "a1",
  "src": "a1.glb",
  "parts": ["mesh","sole","laces","caps","inner","stripes","band","patch"],
  "partLabels": { "mesh": ["رویه","Upper"], "sole": ["زیره","Sole"], "...": ["",""] },
  "presets": [
    { "name": ["قرمز کلاسیک","Classic Red"], "colors": { "mesh":"#C8102E", "sole":"#F5F5F5", "...": "..." } }
  ],
  "stats": { "tris": 22700, "textures": 2, "draco": true }
}
```

قواعد نام‌گذاری: **هر mesh یا material یک پارت با `code` از لیست ثابت** (`mesh, sole, laces, caps, inner, stripes, band, patch`). پارتی که در مدل نیست، در UI نمایش داده نمی‌شود — دقیقا مثل ویدیو («only the parts that the model has»).

**چرا این قرارداد؟** رنگ‌آمیزی روی `material.color` انجام می‌شود، نه تعویض تکسچر ⇒ تغییر رنگ ≈ صفر میلی‌ثانیه و بدون دانلود مجدد.

---

## ۷. جریان‌های کلیدی

### الف) کاستومایز و خرید
```
[PDP] → دکمه ۳D → <ShoeViewer> (lazy import three)
      → انتخاب پارت (raycast/traverse) → پالت → partColors state
      → [ثبت‌نام‌شده] POST /designs → designCode
      → POST /cart/lines {variantId, designCode}  → سرور قیمت را از variant می‌گیرد
      → POST /checkout/sessions  → { sessionId, total }
      → [صفحه پرداخت mock] → POST .../sessions/:id/pay
      → order (paid) → /order/[id] (صفحه موفقیت)
```

### ب) اکانت
```
POST /auth/register → scrypt hash (node:crypto) → session cookie (httpOnly, SameSite=Lax)
GET /auth/me → 200 | 401
```
بدون ایمیل واقعی: توکن verify در DB + لینک لاگ‌شده در کنسول؛ صفحه‌ی `/verify?token=`.

### ج) دوزبانه
```
مسیر بدون پیشوند = پیش‌فرض (fa). مسیر /en/* = انگلیسی.
Astro middleware: lang → <html lang dir>، i18n JSON، hreflang، و cookie ترجیح.
قیمت: IRT برای fa، USD برای en (نرخ در ENV، فرمت با Intl.NumberFormat).
```

---

## ۸. تصمیم‌های معماری جدید (ADR)

| # | تصمیم | گزینه رد‌شده | دلیل |
|---|---|---|---|
| A1 | Express 5 + TS، بدون framework | NestJS / Fastify | خواسته: ساده، صریح، بدون ابزار اضافه |
| A2 | zod → OpenAPI (تولید‌شده) | نوشتن دستی swagger-jsdoc | drift صفر؛ spec از همان اعتبارسنجی می‌آید |
| A3 | `node:sqlite` بیلتین | Prisma/Drizzle/better-sqlite3 | صفر پکیج، صفر باینری، صفر build |
| A4 | Astro SSR با adapter node | SPA/Next | HTML کامل + جزیره‌ی ۳D، SEO، سرعت |
| A5 | ۳D با override متریال | تعویض تکسچر/مدل | لحظه‌ای؛ نیازمند پارتیشن درست مدل |
| A6 | مدل‌ها تولید‌شده با اسکریپت | دانلود از Sketchfab/Meshy | لایسنس مطمئن، پارتیشن تحت کنترل، بدون هزینه |
| A7 | تصاویر محصول از رندر همان مدل | عکس stock | منبع واحد، هم‌راستایی رنگ واقعی، لایسنس صفر، حجم کم |
| A8 | mock payment پشت `PaymentProvider` interface | Stripe test | کاربر پرداخت واقعی نمی‌خواهد؛ فردا قابل تعویض |
| A9 | designCode با zod + نسخه | کد آزاد | امنیت + مهاجرت‌پذیری |
| A10 | RTL با logical properties در توکن‌ها | دو استایل‌شیت جدا | یک کدبیس، دو جهت |

---

## ۹. امنیت

1. `password_hash` با `scrypt` (بیلتین) + salt تصادفی؛ هرگز plain.
2. کوکی سشن `httpOnly`, `Secure` (prod), `SameSite=Lax`; rotate در login.
3. rate limit ساده در حافظه روی `/auth/*` و `/cart/*` (بدون پکیج).
4. همه‌ی ورودی‌ها zod؛ SQL فقط prepared statement.
5. `designCode` از کاربر → zod + فقط بخش‌های مجاز مدل.
6. صفحات پرداخت mock **کارت واقعی ذخیره نمی‌کنند**؛ هیچ فیلد CVV واقعی وجود ندارد.
7. CSP با allow-list محلی؛ هیچ CDN خارجی در مسیر حساس.

---

## ۱۰. کارایی

| بودجه | هدف |
|---|---|
| HTML صفحه محصول | < 60KB |
| JS جزیره‌ی ۳D (chunk اولیه) | < 180KB gz |
| مدل glb | < 400KB (Draco) |
| اولین فریم تعاملی ۳D | < 3s روی 4G |
| Lighthouse Performance (PDP) | ≥ 90 |
