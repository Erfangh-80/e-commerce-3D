// Software rasteriser for generated GLBs — lets us actually LOOK at the model
// in environments without a browser. Writes PNGs (own zlib-based encoder).
//
// Usage:
//   node tools/model-gen/render.mjs                      # all models, 3 views each
//   node tools/model-gen/render.mjs runner-a1 --views=hero,side --size=1200
//   node tools/model-gen/render.mjs runner-a1 --mode=parts   # debug: one colour per part

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { readGLB } from './lib/glb-writer.mjs';
import { norm, sub, cross, dot } from './lib/math.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');

// ---------------------------------------------------------------- PNG output
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

/**
 * Indexed PNG (8-bit palette).
 *
 * These images are studio renders: mostly flat colour with soft gradients. True
 * colour (RGB) makes deflate work hard and produced ~61 KB per card image. A
 * 256-entry palette quantised from the actual image cuts that by roughly 40%,
 * and at the size a product card is displayed (≈300 px) the difference is not
 * visible. No banding appears because the palette is derived per image.
 */
function encodePNG(rgb, w, h) {
  const pixels = w * h;

  // ---- build a 256-colour palette (median cut over a sampled histogram)
  const counts = new Map();
  for (let i = 0; i < pixels; i++) {
    // sample every 3rd pixel; plenty for a smooth render
    if (i % 3) continue;
    const o = i * 3;
    const key = (rgb[o] << 16) | (rgb[o + 1] << 8) | rgb[o + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const colours = [...counts.entries()];

  const medianCut = (bucket, depth) => {
    if (bucket.length <= 1 || depth === 0) return [bucket];
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
    for (const [k] of bucket) {
      const r = (k >> 16) & 255, g = (k >> 8) & 255, b = k & 255;
      if (r < minR) minR = r; if (r > maxR) maxR = r;
      if (g < minG) minG = g; if (g > maxG) maxG = g;
      if (b < minB) minB = b; if (b > maxB) maxB = b;
    }
    const dr = maxR - minR, dg = maxG - minG, db = maxB - minB;
    const shift = dr >= dg && dr >= db ? 16 : dg >= db ? 8 : 0;
    bucket.sort((a, b) => ((a[0] >> shift) & 255) - ((b[0] >> shift) & 255));
    const mid = bucket.length >> 1;
    return [...medianCut(bucket.slice(0, mid), depth - 1), ...medianCut(bucket.slice(mid), depth - 1)];
  };

  let buckets = medianCut(colours, 8);
  // merge further if we overshoot 256
  while (buckets.length > 256) {
    buckets.sort((a, b) => a.reduce((n, [, c]) => n + c, 0) - b.reduce((n, [, c]) => n + c, 0));
    const small = buckets.shift();
    buckets[0] = [...buckets[0], ...small];
  }

  const palette = buckets.map((b) => {
    let r = 0, g = 0, bl = 0, n = 0;
    for (const [k, c] of b) {
      r += ((k >> 16) & 255) * c; g += ((k >> 8) & 255) * c; bl += (k & 255) * c; n += c;
    }
    return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
  });
  const index = new Map(palette.map((c, i) => [(c[0] << 16) | (c[1] << 8) | c[2], i]));

  // ---- map every pixel to the nearest palette entry
  const pl = palette.length;
  const nearest = (r, g, b) => {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < pl; i++) {
      const [pr, pg, pb] = palette[i];
      const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  };

  const cache = new Map();
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 3;
      const key = (rgb[o] << 16) | (rgb[o + 1] << 8) | rgb[o + 2];
      let idx = index.get(key);
      if (idx === undefined) {
        idx = cache.get(key);
        if (idx === undefined) { idx = nearest(rgb[o], rgb[o + 1], rgb[o + 2]); cache.set(key, idx); }
      }
      raw[row + x + 1] = idx;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 3;   // colour type: indexed
  const plte = Buffer.alloc(palette.length * 3);
  palette.forEach((c, i) => { plte[i * 3] = c[0]; plte[i * 3 + 1] = c[1]; plte[i * 3 + 2] = c[2]; });

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ renderer
const hexToRgb = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

const PART_DEBUG_COLORS = {
  mesh: '#e6194b', sole: '#3cb44b', capToe: '#ffe119', band: '#4363d8',
  laces: '#f58231', eyelets: '#911eb4', patch: '#46f0f0', lining: '#f032e6',
};

export function render(parts, opts) {
  let { distance, target } = opts;
  const { width, height, azimuth, elevation, bg, colors, mode } = opts;
  const fov = opts.fov ?? 30;
  if (opts.autoFit) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const part of parts) {
      const p = part.positions;
      for (let i = 0; i < p.length; i += 3) {
        for (let k = 0; k < 3; k++) { if (p[i + k] < mn[k]) mn[k] = p[i + k]; if (p[i + k] > mx[k]) mx[k] = p[i + k]; }
      }
    }
    target = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    const radius = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
    const fit = (opts.fit ?? 1.16);
    distance = (radius / Math.sin((fov * Math.PI) / 360)) * fit;
  }
  const buf = new Uint8Array(width * height * 3);
  const zbuf = new Float32Array(width * height).fill(Infinity);

  // Background: a single flat colour, matching the page's stage surface.
  //
  // This used to be a vertical gradient (8% darker at the top). On a product
  // card it read as a grey box, and no CSS colour could ever blend with it: the
  // seam was there on all four edges. One flat, exact colour lets a card on
  // --color-stage look like the shoe is standing on the page itself.
  const bgc = hexToRgb(bg);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      buf[i] = bgc[0];
      buf[i + 1] = bgc[1];
      buf[i + 2] = bgc[2];
    }
  }

  // camera
  const az = (azimuth * Math.PI) / 180;
  const el = (elevation * Math.PI) / 180;
  const eye = [
    target[0] + distance * Math.cos(el) * Math.cos(az),
    target[1] + distance * Math.sin(el),
    target[2] + distance * Math.cos(el) * Math.sin(az),
  ];
  const fwd = norm(sub(target, eye));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  const aspect = width / height;
  const f = 1 / Math.tan((fov * Math.PI) / 360);

  const project = (p) => {
    const d = sub(p, eye);
    const x = dot(d, right), y = dot(d, up), z = dot(d, fwd);
    if (z <= 0.001) return null;
    const sx = ((x * f) / aspect / z) * 0.5 + 0.5;
    const sy = 1 - (((y * f) / z) * 0.5 + 0.5);
    return [sx * width, sy * height, z];
  };

  // lights
  const lights = [
    { dir: norm([0.45, 1.0, 0.55]), color: [1.0, 0.985, 0.95], intensity: 0.66 },
    { dir: norm([-0.7, 0.35, -0.5]), color: [0.72, 0.80, 0.98], intensity: 0.26 },
    { dir: norm([0.1, -0.55, 0.25]), color: [0.55, 0.55, 0.6], intensity: 0.10 },
  ];

  for (const part of parts) {
    const p = part.positions;
    let base;
    if (mode === 'parts') base = hexToRgb(PART_DEBUG_COLORS[part.material] ?? '#888888');
    else if (mode === 'clay') base = [190, 190, 195];
    else base = hexToRgb(colors?.[part.material] ?? '#cccccc');

    const idx = part.indices;
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t] * 3, ib = idx[t + 1] * 3, ic = idx[t + 2] * 3;
      const A = [p[ia], p[ia + 1], p[ia + 2]];
      const B = [p[ib], p[ib + 1], p[ib + 2]];
      const C = [p[ic], p[ic + 1], p[ic + 2]];
      const pa = project(A), pb = project(B), pc = project(C);
      if (!pa || !pb || !pc) continue;

      // face normal in world space
      const fn = norm(cross(sub(B, A), sub(C, A)));
      // backface cull against view direction
      const viewDir = norm(sub(eye, [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3]));
      if (dot(fn, viewDir) < 0) continue;

      // shading
      let r = 0, g = 0, b = 0;
      for (const L of lights) {
        const ndl = Math.max(0, dot(fn, L.dir));
        const h = norm(sub(L.dir, viewDir));
        const spec = Math.pow(Math.max(0, dot(fn, h)), 42) * 0.18;
        r += (base[0] / 255) * (ndl * L.intensity + spec) * L.color[0];
        g += (base[1] / 255) * (ndl * L.intensity + spec) * L.color[1];
        b += (base[2] / 255) * (ndl * L.intensity + spec) * L.color[2];
      }
      // ambient / hemispheric fill (sky above, bounce below)
      const hemi = 0.16 + 0.10 * (fn[1] * 0.5 + 0.5);
      r += (base[0] / 255) * hemi * 0.98;
      g += (base[1] / 255) * hemi * 1.0;
      b += (base[2] / 255) * hemi * 1.04;

      // linear → sRGB, soft shoulder to avoid clipping
      const tm = (x) => {
        const shoulder = 1 - Math.exp(-1.25 * Math.max(0, x));
        return Math.round(Math.min(255, Math.pow(shoulder, 1 / 2.2) * 255));
      };
      const R = tm(r), G = tm(g), Bc = tm(b);

      // rasterise (bounding box + barycentric)
      const minX = Math.max(0, Math.floor(Math.min(pa[0], pb[0], pc[0])));
      const maxX = Math.min(width - 1, Math.ceil(Math.max(pa[0], pb[0], pc[0])));
      const minY = Math.max(0, Math.floor(Math.min(pa[1], pb[1], pc[1])));
      const maxY = Math.min(height - 1, Math.ceil(Math.max(pa[1], pb[1], pc[1])));
      const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1]);
      if (Math.abs(area) < 1e-9) continue;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const px = x + 0.5, py = y + 0.5;
          let w0 = ((pb[0] - px) * (pc[1] - py) - (pc[0] - px) * (pb[1] - py)) / area;
          let w1 = ((pc[0] - px) * (pa[1] - py) - (pa[0] - px) * (pc[1] - py)) / area;
          let w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
          const o = y * width + x;
          if (z >= zbuf[o]) continue;
          zbuf[o] = z;
          buf[o * 3] = R; buf[o * 3 + 1] = G; buf[o * 3 + 2] = Bc;
        }
      }
    }
  }
  return encodePNG(Buffer.from(buf), width, height);
}

