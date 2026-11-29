// Converts the reference sneaker mesh (8 parts) into our part-naming contract
// and writes it as a web-ready GLB + meta.json.
//
// The reference mesh is used as a stand-in asset so the 3D viewer/customizer can
// be built and judged at target fidelity while the procedural generator matures.

import fs from 'node:fs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeGLB } from './lib/glb-writer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const SRC = process.argv[2] ?? '/tmp/glbtool/ref-parts.json';
const OUT = join(ROOT, 'assets/models/hero');

/** reference material name → our part code */
const PART_MAP = {
  mesh: 'mesh', sole: 'sole', caps: 'capToe', stripes: 'stripes',
  band: 'band', laces: 'laces', inner: 'lining', patch: 'patch',
};

const PART_META = {
  mesh:    { fa: 'رویه',       en: 'Upper',         metallic: 0.02, roughness: 0.68 },
  sole:    { fa: 'زیره',       en: 'Sole',          metallic: 0.00, roughness: 0.44 },
  capToe:  { fa: 'نوک',        en: 'Toe cap',       metallic: 0.02, roughness: 0.36 },
  stripes: { fa: 'نوار کناری', en: 'Side stripes',  metallic: 0.10, roughness: 0.34 },
  band:    { fa: 'پاشنه',      en: 'Heel counter',  metallic: 0.06, roughness: 0.40 },
  laces:   { fa: 'بند',        en: 'Laces',         metallic: 0.00, roughness: 0.92 },
  eyelets: { fa: 'سوراخ بند',  en: 'Eyelets',       metallic: 1.00, roughness: 0.28 },
  patch:   { fa: 'پلاک',       en: 'Patch',         metallic: 0.55, roughness: 0.32 },
  lining:  { fa: 'آستر',       en: 'Lining',        metallic: 0.00, roughness: 0.88 },
};

const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const order = ['mesh', 'sole', 'capToe', 'stripes', 'band', 'laces', 'eyelets', 'patch', 'lining'];

const byPart = new Map();
for (const piece of raw) {
  const part = PART_MAP[piece.material];
  if (!part) continue;
  const entry = {
    name: part,
    positions: piece.positions,
    normals: piece.normals && piece.normals.length ? piece.normals : [],
    uvs: piece.uvs ?? [],
    indices: piece.indices,
    material: part,
  };
  if (!byPart.has(part)) byPart.set(part, entry);
}

const parts = order.filter((p) => byPart.has(p)).map((p) => byPart.get(p));
// normalise: centre X/Z, put the sole on y=0, scale so length = 0.30 m
let mnx = Infinity, mxx = -Infinity, mny = Infinity, mnz = Infinity, mxz = -Infinity;
for (const p of parts) {
  for (let i = 0; i < p.positions.length; i += 3) {
    mnx = Math.min(mnx, p.positions[i]); mxx = Math.max(mxx, p.positions[i]);
    mny = Math.min(mny, p.positions[i + 1]);
    mnz = Math.min(mnz, p.positions[i + 2]); mxz = Math.max(mxz, p.positions[i + 2]);
  }
}
const scale = 0.30 / (mxx - mnx);
const cx = (mnx + mxx) / 2, cz = (mnz + mxz) / 2;
for (const p of parts) {
  for (let i = 0; i < p.positions.length; i += 3) {
    p.positions[i] = (p.positions[i] - cx) * scale;
    p.positions[i + 1] = (p.positions[i + 1] - mny) * scale;
    p.positions[i + 2] = (p.positions[i + 2] - cz) * scale;
  }
  for (let i = 0; i < p.uvs.length; i++) p.uvs[i] = p.uvs[i];
}

// material index must point into the materials array
parts.forEach((p, i) => { p.materialIndex = i; });

const materials = parts.map((p) => ({
  name: p.name,
  baseColor: [1, 1, 1, 1],
  metallic: PART_META[p.name].metallic,
  roughness: PART_META[p.name].roughness,
  doubleSided: false,
}));

const glb = writeGLB(parts.map((p) => ({ ...p, material: p.materialIndex })), materials);
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'model.glb'), glb);

const meshTriangles = Object.fromEntries(parts.map((p) => [p.name, p.indices.length / 3]));
writeFileSync(join(OUT, 'meta.json'), JSON.stringify({
  id: 'hero',
  name: { fa: 'کیکس هریر', en: 'Kicks Hero' },
  assetClass: 'reference-derived',
  lengthMeters: 0.30,
  modelUrl: '/models/hero/model.glb',
  parts: parts.map((p) => p.name),
  partLabels: Object.fromEntries(order.map((p) => [p, [PART_META[p].fa, PART_META[p].en]])),
  material: Object.fromEntries(order.map((p) => [p, { metallic: PART_META[p].metallic, roughness: PART_META[p].roughness }])),
  presets: [
    { name: { fa: 'قرمز کلاسیک', en: 'Classic Crimson' }, colors: { mesh: '#d9544a', sole: '#f7f5f0', capToe: '#e8e2d8', stripes: '#1f2a44', band: '#c9a24a', laces: '#f2f0ec', eyelets: '#c9ccd2', patch: '#2b2b2f', lining: '#5a5560' } },
    { name: { fa: 'استخوانی', en: 'Bone' }, colors: { mesh: '#ece5da', sole: '#faf8f4', capToe: '#dcd4c6', stripes: '#b6ab99', band: '#8f8474', laces: '#ffffff', eyelets: '#cfc6b5', patch: '#8a8272', lining: '#d6cec1' } },
    { name: { fa: 'نیمه‌شب', en: 'Midnight' }, colors: { mesh: '#22252f', sole: '#f2f2f4', capToe: '#2c3040', stripes: '#f2f2f4', band: '#22252f', laces: '#3a3f4d', eyelets: '#8f95a6', patch: '#f2f2f4', lining: '#12141b' } },
    { name: { fa: 'زیتونی', en: 'Olive' }, colors: { mesh: '#5f6a3c', sole: '#2f3327', capToe: '#727d4b', stripes: '#c8c3a8', band: '#454a2b', laces: '#c8c3a8', eyelets: '#8f9280', patch: '#2f3327', lining: '#3b4028' } },
  ],
  stats: { bytes: glb.length, triangles: parts.reduce((s, p) => s + p.indices.length / 3, 0), meshTriangles },
}, null, 2));

console.log('wrote', join(OUT, 'model.glb'), (glb.length / 1024).toFixed(0), 'KB');
console.log('parts:', parts.map((p) => p.name).join(', '));
console.log('triangles:', parts.reduce((s, p) => s + p.indices.length / 3, 0));
