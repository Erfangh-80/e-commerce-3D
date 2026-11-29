import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const cdp = await page.createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 70 * 1024, uploadThroughput: 70 * 1024 });
const nav = page.goto('http://localhost:4399/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForSelector('#boot');
for (const ms of [300, 900, 1600, 2600]) {
  await new Promise((r) => setTimeout(r, ms));
  const s = await page.evaluate(() => {
    const b = document.getElementById('boot');
    if (!b) return { gone: true };
    const w = b.querySelector('.boot-word');
    const f = b.querySelector('.boot-fill');
    const cs = getComputedStyle(w);
    return {
      count: b.querySelector('[data-boot-count]')?.textContent,
      wordClip: cs.clipPath,
      wordFont: cs.fontSize,
      wordW: Math.round(w.getBoundingClientRect().width),
      fillW: getComputedStyle(f).width,
      anims: w.getAnimations?.().map((a) => ({ n: a.animationName, t: a.currentTime, st: a.playState })),
      reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  });
  console.log(ms, JSON.stringify(s));
}
await nav;
await browser.close();
