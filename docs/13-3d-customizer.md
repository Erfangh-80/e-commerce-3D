# ۳D و کاستومایزر — سند مرجع کیفیت

> اولویت شماره یک. این سند می‌گوید **دقیقا** چه چیزی می‌سازیم، چطور، و با چه عددی «مثل ویدیو» ثابت می‌شود.
> مرجع رفتاری: دمو Kicks در ویدیو (چرخاندن، زوم، تغییر رنگ زنده، کاستومایز پارت‌به‌پارت، ذخیره در حساب، design code در سفارش).

---

## ۱. چیزهایی که باید دقیقا مثل ویدیو باشد (چک‌لیست بازدید)

| # | رفتار | جزئیات |
|---|---|---|
| 1 | **۳D داخل همان کادر عکس** | دکمه/تامبنیل «۳D» در گالری؛ با کلیک، مدل در همان قاب رندر می‌شود (نه مودال تمام‌صفحه جدا) |
| 2 | **چرخاندن و زوم** | درگ = orbit، اسکرول/دو‌انگشت = zoom، با اینرسی و محدوده‌ی مجاز (نه اینکه شو غیب شود) |
| 3 | **تغییر رنگ واریانت ⇒ رنگ مدل** | انتخاب رنگ کفش در پیکر، مدل را با همان رنگ‌آمیزی preset نشان می‌دهد، **بدون لود مجدد** |
| 4 | **دکمه Customize** | پنل باز می‌شود؛ پارتی که مدل دارد لیست می‌شود (Upper/Sole/Laces/Accent …) |
| 5 | **رنگ هر پارت مستقل** | انتخاب پارت → پالت → همان پارت فورا عوض می‌شود |
| 6 | **حلقه‌ی رنگ کنار واریانت** | تامبنیل دایره‌ای که سهم رنگ‌های انتخابی را نشان می‌دهد (conic-gradient) |
| 7 | **ذخیره در حساب** | فقط برای لاگین‌شده؛ پس از ذخیره، کد طراحی تولید و در حساب قابل بازیافت |
| 8 | **ماندگاری** | رفرش صفحه ⇒ طراحی سر جایش است؛ رفتن به شوی دیگر و برگشتن ⇒ همان طراحی |
| 9 | **design code در سفارش** | کارت و سفارش کد طراحی را نگه می‌دارند (نسخه‌ی تولید برای انبار) |
| 10 | **fallback** | اگر WebGL/مدل نیامد، گالری عکس بدون خطا نمایش داده می‌شود |
| 11 | **Fallback عکس‌ها هم رنگ‌آگاه** | تصویر تامبنیل هر واریانت با همان پالت رندر شده (نه عکس ثابت) |

---

## ۲. پایپ‌لاین رندر (تصمیم‌های فنی)

```
<canvas>  ← R3F Canvas (client:only="react")
 ├─ <ShoeModel url>            useGLTF + DRACOLoader (local decoder)
 │    ├─ traverse: mesh.userData.part = material.name  (نرمال‌سازی نام)
 │    └─ material = material.clone()  ← هر mesh متریال مستقل خودش
 ├─ <color override>            mesh.material.color.setStyle(hex)  (sRGB-aware)
 ├─ <Environment files=hdri>    HDRI از Poly Haven (CC0)، intensity ~0.9
 ├─ <directionalLight>          کلید نرم + fill ضعیف
 ├─ <ContactShadows>            سایه‌ی نرم زیر کفش (drei)
 ├─ <OrbitControls>             enablePan=false, minPolar/maxPolar محدود
 └─ <Center><Stage-like framing>
```

**چرا override متریال و نه تعویض تکسچر:** تغییر رنگ با `material.color` در ~۰ms اتفاق می‌افتد، حافظه/شبکه اضافه مصرف نمی‌کند، و با AO/normal map موجود ترکیب می‌شود (سایه‌ها و بافت حفظ می‌شوند). تعویض تکسچر یعنی هر رنگ = یک دانلود جدید و یک pop بصری.

**نکته‌ی حساس three.js:** در glTF، متریال‌ها بین primitiveها **مشترک** هستند. اگر بدون `clone()` رنگ بدهی، همه‌ی پارت‌هایی که متریال مشترک دارند با هم عوض می‌شوند. پس یک‌بار موقع لود، برای هر mesh متریال را clone و `mesh.material.color` را مستقل می‌کنیم. این تست دارد (بخش ۷).

```ts
// packages/three/src/ShoeModel.tsx
const { scene } = useGLTF(url, true);           // true = draco
const parts = useMemo(() => {
  const map = new Map<PartCode, THREE.Mesh[]>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const part = normalizePart(mats[0]?.name, m.name);  // 'mesh'→upper …
    if (!part) return;
    m.material = mats.map((x) => x.clone());           // ← حیاتی
    m.userData.part = part;
    map.set(part, [...(map.get(part) ?? []), m]);
  });
  return map;
}, [scene]);
```

---

## ۳. اعمال رنگ (قرارداد)

