# نقشه ساخت و ریپوی agentic

> این سند ترتیب اجرا، تعریف هر پلن، و پیش‌نویس `AGENTS.md` + `prompts/template.md` است.
> فلسفه: **قبل از کد، پلن؛ بعد از کد، مدرک.**

---

## ۱. فازبندی

| فاز | پلن‌ها | خروجی قابل تحویل |
|---|---|---|
| **P0 زیرساخت** | 00, 01 | سایت زنده + agent مهارشده |
| **P1 پایه** | 02, 03 | design system + لندینگ روی mock DTO |
| **P2 هویت** | 04, 05, 06 | اکانت واقعی + فرآیند signup/verify/reset |
| **P3 داده** | 07, 08 | کاتالوگ واقعی + لندینگ متصل |
| **P4 کشف** | 09, 10 | shop/filters/PDP با واریانت و موجودی |
| **P5 تمایز** | 11, 12, 13 | ۳D viewer + customizer + design save |
| **P6 درآمد** | 14, 15 | کارت → چک‌اوت ویکس → سفارش → thank-you |
| **P7 یادگیری** | 16 | فانل + A/B «۳D می‌فروشد؟» |

---

## ۲. برنامه‌ی پلن‌ها (هر کدام یک فایل در `prompts/`)

| پلن | نام | ورودی لازم | خروجی/فایل‌های اصلی | معیار پذیرش |
|---|---|---|---|---|
| `00` | **project-scaffold** | `npm create @wix/headless@latest`, blank template | پروژه Astro + site | URL عمومی صفحه خالی + لوکال با داده واقعی |
| `01` | **agent-workflow** | Wix plugin/skills | `AGENTS.md`, `prompts/template.md`, `prompts/README.md` | agent قبل از کد پلن می‌دهد و می‌ایستد |
| `02` | **design-system** | تصویر brand sheet | `styles/global.css` توکن‌ها، `components/ui/*`، `/design-system` | match در ۱۴۴۰ و ۳۹۰ |
| `03` | **landing** | تصویر homepage | `index.astro` + sections | فقط از primitive؛ داده‌ی mock با shape DTO |
| `04` | **auth-ui** | ۲ تصویر auth | `auth/signin`, `auth/create-account` | فرم واقعی HTML، validation، states، بدون بک‌اند |
| `05` | **real-accounts** | Wix Members | wiring + account page + menu | signup→verify→login→edit name→signout، reCAPTCHA visible |
| `06` | **analytics-baseline** | PostHog | wizard + `lib/analytics/events.ts` | ۶ رویداد auth در Activity |
| `07` | **catalog-data-layer** | seed/catalog.json | `scripts/seed-catalog.ts`, `lib/storefront/products.ts` | ۱۲ محصول در داشبورد، هیچ قیمتی در کد نباشد |
| `08` | **landing-realdata** | — | تعویض mock، رویداد click | قیمت در داشبورد تغییر کند → سایت تغییر کند |
| `09` | **explore** | تصویر wix/explore | `shop.astro`, `category/[slug].astro`, فیلتر در URL | لینک فیلتر در incognito همان view |
| `10` | **product-page** | تصویر wix/details | `product/[slug].astro` + gallery/color/size | ۱۲ محصول، stock-aware، add to cart |
| `11` | **3d-assets** | seed glb | upload به Media + `ProductModels` | **یک مدل** اول لود شود (۳۰۰ms, ۹mesh, preset درست)، بعد ۱۱ مدل |
| `12` | **3d-viewer** | details design | `components/three/ShoeViewer.tsx` | چرخش/زوم/رنگ/fallback + error event |
| `13` | **customizer** | design system | `CustomizerPanel.tsx`, `SavedDesigns`, `designCode` | ذخیره → رفرش → ماندگار؛ کد در سفارش |
| `14` | **cart-checkout** | تصویر wix/cart | `cart.astro`, `api/checkout/session`, `thank-you`, past orders | کوپن + redirect + سفارش در داشبورد |
| `15` | **order-analytics** | order webhook | `api/webhooks/order-paid.ts` | رویداد `order_paid` با revenue از سرور |
| `16` | **experiments** | — | feature flag + فانل | مقایسه conversion دو گروه |

---

## ۳. قالب پلن (`prompts/template.md`)

```markdown
# NN — <نام فیچر>
status: draft | review | approved | done
طلب اصلی: <یک یا دو جمله از کاربر>

## Goal
<چه چیزی برای خریدار/صاحب فروشگاه ممکن می‌شود>

## Out of scope  (اجباری!)
- ...

## Decisions (ADR کوتاه)
| تصمیم | گزینه‌ها | انتخاب | دلیل |

## Steps  (هر قدم + روش چک)
1. ... — ✅ check: ...
2. ... — ✅ check: ...

## Files to touch
- create: ...
- modify: ...

## Acceptance criteria
- [ ] ...

## Result  (فقط در پایان)
- چه شد:
- چه فرق کرد با پلن و چرا:
- درس‌ها → پیشنهاد آپدیت AGENTS.md:
- پرامپت یک‌خطی که این را یک‌جا می‌ساخت:
```

---

## ۴. پیش‌نویس `AGENTS.md` (قابل استفاده مستقیم)

