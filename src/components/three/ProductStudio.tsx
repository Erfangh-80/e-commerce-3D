import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '../../lib/cart-store';
import { toast } from '../ui/toast';
import { toCents } from '../../lib/cart';
import ShoeViewer from './ShoeViewer';
import {
  PALETTE, PART_ORDER, conicRing, decodeDesign, encodeDesign, isValidHex, model,
  type PartCode, type PartColors,
} from '../../lib/model-meta';

/* Copy deck (kept inline for now; moves to src/i18n later) */
const T = {
  fa: {
    view3d: 'نمایش سه‌بعدی',
    photos: 'تصاویر',
    customize: 'سفارشی‌سازی',
    done: 'پایان',
    reset: 'بازگشت به رنگ کارخانه',
    random: 'ترکیب تصادفی',
    save: 'ذخیره طراحی',
    saved: 'ذخیره شد',
    share: 'اشتراک لینک',
    parts: 'بخش‌ها',
    colors: 'رنگ‌ها',
    custom: 'رنگ دلخواه',
    hint: 'برای انتخاب بخش، روی خود کفش کلیک کنید',
    drag: 'بکشید تا بچرخد · اسکرول برای زوم',
    selected: 'بخش انتخاب‌شده',
    loading: 'در حال آماده‌سازی مدل…',
    live: 'مدل سه‌بعدی زنده',
    depth: '۳D',
  },
  en: {
    view3d: '3D view',
    photos: 'Photos',
    customize: 'Customize',
    done: 'Done',
    reset: 'Factory colours',
    random: 'Surprise me',
    save: 'Save design',
    saved: 'Saved',
    share: 'Share link',
    parts: 'Parts',
    colors: 'Colours',
    custom: 'Custom colour',
    hint: 'Click the shoe to pick a part',
    drag: 'Drag to orbit · scroll to zoom',
    selected: 'Selected',
    loading: 'Preparing model…',
    live: 'Live 3D model',
    depth: '3D',
  },
};

type Lang = 'fa' | 'en';

export type StudioProduct = {
  id: string;
  slug: string;
  name: { fa: string; en: string };
  tagline: { fa: string; en: string };
  price: number;
  compareAt?: number;
  sizes: number[];
  images: string[];
  rating: number;
  reviews: number;
  colorways: { id: string; name: { fa: string; en: string }; colors: PartColors }[];
};

