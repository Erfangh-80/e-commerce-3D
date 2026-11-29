// Crop one section of a page: node tools/shots/section.mjs /en footer 1440
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';
const [path = '/', selector = 'footer', width = '1440'] = process.argv.slice(2);
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const page = await browser.newPage();
await page.setViewport({ width: Number(width), height: 1000 });
await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 90000 });
await new Promise((r) => setTimeout(r, 2000));
const el = await page.$(selector);
if (!el) { console.error(`no ${selector} on ${path}`); process.exit(1); }
const out = join(ROOT, 'assets/shots', `section-${selector.replace(/[^a-z0-9]/gi, '')}-${width}.png`);
await el.screenshot({ path: out });
console.log(out);
await browser.close();
