// Per-route transfer weight, so "performance must be excellent" is measured,
// not assumed. node tools/shots/net.mjs / /en/shop
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LD_LIBRARY_PATH = join(ROOT, '.chromelibs/lib');
const BASE = process.env.BASE ?? 'http://localhost:4399';
const paths = process.argv.slice(2).filter((a) => a.startsWith('/'));
const browser = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
for (const path of paths.length ? paths : ['/']) {
  const page = await browser.newPage();
  let bytes = 0;
  const byType = {};
  page.on('response', async (res) => {
    try {
      const buf = await res.buffer();
      bytes += buf.length;
      const type = res.request().resourceType();
      byType[type] = (byType[type] ?? 0) + buf.length;
    } catch {}
  });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 120000 });
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      dcl: Math.round(nav.domContentLoadedEventEnd),
      load: Math.round(nav.loadEventEnd),
      bootGone: !document.getElementById('boot'),
      js: [...document.querySelectorAll('script[src]')].length,
    };
  });
  const kb = (n) => Math.round(n / 1024) + ' KB';
  const parts = Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${kb(v)}`).join(', ');
  console.log(`${path}  ${kb(bytes)} / ${Object.keys(byType).length} req · DCL ${metrics.dcl}ms load ${metrics.load}ms · bootGone=${metrics.bootGone} · scripts ${metrics.js}`);
  console.log(`   ${parts}`);
  await page.close();
}
await browser.close();
