// The hover angle swap is the product card's only interaction, and it is now
// loaded on demand (a plain <img src> downloaded both angles for every card).
// This proves the deferred image still attaches — the optimisation would
// otherwise have silently killed the feature.
//
// Headless Chromium reports `(hover: none)` and `(pointer: coarse)` by default,
// so the browser is started with hover/pointer capability flags. Without them
// the script correctly decides not to wire anything up and the test is a lie.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';

const browser = await puppeteer.launch({
  args: [
    '--no-sandbox',
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
  ],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle2', timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));

const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
if (!canHover) {
  console.error('✗ hover capability not emulated — this test would pass vacuously');
  process.exit(1);
}

const before = await page.evaluate(() => {
  const img = document.querySelector('.card-img-alt');
  return { hasSrc: !!img.getAttribute('src'), pending: !!img.dataset.hoverSrc };
});

const box = await page.$eval('.card-media', (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
await page.mouse.move(box.x - 80, box.y - 80);
await page.mouse.move(box.x, box.y, { steps: 10 });
await new Promise((r) => setTimeout(r, 800));

const after = await page.evaluate(() => {
  const img = document.querySelector('.card-img-alt');
  return {
    hasSrc: !!img.getAttribute('src'),
    loaded: img.complete && img.naturalWidth > 0,
    opacity: Number(getComputedStyle(img).opacity),
  };
});

const checks = [
  ['hover image is deferred until hover', !before.hasSrc && before.pending],
  ['hover image attaches on pointerenter', after.hasSrc],
  ['hover image actually decodes', after.loaded],
  ['hover image is visible', after.opacity > 0.9],
];
let failures = 0;
for (const [name, ok] of checks) {
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
}
await browser.close();
process.exit(failures ? 1 : 0);
