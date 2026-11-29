# قرارداد API — Express 5 + OpenAPI 3.1 + Swagger UI

> قاعده: **یک اسکیما، سه خروجی** — اعتبارسنجی درخواست/پاسخ، تایپ TypeScript فرانت، و مستند Swagger. نوشتن دستی مستند جدا ممنوع (drift).

---

## ۱. چرا zod → OpenAPI

```
packages/contracts/src/product.ts        ← zod schema (منبع یکتا)
        │  @asteasolutions/zod-to-openapi
        ├──────────▶  apps/api: validate(req.body) + typed handlers
        ├──────────▶  apps/api/src/openapi.ts  →  GET /api/openapi.json  →  /api/docs (Swagger UI)
        └──────────▶  apps/web: z.infer<typeof> برای fetch تایپ‌شده
```

تست CI: هر route ثبت‌شده در Express **باید** در spec باشد و برعکس (`test/openapi-coverage.test.ts`). اگر endpoint جدید بدون spec اضافه شد، build می‌شکند.

---

## ۲. پاسخ‌های استاندارد

```ts
type Ok<T>   = { data: T; meta?: { page?: number; perPage?: number; total?: number } };
type Err     = { error: { code: ErrCode; message: string; details?: unknown } };

type ErrCode =
  | 'VALIDATION_ERROR' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'OUT_OF_STOCK' | 'INVALID_COUPON' | 'DESIGN_INVALID'
  | 'RATE_LIMITED' | 'PAYMENT_FAILED' | 'INTERNAL';
```

HTTP: 200/201 برای موفق، 400/401/403/404/409/422/429/500 برای خطا. `409 OUT_OF_STOCK` با `details: { variantId, available }`.

---

## ۳. احراز هویت

- کوکی سشن `sid` (`httpOnly`, `SameSite=Lax`, `Secure` در prod، ۳۰ روز).
- `POST /auth/login` کوکی را rotate می‌کند (session fixation).
- کارت مهمان: کوکی `cart` (anon token) تا کاربر لاگین کند؛ در login، کارت مهمان به کاربر **merge** می‌شود.

---

## ۴. Endpoints

### Auth
| متد | مسیر | بدنه | خروجی |
|---|---|---|---|
| POST | `/auth/register` | `{email,password,firstName?,lastName?,locale?}` | `{user}` + کوکی |
| POST | `/auth/login` | `{email,password}` | `{user}` + کوکی |
| POST | `/auth/logout` | — | 204 |
| GET | `/auth/me` | — | `{user}` یا 401 |
| PATCH | `/auth/me` | `{firstName?,lastName?,locale?}` | `{user}` |
| POST | `/auth/verify-email` | `{token}` | 204 (در MVP توکن در لاگ) |
| POST | `/auth/password/forgot` | `{email}` | 204 (همیشه 204، بدون افشای وجود) |
| POST | `/auth/password/reset` | `{token,password}` | 204 |

قواعد ثبت‌نام: رمز ≥ ۸ کاراکتر، حداقل یک حرف و یک رقم، سقف ۷۲ بایت؛ `email` lowercase و unique (409).

### Catalog
| متد | مسیر | پارامترها |
|---|---|---|
| GET | `/categories` | `?tree=true` |
| GET | `/products` | `category,color,size,q,priceMin,priceMax,sort(newest\|price_asc\|price_desc\|popular),page,perPage` |
| GET | `/products/:slug` | — (شامل options، variants، images، model meta) |
| GET | `/models/:productId` | `{modelUrl, parts[], presets[], stats}` |

`GET /products` فقط `ProductSummaryDTO` می‌دهد (سبک)؛ جزئیات در `:slug`.

### Cart
| متد | مسیر | بدنه |
|---|---|---|
| GET | `/cart` | — (totals محاسبه‌شده در سرور) |
| POST | `/cart/lines` | `{variantId, quantity, designCode?}` |
| PATCH | `/cart/lines/:lineId` | `{quantity}` (۰ = حذف) |
| DELETE | `/cart/lines/:lineId` | — |
| POST | `/cart/coupon` | `{code}` |
| DELETE | `/cart/coupon` | — |
| POST | `/cart/merge` | `{anonToken}` (اختیاری، در login خودکار) |

اعتبارسنجی: `quantity` عدد صحیح ۱..۱۰؛ موجودی از `variants.stock`؛ خطای `OUT_OF_STOCK` با تعداد موجود.

### Checkout (mock provider)
| متد | مسیر | بدنه | خروجی |
|---|---|---|---|
| POST | `/checkout/sessions` | `{email?,shipping{...}}` | `{sessionId, amount, currency, lines[], expiresAt}` |
| GET | `/checkout/sessions/:id` | — | خلاصه |
| POST | `/checkout/sessions/:id/pay` | `{method:'mock-card', card:{number,exp,cvc,name}}` | `{order}` (پرداخت‌شده) یا `PAYMENT_FAILED` |
| POST | `/checkout/sessions/:id/fail` | — | برای تست مسیر خطا |

