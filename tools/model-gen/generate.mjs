#!/usr/bin/env node
// Generates the catalog's 3D models into assets/generated/<id>/{model.glb,meta.json}
//
// Usage: node tools/model-gen/generate.mjs [--only=a1] [--no-colorways]

import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSneaker, PARTS, PART_CODES, SILHOUETTES } from './lib/sneaker.mjs';
import { writeGLB } from './lib/glb-writer.mjs';
import { COLORWAYS } from './lib/colorways.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const OUT = join(ROOT, 'assets/generated');

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.split('=')[1];
const fresh = args.includes('--clean');

/** Catalog definition: 4 silhouettes × 3 colorways = 12 products. */
export const CATALOG = [
  { id: 'runner-a1', silhouette: 'runner', colorway: 'crimson', name: { fa: 'رانر ای‌وان', en: 'Runner A1' }, price: 129 },
  { id: 'runner-a2', silhouette: 'runner', colorway: 'glacier', name: { fa: 'رانر ای‌تو', en: 'Runner A2' }, price: 139 },
  { id: 'runner-a3', silhouette: 'runner', colorway: 'olive', name: { fa: 'رانر ای‌تری', en: 'Runner A3' }, price: 149 },
  { id: 'court-b1', silhouette: 'court', colorway: 'bone', name: { fa: 'کورت بی‌وان', en: 'Court B1' }, price: 109 },
  { id: 'court-b2', silhouette: 'court', colorway: 'midnight', name: { fa: 'کورت بی‌تو', en: 'Court B2' }, price: 119 },
  { id: 'court-b3', silhouette: 'court', colorway: 'sand', name: { fa: 'کورت بی‌تری', en: 'Court B3' }, price: 115 },
  { id: 'high-c1', silhouette: 'high', colorway: 'onyx', name: { fa: 'های سی‌وان', en: 'High C1' }, price: 169 },
  { id: 'high-c2', silhouette: 'high', colorway: 'cobalt', name: { fa: 'های سی‌تو', en: 'High C2' }, price: 179 },
  { id: 'high-c3', silhouette: 'high', colorway: 'wheat', name: { fa: 'های سی‌تری', en: 'High C3' }, price: 175 },
  { id: 'kids-d1', silhouette: 'kids', colorway: 'bubblegum', name: { fa: 'کیدز دی‌وان', en: 'Kids D1' }, price: 79 },
  { id: 'kids-d2', silhouette: 'kids', colorway: 'aqua', name: { fa: 'کیدز دی‌تو', en: 'Kids D2' }, price: 82 },
  { id: 'kids-d3', silhouette: 'kids', colorway: 'sunbeam', name: { fa: 'کیدز دی‌تری', en: 'Kids D3' }, price: 85 },
];

function main() {
  if (fresh && existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  const built = [];
  for (const item of CATALOG) {
    if (only && item.id !== only) continue;
    const t0 = Date.now();
    const { parts, materials } = buildSneaker(item.silhouette);
    const glb = writeGLB(parts, materials);
    const dir = join(OUT, item.id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'model.glb'), glb);

    const colorway = COLORWAYS[item.colorway];
    const meta = {
      id: item.id,
      silhouette: item.silhouette,
      silhouetteLabel: SILHOUETTES[item.silhouette].label,
      name: item.name,
      price: item.price,
      currency: 'USD',
      modelUrl: `/models/${item.id}/model.glb`,
      parts: PART_CODES.filter((c) => parts.some((p) => p.name === c)),
      partLabels: Object.fromEntries(PART_CODES.map((c) => [c, [PARTS[c].fa, PARTS[c].en]])),
      presets: colorway.presets.map((p) => ({ name: p.name, colors: p.colors })),
      material: Object.fromEntries(PART_CODES.map((c) => [c, { metallic: PARTS[c].metallic, roughness: PARTS[c].roughness }])),
      stats: {
        bytes: glb.length,
        triangles: parts.reduce((s, p) => s + p.triangleCount, 0),
        vertices: parts.reduce((s, p) => s + p.vertexCount, 0),
        parts: parts.length,
        generatedInMs: Date.now() - t0,
      },
    };
    writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
    built.push(meta);
    console.log(
      `✓ ${item.id.padEnd(11)} ${item.silhouette.padEnd(7)} ` +
      `${String(meta.stats.triangles).padStart(6)} tris  ` +
      `${(glb.length / 1024).toFixed(1).padStart(7)} KB  ` +
      `${String(meta.stats.parts).padStart(2)} parts  ${meta.stats.generatedInMs}ms`
    );
  }

  writeFileSync(join(OUT, 'catalog.json'), JSON.stringify({ generatedAt: new Date().toISOString(), items: CATALOG }, null, 2));
  const totalBytes = built.reduce((s, m) => s + m.stats.bytes, 0);
  console.log(`\n${built.length} models · ${(totalBytes / 1024 / 1024).toFixed(2)} MB total`);
}

main();
