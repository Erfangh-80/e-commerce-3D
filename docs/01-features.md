# فیچرها (Feature Inventory)

> این سند <<کل چیزی که ویدیو می‌سازد>> را به فیچرهای قابل‌ساخت شکسته و **معیار پذیرش** می‌دهد.
> ستون «منبع» = آیا این فیچر مستقیم از ویدیو آمده یا پیشنهاد ماست.

---

## ۰. نقش‌ها و پرسونا

| نقش | چه می‌خواهد |
|---|---|
| **Shopper (visitor)** | سریع دیدن محصول، چرخاندن ۳D، فیلتر، کارت/چک‌اوتِ بی‌دردسر |
| **Shopper (member)** | حساب، ذخیره طراحی، سفارش‌های قبلی |
| **Store owner** | مدیریت کاتالوگ/قیمت/موجودی/کوپن/سفارش **بدون کد** |
| **Developer/Architect** | agent کنترل‌شده، مرز مسئولیت، پلن و مدرک |

---

## ۱. نقشه فیچرها به ترتیب ساخت (Build Order)

ترتیب از ویدیو گرفته شده (چون هر فیچر به قبلی وابسته است):

```
F01 Project + Wix site + Astro                                 [زیرساخت]
F02 Agent workflow (AGENTS.md + skills + prompts/)             [زیرساخت]
F03 Design System + /design-system                              [پایه]
F04 Landing Page                                                [UI]
F05 Auth screens (بدون بک‌اند)                                  [UI]
F06 Real accounts (Wix Members)                                 [منطق]
F07 Analytics baseline (PostHog)                                [مشاهده]
F08 Catalog + Data Layer (seed 12 shoe)                         [داده]
F09 Landing wired به داده واقعی                                 [اتصال]
F10 Explore + search + filters در URL                           [UI+داده]
F11 Product Detail Page (گالری، واریانت، add to cart)           [هسته]
F12 3D assets در Wix Media + CMS                                [داده ۳D]
F13 3D Viewer در PDP                                           [هسته/تمایز]
F14 3D Customizer (رنگ هر پارت) + ذخیره طراحی                   [تمایز اصلی]
F15 Cart + Hosted Checkout + Thank you + سفارش‌های گذشته        [درآمد]
F16 Experiments (آیا ۳D می‌فروشد؟)                              [کسب‌وکار]
```

---

## ۲. جدول کامل فیچرها

