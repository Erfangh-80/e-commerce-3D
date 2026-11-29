import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto('http://localhost:4399/', { waitUntil: 'networkidle2', timeout: 90000 });
const r = await page.evaluate(async () => {
  document.body.insertAdjacentHTML('beforeend', '<div id="probe" style="position:fixed;inset:0;display:grid;place-items:center;z-index:999"><span id="pw" style="font-size:44px;font-weight:900;color:#fff;animation:boot-unmask 760ms cubic-bezier(0.22,1,0.36,1) 80ms both">KICKS</span></div>');
  const el = document.getElementById('pw');
  const out = [];
  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, 150));
    out.push({ t: i * 150, clip: getComputedStyle(el).clipPath, w: Math.round(el.getBoundingClientRect().width) });
  }
  return out;
});
console.log(JSON.stringify(r));
await browser.close();
