> ℹ️ این سند **تحلیل ویدیوی مرجع** است و برای مقایسه نگه داشته می‌شود. تصمیم‌ها و معماری نهایی ما در `docs/10-decisions.md` به بعد است.

# تحلیل ویدیوی مرجع (Research)

> این سند «جواب سوال» است: ویدیو دقیقا چیست، چه چیزی می‌سازد، با چه ابزارهایی، و چرا.
> تاریخ استخراج: 2026-11-29 — منبع: ترنسکریپت کامل ویدیو + چپترها + بررسی نسخه‌ها روی npm registry

---

## ۱. مشخصات ویدیو

| مورد | مقدار |
|---|---|
| عنوان | **How Senior Engineers Build 3D E-Commerce Stores with AI \| A Complete Beginner's Tutorial** |
| کانال | JavaScript Mastery (Adrian Hajdin) — 1.28M subscriber |
| لینک | https://youtu.be/xm0MCftqncA |
| تاریخ انتشار | 27 نوامبر 2026 |
| آمار | ~28.2K view، 428 like |
| مدت | حدود ۲ ساعت و ۱۵ دقیقه (۱۰ چپتر) |
| خروجی پروژه | **Kicks** — یک فروشگاه واقعی sneaker با سفارشی‌ساز سه‌بعدی، live روی اینترنت |
| نحوه ساخت | کدنویسی با **AI coding agent** (Claude Code) به‌جای تایپ خط‌به‌خط — agent-agnostic |

### چپترهای ویدیو (این‌ها همان تسک‌های ساخت هستند)

| # | چپتر | زمان |
|---|---|---|
| 1 | Introduction (دمو کامل محصول) | 0:00 |
| 2 | Create Wix Project | 3:14 |
| 3 | Agent Setup (skills + MCP + AGENTS.md + پلن‌ها) | 11:53 |
| 4 | Design System | 28:06 |
| 5 | Landing Page | 37:36 |
| 6 | Authentication (فرم‌ها، بدون بک‌اند) | 54:02 |
| 7 | Wix Members (اکانت واقعی) | 1:02:24 |
| 8 | PostHog (آنالیتیکس) | 1:12:25 |
| 9 | بقیه: Data Layer، Explore، PDP، 3D Viewer، Customizer، Cart/Checkout، Experiments | تا انتها |

> نکته: چپتر ۹ ترنسکریپت به ۶ درس جدا شکسته می‌شود (پلن ۰۵ تا ۱۱). یعنی در مجموع **۱۱ پلن/فیچر** ساخته می‌شود.

---

## ۲. کانسپت محصول در یک پاراگراف

«Kicks» یک فروشگاه کتانی است که **محصول را نه با عکس، بلکه با مدل سه‌بعدی** می‌فروشد. خریدار می‌تواند شو را بچرخاند/زوم کند، **هر پارت (زیره، بند، رویه، اکسنت) را جدا رنگ کند**، طراحی را در حسابش **ذخیره** کند، و همان طراحی را با یک **design code** بخرد. صاحب فروشگاه همان design code را روی سفارش در داشبورد Wix می‌بیند و دقیقا می‌داند چه چیزی باید تولید شود.

سه تز اصلی ویدیو:

1. **«حدس نزن، مهارت بده»** — به‌جای اینکه agent از حافظه‌اش Wix را پیاده کند، به او Skills + MCP + مستندات زنده + قوانین پروژه می‌دهیم تا از کد تست‌شده‌ی خود Wix استفاده کند.
2. **«معماری را قفل کن»** — یک فایل «مالکیت» (Who owns what) تعریف می‌کند چه چیزی مال Wix است، چه چیزی مال PostHog، چه چیزی مال کد ما. agent بدون اجازه نمی‌تواند مسئولیت‌ها را جابه‌جا کند.
3. **«قبل از کد، پلن؛ بعد از کد، مدرک»** — هر فیچر یک فایل پلن می‌گیرد، تا زمانی که تایید نکنی کد نوشته نمی‌شود، و در پایان agent باید نشان دهد *واقعا چه چیزی را تست کرده* (نه اینکه «انجام شد»).

---

## ۳. استک کامل (با نسخه‌های تاییدشده)

### ۳.۱ فرانت‌اند / فریمورک