| ID | فیچر | چیست | معیار پذیرش (سنجش‌پذیر) | وابسته | منبع |
|---|---|---|---|---|---|
| **F01** | پروژه و سایت | `npm create @wix/headless@latest` → site + dashboard + پروژه Astro روی `localhost:4321`؛ ریلز با `wix release` | صفحه خالی ولی **public URL** بالا می‌آید؛ داده لوکال = داده واقعی ویکس | — | ویدیو |
| **F02** | Agent Workflow | `AGENTS.md` (مالکیت/قوانین/دیزاین‌سازی/گزارش) + نصب Wix plugin + `prompts/template.md` + `prompts/readme.md` | agent قبل از کد پلن می‌سازد و **متوقف می‌شود**؛ گزارش «verified» با چک‌مارک دارد | F01 | ویدیو |
| **F03** | Design System | توکن‌ها (رنگ/تایپ/اسپیس/رادیوس/موشن) در `src/styles/global.css` + primitiveها در `components/ui` + صفحه `/design-system` در ۱۴۴۰px | همه صفحات بعدی فقط از primitive استفاده می‌کنند؛ صفحه دیزاین با شیت طراحی side-by-side می‌خورد | F02 | ویدیو |
| **F04** | Landing Page | Header, Hero carousel, Shop-by-category, New arrivals, Limited-collection banner, Popular now, Footer | اسکرین‌شات دسکتاپ+موبایل با دیزاین match؛ JS ارسالی کم (≈۲KB) | F03 | ویدیو |
| **F05** | Auth UI | sign-in + create-account: validation، loading/error، toggle رمز، Continue with Google، ریسپانسیو | فرم **HTML واقعی** با فیلد name و submit؛ در حالت بدون JS هم قابل submit | F03 | ویدیو |
| **F06** | Real Accounts | Wix Members: email+password، verification ۶رقمی، Google، forgot password، account menu در هدر، صفحه حساب (edit name, sign out)، reCAPTCHA **visible** (signup invisible را قبول نمی‌کند) | کاربر واقعی signup → ایمیل verify → login → edit name → signout؛ در Contacts ویکس member دیده می‌شود | F05 | ویدیو |
| **F07** | Analytics | PostHog wizard: browser analytics + error capture + logs؛ **۶ event سفارشی**: `member_signin_completed`، `member_registration_submitted`، `email_verification_completed`، `password_reset_requested`، `profile_name_updated`، `member_signout_requested` | رویدادها در Activity دیده شوند؛ identify برای member | F06 | ویدیو |
| **F08** | Catalog + Data Layer | seed ۱۲ sneaker (categories، عکس هر رنگ، sizes، designCode field، sections)؛ لایه `storefront` روی `@wix/stores` | ۱۲ محصول در داشبورد؛ صفحه homepage داده واقعی می‌خواند؛ **هیچ قیمتی در کد hardcode نیست** | F02 | ویدیو |
| **F09** | Landing → real data | تعویض mock با داده Wix (swap نه rewrite) + رویداد `product_clicked`، `promotion_clicked` | تغییر قیمت در داشبورد → رفرش → قیمت جدید بدون deploy | F04,F08 | ویدیو |
| **F10** | Explore | `/category/[slug]` + `/shop`، لیست category با **تعداد**، فیلتر قیمت و رنگ، sort، search | فیلترها در **URL** و قابل share؛ باز کردن لینک در incognito همان view را می‌دهد؛ کار بدون JS | F08 | ویدیو |
| **F11** | PDP | گالری+thumbnail، رنگ (variants)، سایز per رنگ (stock-aware)، add to cart، about/details، recommendations، دکمه ۳D | ۱۲ محصول باز شوند؛ سایز ناموجود غیرفعال؛ add to cart کار کند | F10 | ویدیو |
| **F12** | 3D Assets | آپلود glb به Wix Media + collection `ProductModels` (productId, modelUrl, parts, colorPresets) | **اول یک مدل** آپلود و از URL ویکس با three.js در headless Chrome تست می‌شود، بعد ۱۱ مدل دیگر | F08 | ویدیو |
| **F13** | 3D Viewer | دکمه/تامبنیل ۳D → R3F viewer از URL ویکس؛ drag/zoom؛ رنگ انتخاب‌شده اعمال شود؛ **fallback به عکس**؛ خطاها به PostHog | مدل لود، بچرخد، زوم کند، با تغییر رنگ واریانت رنگ عوض شود؛ با قطع ۳D عکس نمایش داده شود | F11,F12 | ویدیو |
| **F14** | Customizer | پنل Customize: انتخاب پارت (فقط پارتی که مدل دارد) + پالت رنگ؛ ذخیره طراحی برای member؛ تامبنیل دایره‌ای از ترکیب رنگ‌ها؛ **design code** | طراحی ذخیره → رفرش → همان طراحی سر جایش؛ در صفحه حساب قابل بازگشت | F13,F06 | ویدیو |
| **F15** | Cart & Checkout | کارت با تصویر/ویرایش، ±تعداد، upsell، کوپن، **checkout session از Wix + redirect**؛ thank-you page؛ سفارش‌های گذشته؛ backend event «order paid» → PostHog با revenue | کوپن اعمال شود؛ redirect به چک‌اوت ویکس؛ بازگشت به thank-you؛ سفارش در داشبورد با designCode؛ رویداد revenue در PostHog | F14 | ویدیو |
| **F16** | Experiments | فانل `product_viewed → added_to_cart → checkout_started`؛ A/B با feature flag روی order گالری (عکس اول / ۳D اول) | فانل بسازد؛ flag دو گروه بدهد؛ conversion هر گروه قابل مقایسه | F07,F15 | ویدیو + پیشنهاد ما |