/** Which colourway the buyer is closest to, for the cart line + swatch. */
function nearestColorway(product: StudioProduct, colors: PartColors) {
  let best = product.colorways[0];
  let bestScore = Infinity;
  for (const c of product.colorways) {
    let score = 0;
    for (const [part, hex] of Object.entries(c.colors)) {
      if (colors[part as keyof PartColors] !== hex) score++;
    }
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}

export default function ProductStudio({ lang = 'fa', product }: { lang?: Lang; product: StudioProduct }) {
  const t = T[lang];
  const parts = model.parts;
  const presets = product.colorways;
  const [presetIndex, setPresetIndex] = useState(0);
  const [colors, setColors] = useState<PartColors>(presets[0].colors);
  const [gallery, setGallery] = useState<number | '3d'>('3d');
  const [size, setSize] = useState<number | null>(null);
  const cart = useCart();
  const [mode, setMode] = useState<'off' | 'view' | 'customize'>('view');
  const [activePart, setActivePart] = useState<PartCode>('mesh');
  const [loaded, setLoaded] = useState<{ loadMs: number; meshCount: number } | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const customInput = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageVisible, setStageVisible] = useState(false);

  // Do not create a WebGL context until the stage is about to be seen. On a
  // cold load this is the difference between parsing 500 KB of geometry while
  // the page is still painting, and doing it when the user is actually looking.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setStageVisible(true); return; }
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) { setStageVisible(true); io.disconnect(); } },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // restore a shared design (?design=…) or the last local draft
  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get('design');
    if (code) {
      const decoded = decodeDesign(code, parts);
      if (decoded) { setColors({ ...presets[0].colors, ...decoded }); return; }
    }
    const draft = localStorage.getItem(`kicks:design:${product.id}`);
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as PartColors;
        setColors({ ...presets[0].colors, ...parsed });
      } catch { /* ignore */ }
    }
  }, [parts, presets]);

  // persist drafts so a refresh keeps the shopper's work
  useEffect(() => {
    localStorage.setItem(`kicks:design:${product.id}`, JSON.stringify(colors));
  }, [colors, product.id]);

  const applyPreset = useCallback((i: number) => {
    setPresetIndex(i);
    setColors(presets[i].colors);
    setSaved(false);
  }, [presets]);

  const setPartColor = useCallback((part: PartCode, hex: string) => {
    if (!isValidHex(hex)) return;
    setColors((c) => ({ ...c, [part]: hex.toUpperCase() }));
    setSaved(false);
  }, []);

  const randomise = useCallback(() => {
    // harmony-aware: pick one base hue family then tint the parts from it
    const seed = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const light = PALETTE.filter((c) => luminance(c) > 0.62);
    const dark = PALETTE.filter((c) => luminance(c) < 0.32);
    const next: PartColors = {
      ...colors,
      mesh: Math.random() > 0.5 ? seed : colors.mesh,
      sole: light[Math.floor(Math.random() * light.length)] ?? '#ffffff',
      capToe: Math.random() > 0.5 ? seed : (light[0] ?? '#ffffff'),
      stripes: Math.random() > 0.4 ? (dark[Math.floor(Math.random() * dark.length)] ?? '#141312') : seed,
      band: dark[Math.floor(Math.random() * dark.length)] ?? '#141312',
      laces: light[Math.floor(Math.random() * light.length)] ?? '#ffffff',
      patch: seed,
    };
    setColors(next);
    setSaved(false);
  }, [colors]);

  const removePart = useCallback(() => {
    setColors((c) => {
      const next = { ...c };
      delete next[activePart];
      return next;
    });
    setSaved(false);
  }, [activePart]);

  const designCode = useMemo(() => encodeDesign(colors, PART_ORDER), [colors]);

  const share = useCallback(async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('design', designCode);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch { /* clipboard blocked */ }
  }, [designCode]);

  const ring = conicRing(colors, PART_ORDER);
  const activeColor = colors[activePart] ?? '#ffffff';

  return (
    <section className="container-page grid gap-8 pb-24 pt-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* ---------------------------------------------------------- stage */}
      {/* `order-first` puts the 3D stage at the leading edge of the grid in both
          directions: right in RTL, left in LTR. A shopper should meet the shoe
          before the controls. */}
      <div className="order-first min-w-0">
        <div ref={stageRef} className="relative overflow-hidden rounded-xl border border-line bg-stage stage-grid lg:sticky lg:top-20">
          <div className="relative aspect-[4/3] w-full lg:aspect-[4/3.4]">
            <div className="absolute inset-0">
              {gallery !== '3d' && (
                <img
                  src={product.images[gallery]}
                  alt={product.name[lang]}
                  width="1200"
                  height="900"
                  className="size-full object-contain"
                />
              )}
              {/* the photo is always underneath: the stage is never blank while
                  the model downloads, and it doubles as the loading poster */}
              {gallery === '3d' && (
                // absolute, like the canvas: a static poster would take the flow
                // slot first and push the canvas 578px below the stage, which is
                // exactly why the model "did not load" — it rendered off-frame
                <img
                  src={product.images[0]}
                  alt=""
                  aria-hidden="true"
                  width="1200"
                  height="900"
                  className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-0' : 'opacity-100'}`}
                />
              )}
              {gallery === '3d' && stageVisible && <ShoeViewer
                url={model.modelUrl}
                parts={parts}
                colors={colors}
                targetHeight={size ? shoeScreenHeight(size) : 0.13}
                fallbackImage={product.images[0]}
                mode={mode === 'customize' ? 'customize' : 'view'}
                activePart={mode === 'customize' ? activePart : null}
                onPickPart={(p) => { setActivePart(p); setMode('customize'); }}
                onLoaded={setLoaded}
                spin={mode === 'view'}
                />}
            </div>

            {/* top-left control cluster */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
              <div className="pointer-events-auto flex items-center gap-1 rounded-pill border border-line bg-white/90 p-1 backdrop-blur">
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className={`rounded-pill px-3 py-1.5 text-xs font-medium transition ${mode !== 'customize' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-paper-2'}`}
                >
                  {t.view3d}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('customize')}
                  className={`rounded-pill px-3 py-1.5 text-xs font-medium transition ${mode === 'customize' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-paper-2'}`}
                >
                  {t.customize}
                </button>
              </div>
              <div
                className="pointer-events-auto flex items-center gap-2 rounded-pill border border-line bg-white/90 px-3 py-1.5 text-[11px] text-muted backdrop-blur"
                title={loaded ? `${loaded.loadMs}ms · ${loaded.meshCount} parts` : undefined}
              >
                <span
                  className={`inline-block size-1.5 rounded-full transition-colors ${loaded ? 'bg-emerald-500' : 'bg-sand animate-pulse'}`}
                />
                {loaded ? t.live : t.loading}
              </div>
            </div>

            {/* bottom hint */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
              <p className="rounded-pill bg-white/80 px-3 py-1.5 text-[11px] text-muted backdrop-blur">
                {mode === 'customize' ? t.hint : t.drag}
              </p>
              <span className="rounded-xs bg-ink/85 px-2 py-1 text-[10px] font-semibold tracking-wider text-white">3D</span>
            </div>
          </div>
        </div>

        {/* gallery + variant strip: photos and the live 3D view side by side */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {product.images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setGallery(i)}
              aria-pressed={gallery === i}
              aria-label={`${lang === 'fa' ? 'تصویر' : 'Photo'} ${i + 1}`}
              className={`size-16 shrink-0 overflow-hidden rounded-sm border p-[2px] transition ${
                gallery === i ? 'border-ink' : 'border-line hover:border-muted'
              }`}
            >
              <img src={src} alt="" width="1200" height="900" loading="lazy" className="size-full rounded-xs object-cover" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setGallery('3d')}
            aria-pressed={gallery === '3d'}
            className={`relative size-16 shrink-0 overflow-hidden rounded-sm border p-[2px] transition ${
              gallery === '3d' ? 'border-ink' : 'border-line hover:border-muted'
            }`}
          >
            <img src={product.images[0]} alt="" width="1200" height="900" loading="lazy" className="size-full rounded-xs object-cover opacity-80" />
            <span className="absolute inset-x-1 bottom-1 rounded-xs bg-ink/85 py-0.5 text-center text-[9px] font-bold tracking-widest text-white">3D</span>
          </button>
        </div>

        {/* preset swatches; the first one shows the shopper's live colour mix */}
        <div className="mt-3 flex items-center gap-3 overflow-x-auto pb-1">
          <div
            className="relative size-14 shrink-0 rounded-full border border-line p-[3px]"
            title={t.selected}
            aria-label={t.selected}
          >
            <div className="size-full rounded-full" style={{ background: ring }} />
            <span className="absolute inset-0 m-auto flex size-5 items-center justify-center rounded-full bg-white text-[9px] font-bold text-ink shadow-sm">
              ✓
            </span>
          </div>
          {presets.map((preset, i) => (
            <button
              key={preset.name.en}
              type="button"
              onClick={() => applyPreset(i)}
              title={preset.name[lang]}
              aria-label={preset.name[lang]}
              aria-pressed={presetIndex === i}
              className={`size-14 shrink-0 rounded-full border p-[3px] transition ${
                presetIndex === i ? 'border-ink' : 'border-line hover:border-muted'
              }`}
            >
              <span className="block size-full rounded-full" style={{ background: conicRing(preset.colors, PART_ORDER) }} />
            </button>
          ))}
          <button
            type="button"
            onClick={randomise}
            className="ms-auto shrink-0 rounded-pill border border-line px-4 py-2 text-xs text-ink-soft transition hover:border-muted hover:bg-paper-2"
          >
            ⟳ {t.random}
          </button>
        </div>
      </div>

      {/* -------------------------------------------------------- controls */}
      <div className="min-w-0">
        <div className="rounded-xl border border-line bg-white p-5 lg:p-6">
          <div className="flex items-baseline justify-between">
            <h1 className="text-title text-ink">{product.name[lang]}</h1>
            <span className="font-mono text-sm text-muted">{designCode.slice(0, 14)}…</span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {product.tagline[lang]}
          </p>

          <div className="mt-5 flex items-end gap-3">
            <span className="text-2xl font-semibold tracking-tight">${product.price}</span>
            {product.compareAt && <span className="pb-1 text-sm text-muted line-through">${product.compareAt}</span>}
            {product.compareAt && (
              <span className="mb-1 rounded-xs bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                -{Math.round((1 - product.price / product.compareAt) * 100)}%
              </span>
            )}
            <span className="ms-auto text-[11px] text-muted">★ {product.rating.toFixed(1)} ({product.reviews})</span>
          </div>

          {/* ---- part chips */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{t.parts}</h2>
              <button type="button" onClick={removePart} className="text-[11px] text-muted underline decoration-dotted hover:text-ink">
                {lang === 'fa' ? 'پاک کردن رنگ بخش' : 'Clear this part'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {PART_ORDER.map((p) => {
                const label = model.partLabels[p] ?? [p, p];
                const isActive = p === activePart;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setActivePart(p); setMode('customize'); }}
                    aria-pressed={isActive}
                    className={`chip-part ${isActive ? 'border-ink shadow-[0_0_0_1px_var(--color-ink)]' : 'hover:border-muted'}`}
                  >
                    <span
                      className="size-3.5 rounded-full border border-black/10"
                      style={{ background: colors[p] ?? 'transparent' }}
                    />
                    <span className={isActive ? 'font-semibold text-ink' : 'text-ink-soft'}>{label[lang === 'fa' ? 0 : 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---- palette */}
          <div className="mt-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t.colors}</h2>
            <div className="grid grid-cols-8 gap-2">
              {PALETTE.map((hex) => {
                const selected = (colors[activePart] ?? '').toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setPartColor(activePart, hex)}
                    aria-label={hex}
                    aria-pressed={selected}
                    className={`relative aspect-square rounded-sm border transition ${
                      selected ? 'border-ink shadow-[0_0_0_1px_var(--color-ink)]' : 'border-black/10 hover:scale-[1.06]'
                    }`}
                    style={{ background: hex }}
                  >
                    {selected && (
                      <span className="absolute inset-0 m-auto block size-1.5 rounded-full" style={{ background: contrastOn(hex) }} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-pill border border-line px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-2">
                <input
                  ref={customInput}
                  type="color"
                  value={activeColor}
                  onChange={(e) => setPartColor(activePart, e.target.value)}
                  className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                />
                {t.custom}
              </label>
              <span className="font-mono text-[11px] uppercase text-muted">{activeColor}</span>
            </div>
          </div>

          {/* ---- size */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{lang === 'fa' ? 'سایز' : 'Size'}</h2>
              <button type="button" className="text-[11px] text-muted underline decoration-dotted hover:text-ink">
                {lang === 'fa' ? 'راهنمای سایز' : 'Size guide'}
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {product.sizes.map((s) => {
                const soldOut = s === product.sizes[product.sizes.length - 1];
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={`relative rounded-xs border py-2 text-xs transition ${
                      soldOut
                        ? 'cursor-not-allowed border-line text-line line-through'
                        : size === s
                          ? 'border-ink bg-ink text-white'
                          : 'border-line text-ink-soft hover:border-muted'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---- add to cart */}
          <button
            type="button"
            onClick={() => {
              if (!size) return;
              const colorway = nearestColorway(product, colors);
              cart.add({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                size,
                colorwayId: colorway.id,
                colorwayName: colorway.name,
                colors,
                designCode,
                unitPrice: toCents(product.price),
                image: product.images[0],
              });
              toast({
                title: lang === 'fa' ? 'به سبد اضافه شد' : 'Added to cart',
                body: `${product.name[lang]} · ${lang === 'fa' ? 'سایز' : 'size'} ${size}`,
                tone: 'success',
                action: { label: lang === 'fa' ? 'دیدن سبد خرید' : 'View cart', href: lang === 'fa' ? '/cart' : '/en/cart' },
              });
            }}
            disabled={!size}
            className="btn btn-accent mt-4 w-full"
          >
            {size
              ? (lang === 'fa' ? 'افزودن به سبد خرید' : 'Add to cart')
              : (lang === 'fa' ? 'اول سایز را انتخاب کن' : 'Choose a size first')}
          </button>

          {/* size is a hard requirement, and the reason must be visible inline —
              not discovered only when the button refuses to work */}
          {!size && (
            <p className="mt-1.5 text-center text-[11px] text-muted" role="status">
              {lang === 'fa' ? 'یک سایز انتخاب کن تا دکمه فعال شود.' : 'Pick a size to enable this button.'}
            </p>
          )}

          {/* ---- actions */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => applyPreset(presetIndex)}
              className="rounded-sm border border-line px-3 py-2.5 text-sm text-ink-soft transition hover:bg-paper-2"
            >
              {t.reset}
            </button>
            <button
              type="button"
              onClick={share}
              className="rounded-sm border border-line px-3 py-2.5 text-sm text-ink-soft transition hover:bg-paper-2"
            >
              {copied ? '✓' : '↗'} {t.share}
            </button>
            <button
              type="button"
              onClick={() => setSaved(true)}
              className="col-span-2 rounded-sm border border-ink px-4 py-3 text-sm font-semibold text-ink transition hover:bg-paper-2 active:scale-[0.995]"
            >
              {saved ? `✓ ${t.saved}` : t.save}
            </button>
          </div>

          {/* ---- design code */}
          <details className="mt-4 rounded-sm bg-paper-2 p-3">
            <summary className="cursor-pointer text-[11px] font-medium uppercase tracking-wider text-muted">
              {lang === 'fa' ? 'کد طراحی' : 'Design code'}
            </summary>
            <code className="mt-2 block break-all font-mono text-[11px] leading-relaxed text-ink-soft">{designCode}</code>
          </details>
        </div>

        {/* live proof panel: every part count reported by the model */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label={lang === 'fa' ? 'مثلث' : 'Triangles'} value={model.stats.triangles.toLocaleString('en-US')} />
          <Stat label={lang === 'fa' ? 'بخش' : 'Parts'} value={String(model.parts.length)} />
          <Stat label={lang === 'fa' ? 'حجم' : 'Size'} value={`${(model.stats.bytes / 1024).toFixed(0)} KB`} />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-line bg-white px-2 py-2">
      <div className="font-mono text-sm text-ink">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>
    </div>
  );
}

/**
 * On-screen height for a given EU size. Real sneakers grow ~5mm of length per
 * size, and length is roughly 3.9x height for this silhouette, so the preview
 * grows proportionally instead of just zooming the camera.
 */
function shoeScreenHeight(eu: number) {
  const base = 0.13;          // a size 40 rendered at 0.13 m tall
  const lengthPerSize = 0.005;
  const heightPerSize = lengthPerSize / 3.9;
  return base + (eu - 40) * heightPerSize;
}

function luminance(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function contrastOn(hex: string) {
  return luminance(hex) > 0.55 ? '#14140f' : '#ffffff';
}