| ابزار | نسخه فعلی | چرا |
|---|---|---|
| **Astro** | `7.4.13` | server-first، صفر JS به‌صورت پیش‌فرض؛ فقط جزیره‌های تعاملی JS می‌فرستند. صفحه محصول ۲KB JS. SEO و سرعت بالا. |
| **Tailwind CSS** | `4.3.5` | پیاده‌سازی design system با توکن (`@theme`) |
| TypeScript | — | `npm run check` = astro check؛ تایپ‌ها از خود SDKها می‌آید |
| Lucide | — | آیکون‌ها (جایگزین free برای آیکون‌های پولی طراحی) |
| Font | — | جایگزین free برای Helvetica (مثلا Inter/Geist) |

> Astro به‌جای Next.js انتخاب شده چون: storefront = محتوا + SEO + سرعت؛ فقط «pickers, cart button, 3D viewer» نیاز به JS دارند. `astro.config.mjs` با `@wix/astro` لاگین و SDK را وایر می‌کند.

### ۳.۲ بک‌اند / کامرس — Wix Headless

| پکیج | نسخه | نقش |
|---|---|---|
| `@wix/sdk` | `1.21.19` | هسته کلاینت |
| `@wix/astro` | `3.1.2` | integration رسمی Astro (session/login + SDK) |
| `@wix/stores` | `1.0.1010` | **کاتالوگ**: products, options, variants, inventory, categories, ribbons |
| `@wix/ecom` | `1.0.2708` | **کارت / چک‌اوت / سفارش**: cart، checkout session، orders، coupons |
| `@wix/members` | `1.0.568` | **اکانت**: signup/signin، email verification، Google OAuth، forgot password، session |
| `@wix/data` | `1.0.552` | **CMS collections**: `ProductModels`, `SavedDesigns` |
| `@wix/media` | `1.0.424` | آپلود/سرو مدل‌های glb و عکس‌ها از Wix Media (static assets) |

مسئولیت‌هایی که **Wix** انجام می‌دهد و ما نمی‌نویسیم:
هوستینگ + release، کاتالوگ، options/variants، موجودی، category tree، کارت، **checkout میزبانی‌شده**، پرداخت (Stripe/PayPal/Apple Pay/Google Pay)، کوپن، مالیات، هزینه ارسال، ایمیل سفارش، اکانت‌ها، Contact/CRM، و **داشبورد صاحب فروشگاه**.

اجرای داده‌ها در Wix با **سه هویت**: `visitor` (ناشناس ولی با کارت)، `member` (لاگین‌شده)، `app` (سایت‌واید، فقط سمت سرور و بعد از چک کردن «چه کسی می‌پرسد»).

### ۳.۳ سه‌بعدی

| ابزار | نسخه | نقش |
|---|---|---|
| `three` | `0.187.0` | موتور |
| `@react-three/fiber` | `9.8.2` | رندر React برای three |
| `@react-three/drei` | `10.7.9` | OrbitControls، محیط، loader، contact shadow… |
| `@types/three` | — | تایپ |
| `@wix/data` (سرویس اسناد) | — | خواندن مدل از CMS |

نحوه پیاده‌سازی که در ویدیو انجام شد:
- مدل‌ها **glb**، بهینه‌شده، و به‌صورت **یک mesh برای هر پارت** (upper / sole / laces / accent) ساخته شده‌اند.
- مدل‌ها در **Wix Media** آپلود و در collection **ProductModels** ثبت می‌شوند: یک ردیف per product شامل `productId`، `modelUrl`، `parts` و **presets** رنگی.
- رندر با **React Three Fiber** داخل جزیره Astro؛ لود از URL ویکس (`Wix static assets`). تست agent: ۳۰۰ms، ۹ mesh، رنگ‌آمیزی preset درست.
- تغییر رنگ **واریانت** روی مدل به‌صورت real-time اعمال می‌شود (رنگ از انتخاب خریدار).
- **Fallback**: اگر ۳D لود نشد → همان گالری عکس نمایش داده می‌شود.
- تولید مدل با ابزارهای AI مثل **Tripo / Meshy** (و گزینه‌های دیگر: Tripo3D AI, Hyper3D, Gen3D Pro…) — در ویدیو آموزش داده نشد.

