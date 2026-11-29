// Visual inspection harness.
//
// We spent two rounds guessing why the 3D model was invisible. This closes that
// hole: a real headless Chromium with SwiftShader renders the page and writes
// screenshots, so layout and WebGL bugs are seen, not inferred.
//
//   node tools/shots/shot.mjs [path] [--w=1440] [--h=1000] [--full] [--wait=6000]
//
// Requires: npm i -D puppeteer-core @sparticuz/chromium
// Chromium needs system libs; if the launcher complains, run
//   node tools/shots/setup-libs.mjs
// once to unpack them next to the browser.

import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const OUT = join(ROOT, 'assets/shots');
const LIB = join(ROOT, '.chromelibs/lib');

const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--')) ?? '/';
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split('=')[1]) : fallback;
};
const width = flag('w', 1440);
const height = flag('h', 1000);
const wait = flag('wait', 6000);
const full = args.includes('--full');

if (existsSync(LIB)) process.env.LD_LIBRARY_PATH = LIB;

const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  executablePath: await chromium.executablePath(),
  headless: true,
});

const page = await browser.newPage();
await page.setViewport({ width, height, deviceScaleFactor: 1 });

const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text().slice(0, 200)}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => logs.push(`[failed] ${r.url().slice(0, 100)} :: ${r.failure()?.errorText}`));

const url = `http://localhost:4399${path}`;
await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 });
await new Promise((r) => setTimeout(r, wait));

// layout audit: catches elements rendered outside their container, which is how
// the canvas ended up 578px below the stage
const audit = await page.evaluate(() => {
  const out = { horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1, issues: [] };
  const canvas = document.querySelector('canvas');
  if (canvas) {
    const c = canvas.getBoundingClientRect();
    const frame = canvas.closest('.stage-grid')?.getBoundingClientRect();
    if (frame && (c.top < frame.top - 2 || c.bottom > frame.bottom + 2)) {
      out.issues.push(`canvas outside its frame: canvas ${Math.round(c.top)}–${Math.round(c.bottom)} vs frame ${Math.round(frame.top)}–${Math.round(frame.bottom)}`);
    }
  }
  for (const el of document.querySelectorAll('main *')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > window.innerWidth + 4) {
      out.issues.push(`overflows viewport: <${el.tagName.toLowerCase()}> ${Math.round(r.right)}px`);
      break;
    }
  }
  return out;
});

mkdirSync(OUT, { recursive: true });
const name = `${path.replace(/\//g, '_').replace(/^_/, '') || 'home'}${full ? '-full' : ''}-${width}.png`;
const file = join(OUT, name);
await page.screenshot({ path: file, fullPage: full });

console.log(`✓ ${file}`);
console.log(`  ${width}×${height}${full ? ' (full page)' : ''}`);
if (audit.horizontalScroll) console.log('  ⚠ horizontal scroll present');
for (const i of audit.issues) console.log(`  ⚠ ${i}`);
if (logs.length) {
  console.log('  console:');
  for (const l of logs.slice(0, 8)) console.log(`    ${l}`);
}

await browser.close();
