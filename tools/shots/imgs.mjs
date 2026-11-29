// Distinguish "the page is heavy" from "the harness scrolled the page".
// Reports how many catalog images are actually requested on first load.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
for (const path of process.argv.slice(2)) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 120000 });
  await new Promise((r) => setTimeout(r, 1500));
  const r = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')];
    return {
      total: imgs.length,
      requested: imgs.filter((i) => i.currentSrc && i.currentSrc !== '' ).length,
      loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
      belowFold: imgs.filter((i) => i.getBoundingClientRect().top > innerHeight).length,
    };
  });
  console.log(path, JSON.stringify(r));
  await page.close();
}
await browser.close();
