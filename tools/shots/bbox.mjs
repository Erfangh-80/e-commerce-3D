// How much of a rendered catalog image is actually shoe? The hero was using
// object-cover on a 4:3 frame, which crops and upscales the product.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const file = process.argv[2] ?? 'public/models/hero/coral-1.png';

// minimal PNG reader: indexed or truecolour, no interlace
const buf = readFileSync(join(ROOT, file));
let pos = 8, w = 0, h = 0, bitDepth = 0, colorType = 0, palette = [];
const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos);
  const type = buf.toString('ascii', pos + 4, pos + 8);
  const data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
  if (type === 'PLTE') palette = data;
  if (type === 'IDAT') idat.push(data);
  pos += len + 12;
}
const raw = inflateSync(Buffer.concat(idat));
const channels = colorType === 3 ? 1 : colorType === 2 ? 3 : 4;
const bpp = channels * (bitDepth / 8);
const stride = Math.ceil((w * channels * bitDepth) / 8);
const px = Buffer.alloc(h * stride);
for (let y = 0; y < h; y++) {
  const filter = raw[y * (stride + 1)];
  const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  const out = px.subarray(y * stride, (y + 1) * stride);
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? out[x - bpp] : 0;
    const b = y > 0 ? px[(y - 1) * stride + x] : 0;
    const c = x >= bpp && y > 0 ? px[(y - 1) * stride + x - bpp] : 0;
    let v = line[x];
    if (filter === 1) v += a;
    else if (filter === 2) v += b;
    else if (filter === 3) v += (a + b) >> 1;
    else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
    out[x] = v & 0xff;
  }
}
const at = (x, y) => {
  const i = y * stride + x * bpp;
  if (colorType === 3) { const k = px[i] * 3; return [palette[k], palette[k + 1], palette[k + 2]]; }
  return [px[i], px[i + 1], px[i + 2]];
};
const bg = at(2, 2);
let minX = w, minY = h, maxX = 0, maxY = 0;
for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
  const [r, g, b] = at(x, y);
  if (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) > 20) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
}
const samples = [
  ['tl', 2, 2], ['tr', w - 3, 2], ['bl', 2, h - 3], ['br', w - 3, h - 3],
  ['top-mid', Math.round(w / 2), 4], ['left-mid', 3, Math.round(h / 2)], ['bottom-mid', Math.round(w / 2), h - 4],
].map(([n, x, y]) => [n, at(x, y).join(',')]);
console.log('bg samples', JSON.stringify(samples));
console.log(JSON.stringify({ file, w, h, colorType, bg, bbox: [minX, minY, maxX, maxY], margins: { left: +(minX / w).toFixed(3), right: +((w - maxX) / w).toFixed(3), top: +(minY / h).toFixed(3), bottom: +((h - maxY) / h).toFixed(3) } }));