```markdown
# AGENTS.md — Kicks

## Product
Kicks = فروشگاه sneaker با سفارشی‌ساز سه‌بعدی. خریدار پارت‌های شو را رنگ می‌کند و همان طراحی را می‌خرد.
برند ساختگی است: از لوگو/نام/طرح برند واقعی استفاده نکن (دیزاین‌ها فقط مرجع چیدمان‌اند).

## Commands
- dev: `npm run dev` (port 4321)
- check: `npm run check`      build: `npm run build`      release: `wix release`
- seed: `npm run seed:catalog`  shots: `npm run shots`

## Docs first
قبل از کار: نسخه‌های نصب‌شده را چک کن، مستندات جاری را بخوان، و مشخص کن کدام skill مسئول است.

## Who owns what  ← مهم‌ترین بخش
| دامنه | مالک |
|---|---|
| هوستینگ، deploy، کاتالوگ، واریانت، موجودی، کارت، چک‌اوت، پرداخت، کوپن، مالیات، ارسال، ایمیل سفارش، اکانت‌ها | **Wix** |
| همه‌ی رویدادها، فانل، ریل‌پلی، flag | **PostHog** |
| UI، کامپوننت‌ها، design system، لایه‌ی نگاشت داده، ۳D viewer | **کد ما** |

اگر لازم شد یک مسئولیت را جابه‌جا کنی، **اول بپرس**. معماری نباید بی‌صدا drift کند.

## Rules (هر قانون + دلیل)
1. secrets هرگز به براوزر نرسد — توکن ویکس فقط سرور.
2. کار سنگین سمت سرور نکن؛ هر request ~۱ ثانیه CPU دارد.
3. قبل از افزودن پکیج، حذف داده، release یا خرج AI credit **بپرس**.
4. قیمت/موجودی را هیچ‌وقت در کد کپی نکن؛ از Wix بخوان.
5. totals را در صفحه جمع نزن؛ فقط از Wix.
6. کارت پرداخت هرگز به کد ما نمی‌رسد (checkout میزبانی‌شده).
7. هیچ PII به PostHog بدون تصمیم صریح.
8. دروغ نگو: اگر چیزی را تست نکردی، «verified» را تیک نزن.

## Building from designs
layout/spacing/size/color/type/icon/copy را match کن. هر مقدار → یک **token** (هیچ hex/px هاردکد).
بعد از ساخت: صفحه را در ۱۴۴۰ و ۳۹۰ باز کن، اسکرین‌شات بگیر و با دیزاین مقایسه کن.

## Known gotchas
- Wix signup فقط **reCAPTCHA visible** را قبول می‌کند (invisible رد می‌شود).
- glb در مستندات ویکس به‌عنوان نوع آپلود ذکر نشده؛ **اول یک مدل** را آپلود و از URL لود کن.
- locale سایت باید en-US باشد وگرنه قیمت بد فرمت می‌شود.
- `npm run build` type-check نمی‌کند؛ همیشه `npm run check` جدا.
- لینک‌های صفحه لندینگ تا ساخته شدن صفحه مقصد 404 می‌دهند — طبیعی است.
- فرم بدون `method="post"` رمز را در URL می‌فرستد.

## Reporting (بعد از هر فیچر)
1. **Done** — فایل‌به‌فایل چه تغییر کرد
2. **Verified** — با ✅/❌ چه چیزی را واقعا چطور تست کردم (خروجی واقعی)
3. **Your turn** — چه کاری از من می‌آید
4. **Test it yourself** — مراحل دقیق
5. **Proposed AGENTS.md updates**

## How to build features
0. تغییر کوچک → مستقیم. هر چیز بزرگ‌تر → این حلقه:
1. Understand (skills را لود کن، دیزاین و کد را بخوان)
2. **۲ تا ۴ سوال** در questions panel، گزینه‌ی پیشنهادی اول
3. Plan → فایل در `prompts/` طبق `template.md` + آپدیت `prompts/README.md`
4. **STOP** — تا تایید نگیرم هیچ کد اپ ننویس
5. Build — قدم‌به‌قدم، در سشن تازه
6. Verify با مدرک (تست + اسکرین‌شات + خروجی واقعی)
7. Close: `status: done`، بخش result، پیشنهاد آپدیت AGENTS.md

متن نهایی: `AGENTS.md` = «چه چیزی هنوز درباره پروژه درست است». `prompts/` = «هر فیچر چگونه ساخته شد».
```

---

## ۵. قواعدی که از تجربه‌ی ویدیو برای agent ما سخت‌گیرانه‌تر می‌کنیم

| در ویدیو | برای ما |
|---|---|
| تست دستی بعد از هر فیچر | Playwright smoke برای هر فیچر + اسکرین‌شات خودکار |
| رویدادها با نام آزاد | فقط از `lib/analytics/events.ts` (type-safe) |
| designCode ساختار غیررسمی | zod + نسخه (`v`) + unit test |
| مدل‌ها از seed آماده | pipeline تولید (Tripo/Meshy) + بودجه poly/mesh + draco |
| wasm `three` در جزیره | چک `client:only` و SSR-safety در DoD |
| کلید Unsplash تکی | اسکریپت assets با کش محلی، بدون وابستگی به API در runtime |
