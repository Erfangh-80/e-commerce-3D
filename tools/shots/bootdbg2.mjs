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
for (const ms of [300, 400, 400, 500]) {
  await new Promise((r) => setTimeout(r, ms));
  const s = await page.evaluate(() => {
    const b = document.getElementById('boot');
    if (!b) return { gone: true };
    const w = b.querySelector('.boot-word');
    const ruleFound = [...document.styleSheets].some((sh) => {
      try { return [...sh.cssRules].some((r) => r.cssText.includes('.boot-word')); } catch { return false; }
    });
    return {
      sheets: document.styleSheets.length,
      ruleFound,
      bootBg: getComputedStyle(b).backgroundColor,
      marker: 'U+06A9',
      wordFont: getComputedStyle(w).fontSize,
      wordText: w.textContent,
      count: b.querySelector('[data-boot-count]')?.textContent,
      fillW: getComputedStyle(b.querySelector('.boot-fill')).width,
      wordClip: getComputedStyle(w).clipPath,
      anims: w.getAnimations().map((a) => ({ n: a.animationName, t: a.currentTime, st: a.playState, tl: a.timeline && a.timeline.currentTime })),
      hidden: document.visibilityState,
    };
  });
  console.log(ms, JSON.stringify(s));
}
await nav;
await browser.close();