### ۳.۴ آنالیتیکس — PostHog

| ابزار | نقش |
|---|---|
| `posthog-js` (`1.455.4`) | client SDK در جزیره‌ها |
| PostHog Node SDK | رویدادهای سروری (`capture` از سمت سرور) |
| `@posthog/wizard` (`npx @posthog/wizard@latest`) | نصب خودکار: SDK، پروژه، ۱۰/۱۰ مرحله، وایرینگ دیتاسورس Wix |
| PostHog Reverse Proxy | عبور از ad blocker → طبق ادعای ویدیو ۱۰ تا ۳۰٪ رویداد بیشتر |
| PostHog MCP + skill | بعدا: «self-driving» و ساختن فیچر بر اساس داده |

مدل ذهنی: **event** = «چیزی که اتفاق افتاد» + properties (مثل productId، price) + person (distinct_id؛ تا قبل از لاگین anonymous و در cookie).
ابزارها: Trends، Funnels، **Session Replay**، Heatmaps، Error tracking، Feature flags، Surveys، Replay Vision (AI روی ریکوردینگ‌ها).

### ۳.۵ لایه Agentic Engineering (نکته اصلی ویدیو)

| قطعه | چیست |
|---|---|
| **AGENTS.md** | «حافظه پروژه»؛ agent قبل از هر پرامپت می‌خواند. بخش‌ها: product، brand، commands، docs-first، **who owns what**، rules + دلیل، building from designs، known gotchas، reporting، how to build features |
| **Skills** | فولدری با `SKILL.md` (name + description + instructions). کارهایی که agent بلد می‌شود «چطور» انجام دهد |
| **MCP** | اتصال زنده به سیستم بیرونی؛ «چه چیزی API امروز برمی‌گرداند» |
| **Plugin** | بسته‌ای که چند skill + MCP را با هم نصب می‌کند؛ از marketplace (repo گیت) |
| **`/skills`** | لیست skills نصب‌شده. استفاده‌شده: `wix-headless-kit`, `wix-app`, `wix-design`, `wix-manage`، `instrument-product-analytics`، `instrument-error-tracking` |
| **`prompts/template.md`** | قالب پلن: name/number/status، goal، **out of scope**، decisions (ADR کوتاه)، steps هرکدام با check، acceptance criteria، result (چه شد/چه فرق کرد/درس‌ها/پرامپت یک‌خطی) |
| **`prompts/readme.md`** | ایندکس یک‌خطی همه پلن‌ها با وضعیت |
| **حلقه فیچر** | ۱) understand (skills + design + code) → ۲) **۲ تا ۴ سوال با گزینه‌ها (recommended اول)** → ۳) plan در فایل → ۴) **STOP برای تایید** → ۵) build در سشن تازه → ۶) verify با مدرک → ۷) آپدیت AGENTS.md |

**پنجره context** هم عملا مدیریت می‌شود: پلن در فایل است، پس مکالمه طولانی هیچ‌وقت پلن را گم نمی‌کند؛ سشن تازه با تمرکز کامل پلن را می‌سازد.

### ۳.۶ ابزارهای جانبی

- **Unsplash API** — عکس‌ها (دمو: ۵۰ req/hour؛ credits page لازم است)
- **Headless Chrome** — agent بعد از هر صفحه اسکرین‌شات دسکتاپ + موبایل می‌گیرد و با دیزاین مقایسه می‌کند
- **Git** — agent بعد از هر قدم commit می‌کند
- **Wix CLI** (`npm create @wix/headless@latest` → پروژه Astro + site + dashboard)
- فونت/آیکون جایگزین رایگان (Helvetica → lookalike، Lucide)

---

## ۴. درس‌های مهندسی که در ویدیو عملا اجرا می‌شود (خیلی مهم برای کپی)

