# e-commerce-3D

فروشگاه کتانی سه‌بعدی با کاستومایزر پارت‌به‌پارت — الهام‌گرفته از پروژه «Kicks» در ویدیوی
[How Senior Engineers Build 3D E-Commerce Stores with AI](https://youtu.be/xm0MCftqncA).

> **وضعیت:** کاستومایزر ۳D و صفحات فروشگاه کار می‌کنند (fa/en).
> بک‌اند Express، سبد خرید واقعی و پرداخت mock در ادامه می‌آیند.

---

## اجرا

نیازمندی: **Node 22+** (از `node:sqlite` بیلتین استفاده می‌کنیم، پس Node 20 کافی نیست).

```bash
npm install
npm run dev        # http://localhost:4321
```

| دستور | کار |
|---|---|
| `npm run dev` | سرور توسعه روی `0.0.0.0:4321` |
| `npm run build` | بیلد SSR (خروجی در `dist/`) |
| `npm run preview` | اجرای بیلد تولیدی (بعد از `build`) |
| `npm run check` | تایپ‌چک کل پروژه با `astro check` |
| `npm run gen:models` | بازتولید مدل ۳D (اختیاری، مدل کامیت‌شده است) |
| `npm run gen:images` | بازتولید ۳۶ تصویر کاتالوگ از مدل |

### صفحه‌ها

| مسیر | توضیح |
|---|---|
| `/` | لندینگ فارسی (RTL) |
| `/shop` | کاتالوگ با فیلتر در URL: `?category=kids&color=cobalt&min=100&sort=price_asc` |
| `/product/runner-a1` | صفحه محصول + نمایش ۳D + کاستومایزر |
| `/en` , `/en/shop` , `/en/product/runner-a1` | نسخه انگلیسی (LTR) |

> پروژه **SSR** است (`output: 'server'` + `@astrojs/node`)، چون فیلترها در هر درخواست روی سرور اعمال می‌شوند تا لینک‌ها قابل اشتراک باشند و بدون JavaScript هم کار کنند.
> اگر پشت پروکسی اجرا می‌شوی، `allowedHosts` در `astro.config.mjs` را برای دامنه‌ی خودت تنظیم کن.

---

## استک

| لایه | انتخاب |
|---|---|
| فرانت | **Astro SSR** (HTML کامل + جزیره‌های ۳D) |
| بک‌اند | **Express 5 + TypeScript** — خودمان، با **OpenAPI 3.1 + Swagger UI** |
| دیتابیس | **SQLite** با `node:sqlite` بیلتین (بدون ORM، بدون پکیج) |
| قرارداد | **zod** → هم اعتبارسنجی، هم OpenAPI، هم تایپ فرانت |
| ۳D | **three.js + React Three Fiber + drei** |
| پرداخت | **شبیه‌سازی‌شده** (پشت interface آماده‌ی تعویض) |
| زبان | **فارسی (RTL، پیش‌فرض) + انگلیسی (LTR)** |
| دارایی‌ها | مدل و تصویر **تولیدشده توسط خودمان** — لایسنس و هزینه صفر |

## اولویت شماره یک

**دقت محصول ۳D و کاستومایز، به همان کیفیت ویدیو.** این تنها معیاری است که با تست عینی سنجیده می‌شود (golden screenshot < 0.5%، ΔE رنگ < 3، استقلال پارت‌ها، TTI < 3s) — `docs/13-3d-customizer.md`.

## سه اصل

1. **قرارداد قبل از کد** — zod ⇒ OpenAPI ⇒ تایپ فرانت؛ drift غیرممکن.
2. **رنگ روی متریال، نه تعویض تکسچر** — تغییر رنگ لحظه‌ای، بدون دانلود (نیازمند پارتیشن صحیح مدل).
3. **پلن قبل از کد، مدرک بعد از کد** — هر فیچر یک فایل در `prompts/`.

## اسناد

| سند | محتوا |
|---|---|
| **[docs/10-decisions.md](docs/10-decisions.md)** | **تصمیم‌های نهایی (منبع حقیقت)**، استک با نسخه، چه چیزی از ویدیو نگه داشتیم |
| **[docs/11-architecture.md](docs/11-architecture.md)** | نمای کلان، ساختار monorepo، مدل داده SQLite، جریان‌ها، ADRها، امنیت |
| **[docs/13-3d-customizer.md](docs/13-3d-customizer.md)** | **سند مرجع کیفیت ۳D**: پایپ‌لاین، قرارداد پارت، ۸ تست پذیرش |
| **[docs/14-api.md](docs/14-api.md)** | قرارداد API، خطاها، Swagger، mock payment، دوزبانه |
| **[docs/12-assets-plan.md](docs/12-assets-plan.md)** | گزینه‌های مدل رایگان، داوری، **پایپ‌لاین تولید procedural**، لایسنس‌ها |
| **[docs/15-roadmap.md](docs/15-roadmap.md)** | ترتیب فازها، ۲۰ پلن، معیار «آماده دمو» |
| [docs/01-features.md](docs/01-features.md) | فیچرهای ویدیوی مرجع + معیار پذیرش + پیشنهادهای اضافه |
| [docs/00-video-research.md](docs/00-video-research.md) | تحلیل کامل ویدیو (چپترها، استک، ۱۴ درس مهندسی) |
| [docs/02](docs/02-architecture.md) / [docs/03](docs/03-toolchain.md) / [docs/04](docs/04-build-plan.md) | اسناد معماری **ویدیوی مرجع** (تاریخی، برای مقایسه) |

## یافته‌ی مهم درباره‌ی دارایی ۳D

یک مدل مرجع واقعی را دانلود و **تحلیل کردم**: ۱ مش، **۸ primitive با نام پارت** (`laces, mesh, caps, inner, sole, stripes, band, patch`)، ۲۲٬۷۰۰ مثلث، Draco، ۲ تکسچر (normal + ORM). یعنی «رنگ‌آمیزی هر پارت» با override متریال کاملا ممکن است و می‌توانیم از ۴ پارت ویدیو بهتر عمل کنیم. جزئیات و تصمیم: `docs/12-assets-plan.md`.

## قدم بعدی

بک‌اند **Express 5 + Swagger** (`docs/14-api.md`، پلن‌های `02` و `14`–`16` در `docs/15-roadmap.md`):
کاتالوگ از SQLite، سبد خرید با توکن مهمان، کوپن، پرداخت mock و سفارش با **design code** — بعد اتصال صفحه محصول به API.