```ts
export type PartCode = 'upper'|'sole'|'laces'|'caps'|'inner'|'stripes'|'band'|'patch';
export type PartColors = Partial<Record<PartCode, string>>;   // '#RRGGBB' فقط

export function applyColors(parts: Map<PartCode, THREE.Mesh[]>, colors: PartColors) {
  for (const [part, meshes] of parts) {
    const hex = colors[part];
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) continue;   // ورودی غیرقابل‌اعتماد
    for (const m of meshes) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) (mat as THREE.MeshStandardMaterial).color.setStyle(hex /* sRGB */);
    }
  }
}
```

**قواعد:**
- فقط `#RRGGBB` (بدون alpha/نام/تزریق) — اعتبارسنجی هم در کلاینت هم در zod سمت سرور.
- پارت‌های مجاز از `meta.json` مدل می‌آید، نه از لیست هاردکد.
- `ColorManagement.enabled = true`، `renderer.outputColorSpace = SRGBColorSpace`، `toneMapping = ACESFilmic` ⇒ رنگ روی صفحه وفادار به hex است.

---

## ۴. انتخاب پارت با کلیک/هاور (hit-test)

```ts
onPointerDown={(e) => {
  e.stopPropagation();
  const part = (e.object.userData.part as PartCode) ?? normalizePart((e.object as THREE.Mesh).material?.name);
  if (part) setActivePart(part);
}}
```

- در حالت `customize`، کلیک روی مدل = انتخاب پارت (همان کاری که کاربر از کلیک روی کفش انتظار دارد).
- هاور: پارتی که زیر پوینتر است با یک حلقه‌ی نازک/emissive ملایم برجسته می‌شود (max 0.6 opacity) و برچسبش در یک tooltip کوچک می‌آید.
- **قانون:** هر پارت باید قابل هدف‌گیری باشد؛ پارتی با پیکسل‌های کم (مثل `patch`) نباید غیرقابل‌کلیک باشد ⇒ تست hit-test با raycast از یک لیست نقاط ازپیش‌تعریف‌شده.

---

## ۵. مشخصات UI/UX (بدون تخطی از design system)

```
PDP gallery
├─ [عکس ۱] [عکس ۲] [۳D ▸ تامبنیل مدل]     ← تامبنیل ۳D مثل ویدیو
└─ frame بزرگ: عکس | canvas                        ← دکمه‌ی «۳D» روی قاب

حالت Viewer (پیش‌فرض ۳D)
├─ toolbar:  ↻ ریست زاویه | ⤢ تمام‌صفحه | ▣ نمایش/پنهان راهنما
└─ badge کوچک: «۳D» / «عکس‌ها»

حالت Customize
├─ نوار پارت‌ها (chips):  [رویه ●][زیره ●][بند ●][نوک ●][آستر ●][نوار ●][پاشنه ●][پلاک ●]
│      هر chip رنگ فعلی پارت را نشان می‌دهد؛ chip فعال = ring
├─ پالت: ۲۴ رنگ منتخب (۸ ست خنثی، ۸ گرم، ۸ سرد) + «رنگ سفارشی» (color input) + «رنگ‌های اخیر»
├─ اکشن‌ها:  [تصادفی] [بازگشت به preset واریانت] [ذخیره طراحی 🔒] [اشتراک لینک]
└─ روی موبایل: bottom-sheet با دو snap (40% / 80%)
```

جزئیات ریز که حس کیفیت می‌سازند:
- تغییر رنگ با **transition نرم** (میکرو‌اینترپولیشن ۱۲۰ms روی رنگ در صورت امکان؛ در غیر این صورت بدون transition که «فورا» حس شود).
- روی هر chip یک نقطه‌ی رنگی با border 1px `--border-strong` تا رنگ‌های روشن محو نشوند.
- حلقه‌ی نسبی رنگ‌ها با `conic-gradient` که درصد هر پارت را نشان می‌دهد (مثل ویدیو).
- دکمه‌ی ذخیره برای مهمان: قفل + «برای ذخیره وارد شوید» که به signin با `?next=` می‌رود.
- `prefers-reduced-motion` ⇒ بدون چرخش خودکار (idle spin خاموش).

---

## ۶. مدل state و پایداری

```ts
type DesignState = {
  productId: string;
  colors: PartColors;        // فقط پارت‌های موجود
  presetId?: string;         // کدام colorway مبنا بود
  dirty: boolean;
};
```

| موقعیت | رفتار |
|---|---|
| مهمان | `localStorage['design:'+productId]` → بعد از لاگین پیشنهاد «ذخیره در حساب» |
| عضو | `POST /api/v1/designs` → `{ code }`؛ کد در URL `?design=` قابل اشتراک |
| رفرش | اگر `?design=` بود، از سرور؛ وگرنه از localStorage |
| بازگشت از شوی دیگر | همان `localStorage` (per product) |
| افزودن به کارت | `designCode` در line item؛ اگر طراحی برابر preset واریانت باشد، کد نمی‌فرستیم (کارت تمیز) |