1. **DTO-first placeholder data** — داده‌ی موقت را از روز اول **دقیقا با shape تایپ‌های Wix** بساز. نتیجه: جایگزینی mock با داده واقعی «swap» است نه «rewrite». اگر shape غلط باشد `npm run check` می‌شکند.
2. **Design system قبل از هر صفحه** — توکن + primitive. چون هر پرامپت جدید یک فرصت برای اختراع رنگ/فونت جدید است. صفحه‌ی `/design-system` به‌عنوان test bench در ۱۴۴۰px تا با تصویر دیزاین مقایسه شود.
3. **معماری = مالکیت** — «who owns what» در AGENTS.md + قانون «قبل از جابه‌جا کردن یک مسئولیت از agent بپرس».
4. **پلن قبل از کد + out of scope اجباری** — agent دوست دارد «کمک» کند و فیچر اضافه بسازد؛ بخش out of scope جلوی این را می‌گیرد.
5. **verify با مدرک** — نتیجه‌ی agent باید «چه چیزی را چطور تست کردم» باشد، نه «تمام شد».
6. **قوانین با دلیل** — agent قانون را روی مواردی که فکر نکرده‌ای هم تعمیم می‌دهد.
7. **مرز امنیتی** — «secrets هرگز به براوزر نرسد»؛ server کار سنگین نکند (Wix به هر request ~۱ ثانیه CPU می‌دهد).
8. **تقسیم فیچر به دو پلن** — اول UI (فرم‌ها) بعد منطق (Wix Members). اگر همزمان بسازی، وقتی می‌شکند دو جا باید بگردی.
9. **فرم واقعی HTML** — قبل از JS کار می‌کند؛ در پلن بعد همان فرم به route ویکس post می‌شود. UI همان UI نهایی است.
10. **هرگز چک‌اوت/پرداخت را از صفر نساز** — session از Wix بگیر و redirect کن؛ کارت هیچ‌وقت به کد ما نمی‌رسد.
11. **Totals همیشه از Wix** — در صفحه جمع نمی‌زنیم تا کارت و سفارش اختلاف پیدا نکنند.
12. **قانون‌ها تغییر می‌کنند** — agent وقتی AGENTS.md با درخواست جدید تضاد دارد، **سوال می‌کند** و آپدیت پیشنهاد می‌دهد. همین‌طور وقتی یک قانون (reCAPTCHA invisible) عملا کار نکرد، در پلن اصلاح شد.
13. **آنالیتیکس از روز اول** — تا baseline داشته باشی و بتوانی ثابت کنی ۳D واقعا conversion را عوض کرد.
14. **ابطال‌پذیری در گیت** — هر قدم commit؛ هر پلن در فایل.

---

## ۵. 「آیا ۳D بیشتر می‌فروشد؟» — آزمایش واقعی ویدیو

فانل PostHog روی `product_viewed → product_added_to_cart → checkout_started` (۳D عمدا حذف شد تا خرید مستقیم از عکس هم شمرده شود).

- نتیجه دمو: ۲۸ نفر product view → ۵ نفر add to cart → ۲ نفر checkout (بیشترین ریزش: view→cart).
- پرس‌وجوی طبیعی: «آخرین سشنی که کاربر پارت را رنگ کرد و بعد add to cart کرد را پیدا کن» → PostHog خودش eventها را map کرد (`product_part_recolored` → `product_added_to_cart`).
- برای تصمیم «عکس اول باشد یا ۳D اول»: **Feature flag / A/B test** روی ordering گالری، با متریک conversion.

---

## ۶. چیزهایی که در ویدیو ساخته نشد (پس در MVP ما هم لازم نیست، ولی در نقشه‌راه هست)

ratings & reviews، wishlist، membership perks، free-shipping promises، size guide، style/origin، SKU نمایشی، order tracking UI، multi-currency، i18n/RTL، admin panel مستقل (چون Wix dashboard همان است)، ۳D generation pipeline (مدل‌ها آماده داده شد).

---

## ۷. محدودیت‌های لینک/منبع

- ویدیو از داخل شبکه‌ی این محیط مستقیما قابل پخش نبود؛ متن از سرویس ترنسکریپت عمومی گرفته شد (بدون دانلود ویدیو).
- کد پروژه (starter repo) و «Video Kit» (پلن‌ها، AGENTS.md، تصاویر دیزاین، seed catalog) **عمومی نیستند**؛ لینک Video Kit داخل توضیحات ویدیو قرار دارد. بنابراین این سند از روی ترنسکریپت + دانش عمومی ساخته شده.
- نسخه‌ها همان لحظه از **npm registry** خوانده شده‌اند (بالا).
