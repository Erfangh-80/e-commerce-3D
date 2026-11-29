// Rewrites an existing model.glb into a clean GLB: drops empty attribute sets
// (zero-length bufferViews are invalid glTF and make three.js throw on load)
// while preserving geometry, part names and PBR values byte-for-byte.
//
//   node tools/model-gen/rebuild.mjs [in.glb] [out.glb]

import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGLB, writeGLB } from './lib/glb-writer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const inFile = process.argv[2] ?? join(ROOT, 'assets/models/hero/model.glb');
const outFile = process.argv[3] ?? inFile;

const buf = fs.readFileSync(inFile);
const { json, parts } = readGLB(buf);

// primitive.material must be an *index* into materials[], not a name
const clean = parts.map((p, i) => ({
  name: p.name,
  positions: p.positions,
  normals: p.normals.length ? p.normals : computeNormals(p.positions, p.indices),
  uvs: p.uvs.length ? p.uvs : [],
  indices: p.indices,
  material: i,
}));

const materials = clean.map((p) => {
  const src = json.materials.find((m) => m.name === p.name) ?? {};
  const pbr = src.pbrMetallicRoughness ?? {};
  const base = pbr.baseColorFactor ?? [1, 1, 1, 1];
  return {
    name: p.name,
    baseColor: base,
    metallic: pbr.metallicFactor ?? 0,
    roughness: pbr.roughnessFactor ?? 0.8,
    doubleSided: src.doubleSided ?? false,
  };
});

const out = writeGLB(clean, materials);
fs.writeFileSync(outFile, out);

const dropped = parts.filter((p) => !p.uvs.length).map((p) => p.name);
console.log(`rewrote ${outFile}`);
console.log(`  ${(buf.length / 1024).toFixed(0)} KB → ${(out.length / 1024).toFixed(0)} KB`);
console.log(`  parts: ${clean.map((p) => p.name).join(', ')}`);
console.log(`  UV sets dropped (none existed): ${dropped.length ? dropped.join(', ') : '—'}`);

/** Area-weighted vertex normals, used only if a part arrives without normals. */
function computeNormals(positions, indices) {
  const n = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
    const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
    const cx = positions[c * 3], cy = positions[c * 3 + 1], cz = positions[c * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k * 3] += nx; n[k * 3 + 1] += ny; n[k * 3 + 2] += nz;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= len; n[i + 1] /= len; n[i + 2] /= len;
  }
  return Array.from(n);
}
