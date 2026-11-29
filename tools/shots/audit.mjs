// Horizontal-overflow audit. Scroll rails are full-bleed by design, so children
// of a scroll container are excluded — what matters is whether the *document*
// scrolls sideways.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';
const widthArg = process.argv.find((a) => a.startsWith('--w='));
const WIDTH = widthArg ? Number(widthArg.slice(4)) : 1440;

const paths = process.argv.slice(2).filter((a) => a.startsWith('/'));
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
let bad = 0;
for (const path of paths.length ? paths : ['/']) {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: 900 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 2500));
  const res = await page.evaluate(() => {
    const vw = window.innerWidth;
    const scrolls = document.documentElement.scrollWidth > vw + 1;
    const culprits = [...document.querySelectorAll('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        if (r.right <= vw + 2) return false;
        // ignore anything inside a deliberately scrollable rail
        return !el.closest('[data-rail-scroller], .reviews-list, .rail-scroller');
      })
      .slice(0, 5)
      .map((el) => ({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 60), w: Math.round(el.getBoundingClientRect().width) }));
    return { scrolls, culprits };
  });
  if (res.scrolls || res.culprits.length) bad++;
  console.log(`${res.scrolls ? '✗' : '✓'} ${path} @${WIDTH}${res.scrolls ? ' — document scrolls sideways' : ''}`);
  for (const c of res.culprits) console.log(`    ${c.tag}.${c.cls} (${c.w}px)`);
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
