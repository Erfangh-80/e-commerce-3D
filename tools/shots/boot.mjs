// Capture the loading cover itself: throttle the network so the gate is visible.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';
const path = process.argv[2] ?? '/';
const width = Number(process.argv[3] ?? 1440);

const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const page = await browser.newPage();
await page.setViewport({ width, height: Math.round(width * 0.62) });
const cdp = await page.createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 70 * 1024, uploadThroughput: 70 * 1024 });
const nav = page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForSelector('#boot', { timeout: 120000 });
await new Promise((r) => setTimeout(r, 1400));
const out = join(ROOT, 'assets/shots', `boot-${width}.png`);
await page.screenshot({ path: out });
const state = await page.evaluate(() => {
  const b = document.getElementById('boot');
  const fill = b?.querySelector('.boot-fill');
  return { present: !!b, width: fill ? getComputedStyle(fill).width : null, count: b?.querySelector('[data-boot-count]')?.textContent };
});
await nav;
console.log(out, JSON.stringify(state));
await browser.close();