**designCode:**
```
v1|sha8(productId)|upper:RRGGBB,sole:RRGGBB,...   ← پارت‌ها همیشه مرتب
base64url → "kc1.eyJ2IjoxLCJwIjoi..."
```
- سرور با zod باز می‌کند، پارت‌های ناشناخته را **حذف** می‌کند، و کد را canonical می‌سازد (دو کد یکسان برای دو طراحی یکسان).
- نسخه (`v`) ⇒ اگر فردا پارتی اضافه شد، طراحی قدیمی نمی‌شکند.

---

## ۷. تست کیفیت (این بخش غیرقابل‌مذاکره است)

| # | تست | ابزار | آستانه |
|---|---|---|---|
| T1 | **Golden screenshot**: ۳D از زاویه/دوربین ثابت، ۲ اندازه (۱۴۴۰، ۳۹۰) | Playwright + pixelmatch | اختلاف < **0.5%** پیکسل |
| T2 | **دقت رنگ**: انتخاب `#C8102E` برای `sole` در صحنه‌ی unlit-override، نمونه‌گیری مرکز پارت | اسکریپت canvas | **ΔE76 < 3** (در صحنه‌ی lit: < 6) |
| T3 | **استقلال پارت**: رنگ‌کردن `sole` نباید هیچ پیکسلی از `upper` را عوض کند (mask per part) | همان | تغییر = 0 پیکسل بیرون mask |
| T4 | **پوشش پارت**: هر پارت `meta.json` در raycast قابل‌هدف و در UI لیست شده | Vitest + headless | ۱۰۰٪ |
| T5 | **کارایی**: اولین فریم تعاملی؛ فریم‌ریت در drag | `performance` API داخل صفحه | TTI < 3s / ≥ 50fps |
| T6 | **Fallback**: با blocked درخواست `.glb`، گالری عکس نمایش داده می‌شود و خطا به analytics می‌رود | Playwright route abort | بدون استثنای کاربر |
| T7 | **برگشت‌پذیری**: رفرش پس از ذخیره، طراحی همان است | Playwright | برابر بایت‌به‌بایت کد |
| T8 | **دو‌زبانه/RTL**: پنل کاستومایزر در `dir=rtl` آینه می‌شود و canvas دست‌نخورده | Playwright screenshot | diff < 0.5% نسبت به golden RTL |

> **تعریف «مثل ویدیو»**: T1–T8 پاس + چک‌لیست بخش ۱ با چشم تایید. تا آن لحظه، فیچر `status: review` می‌ماند، نه `done`.

---

## ۸. کارایی و دستگاه‌های ضعیف

| تکنیک | اثر |
|---|---|
| `client:only="react"` روی viewer | three.js هرگز در HTML اولیه نمی‌آید |
| `useGLTF.preload` هنگام hover تامبنیل ۳D | مدل قبل از کلیک آماده است |
| Draco decoder **محلی** (نه CDN) | بدون وابستگی شبکه‌ی سوم؛ ~۱MB یک‌بار کش |
| `frameloop="demand"` در حالت بی‌حرکت | باتری موبایل |
| DPR cap 2 (و 1.5 روی دستگاه کم‌قدرت) | فریم‌ریت پایدار |
| `dispose()` روی unmount | بدون نشتی حافظه در SPA-ish ناوبری |
| اگر `navigator.connection.saveData` یا WebGL نبود ⇒ عکس | بدون ناامیدی |

---

## ۹. نقشه‌ی پیاده‌سازی (به ترتیب، هر قدم قابل‌تست)

| گام | خروجی | تست |
|---|---|---|
| G1 | `ShoeViewer` روی مدل مرجع ۸ پارتی با HDRI | T1 + چشمی |
| G2 | `partColors` + `applyColors` + clone متریال | T3 |
| G3 | نوار پارت + پالت + رنگ زنده | T2, T4 |
| G4 | کلیک/هاور روی مدل برای انتخاب پارت | T4 |
| G5 | designCode + ذخیره/بازیابی (localStorage، بعد سرور) | T7 |
| G6 | حلقه‌ی رنگ‌ها + preset واریانت + reset/random | T1 |
| G7 | RTL/دوزبانه + موبایل bottom-sheet | T8 |
| G8 | کارایی و fallback | T5, T6 |
| G9 | اتصال به کارت/سفارش | e2e خرید کامل |

---

## ۱۰. چیزهایی که در ویدیو نبود ولی ما اضافه می‌کنیم (کم‌هزینه، اثر زیاد)

1. **Share link طراحی** (`?design=kc1...`) — رشد ویروسی.
2. **«رنگ‌های اخیر»** — کاربر معمولا بین ۲-۳ رنگ تصمیم می‌گیرد.
3. **Randomize با قید harmony** — پالت تصادفی از ست هماهنگ، نه رنگ‌های تصادفی زشت.
4. **حالت مقایسه**: تقسیم قاب به دو نیمه، سمت چپ طراحی من، سمت راست preset کارخانه.
5. **aria-label برای هر پارت + ناوبری کیبورد در پالت** — دسترس‌پذیری که ویدیو نداشت.
6. **لینک «این طراحی را بساز»** در صفحه سفارش برای صاحب فروشگاه: یک صفحه‌ی داخلی که مدل را با کد طراحی رندر می‌کند (کاربردی برای تولید).
