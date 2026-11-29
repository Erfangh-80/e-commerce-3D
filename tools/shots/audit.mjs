// Reports elements that overflow the viewport horizontally, with enough context
// to find them in the source.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');

const path = process.argv[2] ?? '/';
const browser = await puppeteer.launch({ args:[...chromium.args,'--no-sandbox'], executablePath: await chromium.executablePath(), headless:true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(`http://localhost:4399${path}`, { waitUntil:'networkidle2', timeout: 90000 });
await new Promise(r => setTimeout(r, 3000));

const issues = await page.evaluate(() => {
  const vw = window.innerWidth;
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 2 || r.left < -2) {
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className).slice(0, 90),
        left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width),
        text: (el.textContent ?? '').trim().slice(0, 40),
      });
    }
  }
  return out.slice(0, 10);
});
console.log(path, '→', issues.length ? `${issues.length} overflowing` : 'clean');
for (const i of issues) console.log(' ', JSON.stringify(i));
await browser.close();
