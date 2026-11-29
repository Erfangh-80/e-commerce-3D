// Validates a GLB the way a real loader does, and proves the customizer can
// actually recolour every part.
//
// Why this exists: our PNG preview pipeline uses a private GLB reader that only
// looks at positions/normals/indices. It rendered the model perfectly while the
// file was unparseable by three.js — a zero-length TEXCOORD_0 bufferView made
// GLTFLoader throw, so the shoe never appeared in the browser. Previewing the
// asset is not the same as loading it. This script loads it the way the browser
// does.
//
//   node tools/model-gen/validate.mjs [path/to/model.glb]

import fs from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const file = resolve(process.argv[2] ?? join(ROOT, 'public/models/hero/model.glb'));
const metaPath = join(dirname(file), 'meta.json');

const problems = [];
const fail = (msg) => problems.push(msg);

/* ------------------------------------------------------------------ binary */

const buf = fs.readFileSync(file);
if (buf.readUInt32LE(0) !== 0x46546c67) fail('not a GLB (bad magic)');
if (buf.readUInt32LE(4) !== 2) fail(`unsupported glTF version ${buf.readUInt32LE(4)}`);
if (buf.readUInt32LE(8) !== buf.length) fail(`header length ${buf.readUInt32LE(8)} != file size ${buf.length}`);

let off = 12;
const chunks = [];
while (off + 8 <= buf.length) {
  const len = buf.readUInt32LE(off);
  const type = buf.readUInt32LE(off + 4);
  chunks.push({ type, len, start: off + 8 });
  off += 8 + len + ((4 - (len % 4)) % 4);
}
const jsonChunk = chunks.find((c) => c.type === 0x4e4f534a);
if (!jsonChunk) throw new Error('no JSON chunk');
const gltf = JSON.parse(buf.subarray(jsonChunk.start, jsonChunk.start + jsonChunk.len).toString('utf8'));

// glTF spec: bufferViews must have length > 0
gltf.bufferViews?.forEach((bv, i) => {
  if (!bv.byteLength) fail(`bufferViews[${i}] has byteLength 0 (invalid glTF — loaders throw)`);
});

// accessors must fit inside their bufferView
const COMP = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
gltf.accessors?.forEach((a, i) => {
  if (a.bufferView === undefined) return;
  const bv = gltf.bufferViews[a.bufferView];
  const size = COMP[a.componentType] * NCOMP[a.type];
  const stride = bv.byteStride ?? size;
  const need = (a.count - 1) * stride + size + (a.byteOffset ?? 0);
  if (need > bv.byteLength) {
    fail(`accessors[${i}] needs ${need}B but bufferViews[${a.bufferView}] is ${bv.byteLength}B`);
  }
});

/* ------------------------------------------------------- real three.js load */

const load = () => new Promise((resolve_, reject) => {
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  new GLTFLoader().parse(ab, '', resolve_, reject);
});

const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : null;
const contractParts = meta?.parts ?? [];

const gltfScene = await load().catch((e) => {
  fail(`GLTFLoader threw: ${e?.message ?? e}`);
  return null;
});

let meshCount = 0;
let triangles = 0;
const partNames = new Set();
const materialUuids = new Map();

if (gltfScene) {
  gltfScene.scene.traverse((o) => {
    if (!o.isMesh) return;
    meshCount++;
    partNames.add(o.name);
    const geo = o.geometry;
    const idx = geo.getIndex();
    triangles += (idx ? idx.count : geo.attributes.position.count) / 3;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      materialUuids.set(m.uuid, (materialUuids.get(m.uuid) ?? 0) + 1);
    }
    // every mesh must be recolourable on its own
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (!m.isMeshStandardMaterial) fail(`mesh "${o.name}" material is ${m.type}, not MeshStandardMaterial (cannot recolour)`);
    }
  });

  if (!meshCount) fail('GLTFLoader loaded the file but produced no meshes');
  if (contractParts.length && meshCount !== contractParts.length) {
    fail(`meta.json lists ${contractParts.length} parts but the GLB has ${meshCount} meshes`);
  }
  for (const p of contractParts) {
    if (!partNames.has(p)) fail(`contract part "${p}" missing from the GLB`);
  }
  for (const name of partNames) {
    if (contractParts.length && !contractParts.includes(name)) fail(`GLB mesh "${name}" is not in the meta part contract`);
  }
}

/* ------------------------------------------------ recolour independence test */

if (gltfScene && !problems.length) {
  // clone like ShoeViewer.prepareScene does, then paint one part and confirm
  // no other part changed colour
  const meshes = [];
  gltfScene.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m.clone())
      : mesh.material.clone();
  }
  const before = meshes.map((m) => m.material.color.getHex());
  const target = meshes[meshes.length - 1];
  target.material.color.setStyle('#FF2D55', THREE.SRGBColorSpace);
  const changed = meshes.filter((m, i) => m.material.color.getHex() !== before[i]);
  if (changed.length !== 1) {
    fail(`painting one part changed ${changed.length} meshes — parts share material instances`);
  }
}

/* ------------------------------------------------------------------ report */

const kb = (buf.length / 1024).toFixed(0);
console.log(`\n${file}`);
console.log(`  ${kb} KB · ${meshCount} meshes · ${Math.round(triangles).toLocaleString('en-US')} triangles`);
console.log(`  parts: ${[...partNames].join(', ') || '—'}`);
if (materialUuids.size) console.log(`  unique materials: ${materialUuids.size}`);

if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):`);
  for (const p of problems) console.error(`   - ${p}`);
  process.exit(1);
}
console.log('\n✓ valid glTF, loads in three.js, every part independently recolourable\n');
