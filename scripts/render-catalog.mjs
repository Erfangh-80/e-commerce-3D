// Renders catalog card images straight from the 3D model, so a product photo can
// never disagree with the model a shopper customises (see docs/12-assets-plan.md).
import fs from 'node:fs';
import { join } from 'node:path';
import { render } from '../tools/model-gen/render.mjs';
import { readGLB } from '../tools/model-gen/lib/glb-writer.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const { parts } = readGLB(fs.readFileSync(join(ROOT, 'assets/models/hero/model.glb')));

// minimal PNG deflate is inside render(); reuse it and re-encode to JPEG-like webp
// is not available here, so we emit high-quality PNGs scaled for cards.
const catalogSrc = fs.readFileSync(join(ROOT, 'src/data/catalog.ts'), 'utf8');
const colorBlock = catalogSrc.slice(catalogSrc.indexOf('const C = {'), catalogSrc.indexOf('} satisfies Record<string, Colorway>'));
const colorways = {};
for (const m of colorBlock.matchAll(/^  (\w+): \{\s*id: '([^']+)',[\s\S]*?colors: (\{[^}]*\})/gm)) {
  const name = m[1];
  const colors = {};
  for (const kv of m[3].matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)) colors[kv[1]] = kv[2];
  colorways[name] = colors;
}

const VIEWS = {
  1: { azimuth: 56, elevation: 17, fov: 30 },
  2: { azimuth: 90, elevation: 4, fov: 30 },
  3: { azimuth: 200, elevation: 14, fov: 30 },
};

const outRoot = join(ROOT, 'public/models/hero');
let count = 0;
for (const [name, colors] of Object.entries(colorways)) {
  for (const [idx, cfg] of Object.entries(VIEWS)) {
    const png = render(parts, {
      width: 960, height: 720, bg: '#F4F1EA', colors, mode: 'color',
      // 0.75 fills the frame: at 1.06 the shoe occupied ~45% of the canvas, which
      // made every product card look empty at display size
      autoFit: true, fit: 0.75, target: [0, 0.05, 0], ...cfg,
    });
    fs.writeFileSync(join(outRoot, `${name}-${idx}.png`), png);
    count++;
  }
}
console.log(`rendered ${count} catalog images into public/models/hero/`);
