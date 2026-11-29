// Screenshot against the production build (PORT=4399 node dist/server/entry.mjs).
// Usage: node tools/shots/prod.mjs <path> [--full] [--w=1440] [--h=1000]
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');

const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--')) ?? '/';
const num = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);

const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: num('w', 1440), height: num('h', 1000) });
await page.goto(`http://localhost:4399${path}`, { waitUntil: 'networkidle2', timeout: 90000 });
await new Promise((r) => setTimeout(r, num('wait', 4000)));

const checks = await page.evaluate(() => {
  const canvas = document.querySelector('canvas');
  const out = {
    canvas: !!canvas,
    bootGone: !document.getElementById('boot'),
    hScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
  if (canvas) {
    const c = canvas.getBoundingClientRect();
    const frame = canvas.closest('.stage-grid')?.getBoundingClientRect();
    out.canvasInFrame = frame ? c.top >= frame.top - 2 && c.bottom <= frame.bottom + 2 : null;
  }
  return out;
});

const file = `/tmp/prod-${path.replace(/\//g, '_') || '_'}.png`;
await page.screenshot({ path: file, fullPage: args.includes('--full') });
console.log(JSON.stringify(checks), '\n→', file);
await browser.close();