---

## ۳. فیچرهای پیشنهادی ما (فراتر از ویدیو — فاز بعد)

| ID | پیشنهاد | ارزش | هزینه |
|---|---|---|---|
| P1 | **Multi-tenant / white-label** — یک قالب، چند فروشگاه | تبدیل پروژه به محصول | متوسط |
| P2 | **3D generation pipeline** — Tripo/Meshy API + optimized pipeline (draco/meshopt، KTX2) | مقیاس‌پذیری مدل‌ها | متوسط |
| P3 | **AR / Quick Look** (USDZ + `<model-viewer>`) | conversion | کم |
| P4 | **RTL/i18n + multi-currency** (مخاطب فارسی) | بازار ایران | کم-متوسط |
| P5 | **Reviews با عکس + UGC** (در ویدیو «no source» بود) | اعتماد | متوسط |
| P6 | **Wishlist / back-in-stock alert** | retention | کم |
| P7 | **Deep link به طراحی** (`?design=abc`) + share | رشد ویروسی | کم |
| P8 | **Perf budget در CI** — Lighthouse + بودجه JS برای هر route | حفظ مزیت Astro | کم |
| P9 | **Fallback استاتیک** برای صفحه محصول (اگر Wix قطع شد) | مقاومت | متوسط |
| P10 | **Admin: seed importer** (JSON → Wix) به‌صورت اسکریپت idempotent | onboarding سریع | کم |

---

## ۴. تعریف «Done» برای هر فیچر (Definition of Done)

این دقیقا همان چیزی است که در ویدیو به agent دیکته می‌شد:

1. `npm run check` بدون خطا
2. اسکرین‌شات **desktop 1440** و **mobile 390** و مقایسه با دیزاین مرجع
3. رفتار در **بدون JS** هم قابل قبول (فرم‌ها submit، فیلترها لینک)
4. `npm run build` + `wix release` موفق
5. رویدادهای مربوطه در PostHog دیده می‌شوند
6. فایل پلن: `status: done` + بخش `result` (چه شد، چه فرق کرد با پلن، درس‌ها)
7. آپدیت پیشنهادی `AGENTS.md`

---

## ۵. Edge cases که ویدیو عملا به آن‌ها برخورد (برای ما هم پیش می‌آید)

| مورد | راه‌حل ویدیو |
|---|---|
| عکس‌های stock لوگوی برند واقعی دارند (تضاد با قانون) | agent **سوال** کرد → قانون آپدیت شد (مجاز، با مسئولیت) |
| Unsplash API key فوری تایید نمی‌شود | placeholder موقت → بعدا کلید اضافه، agent خودش روی ENV سوار کرد |
| قیمت گم‌شده = باگ بی‌صدا (build پاس می‌شود) | guard در product card: «Price unavailable» + محاسبه درصد فقط با دو عدد معتبر |
| فرم بدون `method="post"` رمز را در URL می‌فرستد | افزودن `method="post"` (پیدا شده توسط agent در تست بدون JS) |
| Wix signup فقط reCAPTCHA **visible** را می‌پذیرد | پلن اصلاح شد: invisible → visible |
| جستجوی Google login در داشبورد پیدا نشد | agent صفحه را خواند و تشخیص داد Google از قبل فعال است |
| ثبت‌نام با ایمیل، نام/نام‌خانوادگی را ست نمی‌کرد | bug report کوتاه → fix |
| locale سایت `en-US` نبود → قیمت‌ها بد فرمت | تنظیم Language & Region در داشبورد |
| آپلود glb در help page ویکس مستند نبود | «اول **یک** مدل را آپلود و لود کن، بعد ۱۱ تای دیگر» |
| محدودیت سشن‌کوکی ویکس vs چک‌باکس «remember me» | چک‌باکس از دیزاین حذف شد |
| cart و order نباید اختلاف داشته باشند | totals همیشه از Wix، هیچ‌وقت جمع در صفحه |