**کارت هرگز ذخیره نمی‌شود.** فقط آخرین ۴ رقم و برند (برای نمایش) در `shipping_json` نمی‌رود؛ در پاسخ پرداخت فقط `{last4, brand}` برمی‌گردد.
قوانین mock: کارت‌های تست —
`4242 4242 4242 4242` ⇒ موفق؛ `4000 0000 0000 0002` ⇒ رد؛ `4000 0000 0000 9995` ⇒ کمبود اعتبار.
این کارت‌ها در Swagger به‌عنوان examples هستند تا تست دستی ساده باشد.

### Orders
| متد | مسیر | توضیح |
|---|---|---|
| GET | `/orders` | فقط سفارش‌های کاربر (یا مهمان با توکن سفارش) |
| GET | `/orders/:id` | شامل `orderLines[].designCode` |

### Designs
| متد | مسیر | توضیح |
|---|---|---|
| GET | `/designs` | طراحی‌های ذخیره‌شده کاربر |
| POST | `/designs` | `{productId, partColors}` → `{code, created}` |
| GET | `/designs/:code` | **عمومی** (share): `{productId, partColors, presetName}` |
| DELETE | `/designs/:id` | فقط صاحب |

### Analytics
| متد | مسیر | توضیح |
|---|---|---|
| POST | `/events` | `{name, props, sessionId?}`؛ نام‌ها از لیست ثابت (`packages/contracts/events.ts`) |

### System
| متد | مسیر |
|---|---|
| GET | `/health` → `{status:'ok', db:'ok', version}` |
| GET | `/openapi.json` |
| GET | `/api/docs` (Swagger UI) |

---

## ۵. نمونه‌ی اسکیمای zod (قابل کپی)

```ts
// packages/contracts/src/cart.ts
export const AddLineInput = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10),
  designCode: z.string().max(512).optional(),
});
export const CartLineDTO = z.object({
  id: z.string(),
  productSlug: z.string(),
  name: z.string(),
  imageUrl: z.string().url(),
  colorPartHex: z.record(PartCode, z.string().regex(/^#[0-9a-fA-F]{6}$/)).optional(),
  quantity: z.number().int(),
  unitPrice: MoneyDTO,          // {amount: number, currency: 'USD'|'IRT'}
  lineTotal: MoneyDTO,
  designCode: z.string().optional(),
});
export const CartDTO = z.object({
  id: z.string(), lines: z.array(CartLineDTO),
  totals: z.object({
    subtotal: MoneyDTO, discount: MoneyDTO, tax: MoneyDTO,
    shipping: MoneyDTO.nullable(),   // فقط در checkout نهایی محاسبه می‌شود
    total: MoneyDTO,
  }),
  coupon: z.object({ code: z.string(), value: MoneyDTO }).nullable(),
});
```

---

## ۶. کدهای خطا در عمل (برای UI)

| کد | تجربه کاربر |
|---|---|
| `OUT_OF_STOCK` | روی همان سایز یک hint «فقط N عدد» + دکمه‌ی کاهش تعداد |
| `INVALID_COUPON` | زیر فیلد کد، متن قرمز کوتاه؛ ورودی حفظ می‌شود |
| `DESIGN_INVALID` | پنل کاستومایزر باز می‌شود و پارت مشکل‌دار هایلایت می‌شود |
| `PAYMENT_FAILED` | صفحه‌ی پرداخت با پیام `details.reason` و دکمه‌ی تلاش مجدد |
| `RATE_LIMITED` | «کمی بعد تلاش کنید» + `Retry-After` |

---

## ۷. دوزبانه در API

- خطاها متنی برنمی‌گردانند که UI نمایش دهد؛ فقط `code` + `meta`. متن فارسی/انگلیسی **در فرانت** از `i18n` می‌آید (`errors.OUT_OF_STOCK`).
- `?lang=fa|en` روی catalog برای نام/توضیح محصول (`name_fa` / `name_en`) — پیش‌فرض از `Accept-Language`.
- ارز: `IRT` برای fa، `USD` برای en؛ نرخ در `ENV.CURRENCY_RATE`، تبدیل فقط سمت سرور، گرد شده و `Intl.NumberFormat` سمت فرانت.

---

## ۸. Swagger UI — چه چیزی باید دیده شود

- دسته‌بندی tag: `Auth`, `Catalog`, `Cart`, `Checkout`, `Orders`, `Designs`, `Analytics`, `System`
- همه‌ی schemaها با مثال واقعی (product واقعی seed، design code نمونه، کارت‌های تست)
- `securitySchemes: { cookieAuth: { type:'apiKey', in:'cookie', name:'sid' } }`
- `Try it out` برای همه‌ی مسیرها روی `localhost` کار کند بدون CORS (same-origin)
- دکمه‌ی «Authorize» فقط برای کوکی؛ توکن دستی لازم نیست.

**این یکی از تحویل‌دادنی‌های رسمی است**: اسکرین‌شات `/api/docs` در گزارش نهایی + لینک در README.