// ---------------------------------------------------------------------- main
// azimuth 0 = looking from the toe, 90 = right side, 180 = heel
const VIEWS = {
  hero: { azimuth: 58, elevation: 18, distance: 0.66, fov: 30 },
  side: { azimuth: 90, elevation: 3, distance: 0.60, fov: 30 },
  side3q: { azimuth: 108, elevation: 10, distance: 0.62, fov: 30 },
  front: { azimuth: 4, elevation: 10, distance: 0.55, fov: 32 },
  top: { azimuth: 60, elevation: 62, distance: 0.60, fov: 30 },
  heel: { azimuth: 186, elevation: 12, distance: 0.55, fov: 32 },
};

const isMain = process.argv[1]?.endsWith('render.mjs');
if (isMain) {
const args = process.argv.slice(2);
const getArg = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=') ?? d;
const id = args.find((a) => !a.startsWith('--'));
const size = parseInt(getArg('size', '900'), 10);
const mode = getArg('mode', 'color');
const views = getArg('views', 'hero,side,front,top').split(',');
const presetIndex = parseInt(getArg('preset', '0'), 10);
const outDir = join(ROOT, getArg('out', 'assets/preview'));

mkdirSync(outDir, { recursive: true });

const catalog = JSON.parse(readFileSync(join(ROOT, 'assets/generated/catalog.json'), 'utf8'));
const targets = id ? catalog.items.filter((i) => i.id === id) : catalog.items;

for (const item of targets) {
  const dir = join(ROOT, 'assets/generated', item.id);
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const { parts } = readGLB(readFileSync(join(dir, 'model.glb')));
  const colors = mode === 'color' ? meta.presets[presetIndex]?.colors ?? {} : {};

  for (const v of views) {
    const cfg = VIEWS[v];
    if (!cfg) continue;
    const png = render(parts, {
      width: size, height: Math.round(size * 0.72),
      bg: '#f2efe9', colors, mode,
      target: [0, 0.045, 0],
      autoFit: !cfg.distance,
      ...cfg,
    });
    const name = `${item.id}-${v}${mode === 'parts' ? '-parts' : ''}.png`;
    writeFileSync(join(outDir, name), png);
    console.log(`rendered ${name}  (${(png.length / 1024).toFixed(0)} KB)`);
  }
}
}
