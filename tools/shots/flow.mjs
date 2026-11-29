// End-to-end smoke test through the real UI: add to cart from the product page,
// then confirm the badge, the cart page and the checkout all agree.
//
//   node tools/shots/flow.mjs        (needs `npm run build` + the prod server)
//
// This exists because I twice reported a feature "working" after only checking
// that the markup rendered. Driving the actual buttons catches wiring bugs like a
// frontmatter import that never reaches the browser.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = await puppeteer.launch({
  args: [...chromium.args, '--no-sandbox'],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1100 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

// 1. add a size 42 from the product page
await page.goto(`${BASE}/product/runner-a1`, { waitUntil: 'networkidle2', timeout: 90000 });
await new Promise((r) => setTimeout(r, 5000));

// The bug that started all this: the model was fine but the canvas rendered
// 578 px below its own frame, so the page looked like the 3D had failed. Assert
// the geometry, not just the presence of a <canvas>.
const stage = await page.evaluate(() => {
  const canvas = document.querySelector('canvas');
  if (!canvas) return { canvas: false };
  const frame = canvas.parentElement?.parentElement?.getBoundingClientRect();
  const box = canvas.getBoundingClientRect();
  return {
    canvas: true,
    w: Math.round(box.width),
    h: Math.round(box.height),
    overflow: frame ? Math.round(box.bottom - frame.bottom) : -1,
  };
});
check('3D canvas is rendered', stage.canvas);
check('3D canvas fills its frame', stage.w > 300 && stage.h > 250, `${stage.w}×${stage.h}`);
check('3D canvas does not overflow its frame', stage.overflow !== -1 && stage.overflow <= 2, `${stage.overflow}px`);
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '42')?.click();
});
await new Promise((r) => setTimeout(r, 300));
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent.includes('افزودن به سبد'))?.click();
});
await new Promise((r) => setTimeout(r, 800));

const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('kicks:cart:v1') ?? 'null'));
check('cart persisted to storage', stored?.lines?.length === 1, `${stored?.lines?.length ?? 0} line(s)`);
check('size captured on the line', stored?.lines?.[0]?.size === 42);
check('design code captured', typeof stored?.lines?.[0]?.designCode === 'string');

const badge = await page.evaluate(() => document.querySelector('[data-cart-count]')?.textContent?.trim());
check('header badge updated', badge === '۱', `badge="${badge}"`);

// 2. cart page renders the line and a total
await page.goto(`${BASE}/cart`, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2000));
const cart = await page.evaluate(() => ({
  hasItem: document.body.innerText.includes('رانر ای‌وان'),
  total: document.body.innerText.includes('$۱۴۰.۶۱') || document.body.innerText.includes('$۱۴۰'),
  horizontal: document.documentElement.scrollWidth > window.innerWidth + 1,
}));
check('cart page lists the item', cart.hasItem);
check('cart shows a total', cart.total);
check('cart has no horizontal overflow', !cart.horizontal);

// 3. checkout reaches the payment step after valid input
await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2000));
await page.evaluate(() => {
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (!el) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  set('f-email', 'test@example.com');
  set('f-name', 'سارا محمدی');
  set('f-phone', '09121234567');
  set('f-city', 'تهران');
  set('f-address', 'خیابان ولیعصر، پلاک ۱');
  set('f-postal', '1234567890');
});
await new Promise((r) => setTimeout(r, 300));
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent.includes('ادامه به پرداخت'))?.click();
});
await new Promise((r) => setTimeout(r, 800));
const atPayment = await page.evaluate(() => document.body.innerText.includes('شمارهٔ کارت'));
check('checkout advances to payment', atPayment);

check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
