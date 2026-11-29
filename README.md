# e-commerce-3D

پیاده‌سازی یک فروشگاه e-commerce سه‌بعدی، بر اساس ویدیوی
**[How Senior Engineers Build 3D E-Commerce Stores with AI](https://youtu.be/xm0MCftqncA)**
(JavaScript Mastery — پروژه «Kicks»).

> وضعیت فعلی: **فاز تحقیق و معماری** — هنوز کد اپلیکیشن نوشته نشده.

---

## چیزی که هدف است

یک فروشگاه کتانی که محصول را با **مدل سه‌بعدی** می‌فروشد: خریدار شو را می‌چرخاند، هر پارت (زیره، بند، رویه، اکسنت) را رنگ می‌کند، طراحی را در حسابش ذخیره می‌کند و همان را می‌خرد. کد طراحی به سفارش می‌چسبد تا صاحب فروشگاه بداند چه چیزی بسازد — و همه‌ی این‌ها بدون نوشتن بک‌اند: **Wix Headless** صاحب کاتالوگ، کارت، چک‌اوت، اکانت و داشبورد است.

## استک

`Astro 7` + `Tailwind 4` + `React Three Fiber` + `Wix Headless (@wix/stores / ecom / members / data / media)` + `PostHog`

## اسناد

| سند | محتوا |
|---|---|
| **[docs/00-video-research.md](docs/00-video-research.md)** | تحلیل ویدیو: مشخصات، چپترها، استک کامل با نسخه، ۱۴ درس مهندسی |
| **[docs/01-features.md](docs/01-features.md)** | ۱۶ فیچر + معیار پذیرش + ۱۰ پیشنهاد فراتر از ویدیو + Definition of Done |
| **[docs/02-architecture.md](docs/02-architecture.md)** | نمای C4، لایه‌ها، نقشه فولدر، مدل داده، جریان‌ها، ۱۲ ADR، امنیت، بودجه عملکرد |
| **[docs/03-toolchain.md](docs/03-toolchain.md)** | جعبه‌ابزار با نسخه‌ی دقیق، ENVها، اسکریپت‌ها، و آنچه لازم **نیست** |
| **[docs/04-build-plan.md](docs/04-build-plan.md)** | ۱۷ پلن ساخت، قالب پلن، پیش‌نویس `AGENTS.md` آماده استفاده |

## سه اصل حاکم

1. **مالکیت صریح** — هر داده یک owner دارد؛ agent بدون اجازه مسئولیت جابه‌جا نمی‌کند.
2. **DTO-first** — داده‌ی موقت از روز اول با shape تایپ‌های Wix، تا اتصال «swap» باشد نه «rewrite».
3. **پلن قبل از کد، مدرک بعد از کد** — هر فیچر یک فایل پلن، و گزارش «چه چیز را واقعا تست کردم».

## قدم بعدی

تایید `docs/02-architecture.md` و `docs/01-features.md` → شروع از پلن `00-project-scaffold` و `01-agent-workflow`.
