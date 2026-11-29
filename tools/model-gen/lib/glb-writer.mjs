// Minimal, dependency-free GLB (glTF 2.0 binary) writer.
// Writes exactly one primitive per parts entry, one material per part (named),
// so every part is independently recolorable at runtime.

const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_BIN = 0x004e4942; // 'BIN\0'

const pad4 = (n) => (4 - (n % 4)) % 4;

function alignBuffer(buf, pad = 0) {
  const p = pad4(buf.length + pad);
  return p ? Buffer.concat([buf, Buffer.alloc(p)]) : buf;
}

/**
 * @param {Array<{name:string, positions:number[], normals:number[], uvs:number[], indices:number[], material:number}>} parts
 * @param {Array<{name:string, baseColor:[number,number,number,number], metallic:number, roughness:number}>} materials
 */
export function writeGLB(parts, materials) {
  const json = {
    asset: { version: '2.0', generator: 'kicks-procedural-gen' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'Shoe', children: [] }],
    meshes: [],
    materials: materials.map((m) => ({
      name: m.name,
      pbrMetallicRoughness: {
        baseColorFactor: m.baseColor ?? [1, 1, 1, 1],
        metallicFactor: m.metallic ?? 0,
        roughnessFactor: m.roughness ?? 0.8,
      },
      doubleSided: m.doubleSided ?? false,
    })),
    accessors: [],
    bufferViews: [],
    buffers: [],
  };

  const chunks = [];
  let byteOffset = 0;

  const pushBufferView = (typed, target) => {
    const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    const padded = alignBuffer(bytes);
    const view = { buffer: 0, byteOffset, byteLength: bytes.length };
    if (target) view.target = target;
    json.bufferViews.push(view);
    chunks.push(padded);
    byteOffset += padded.length;
    return json.bufferViews.length - 1;
  };

  for (const part of parts) {
    const pos = new Float32Array(part.positions);
    const nrm = new Float32Array(part.normals);
    const uv = new Float32Array(part.uvs);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (pos[i + k] < min[k]) min[k] = pos[i + k];
        if (pos[i + k] > max[k]) max[k] = pos[i + k];
      }
    }

    const posView = pushBufferView(pos, 34962);
    const nrmView = pushBufferView(nrm, 34962);
    // Only emit a UV set when there is real data. An empty Float32Array would
    // create a zero-length bufferView, which is invalid glTF; GLTFLoader then
    // throws and the entire model fails to load.
    const hasUv = uv.length > 0;
    const uvView = hasUv ? pushBufferView(uv, 34962) : -1;

    const vertexCount = pos.length / 3;
    let indices = part.indices;
    const use32 = vertexCount > 65535;
    const idxTyped = use32 ? new Uint32Array(indices) : new Uint16Array(indices);
    const idxView = pushBufferView(idxTyped, 34963);

    const posAcc = json.accessors.push({
      bufferView: posView, componentType: 5126, count: vertexCount, type: 'VEC3', min, max,
    }) - 1;
    const nrmAcc = json.accessors.push({
      bufferView: nrmView, componentType: 5126, count: vertexCount, type: 'VEC3',
    }) - 1;
    const uvAcc = hasUv
      ? json.accessors.push({
        bufferView: uvView, componentType: 5126, count: vertexCount, type: 'VEC2',
      }) - 1
      : undefined;
    const idxAcc = json.accessors.push({
      bufferView: idxView, componentType: use32 ? 5125 : 5123, count: indices.length, type: 'SCALAR',
    }) - 1;

    const meshIndex = json.meshes.push({
      name: part.name,
      primitives: [{
        attributes: {
          POSITION: posAcc,
          NORMAL: nrmAcc,
          ...(uvAcc !== undefined ? { TEXCOORD_0: uvAcc } : {}),
        },
        indices: idxAcc,
        material: part.material,
        mode: 4,
      }],
    }) - 1;

    json.nodes.push({ name: part.name, mesh: meshIndex });
    json.nodes[0].children.push(json.nodes.length - 1);
  }

  const binBuffer = Buffer.concat(chunks);
  json.buffers.push({ byteLength: binBuffer.length });

  const jsonRaw = Buffer.from(JSON.stringify(json), 'utf8');
  const jsonPadLen = pad4(jsonRaw.length);
  const jsonChunk = jsonPadLen ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPadLen, 0x20)]) : jsonRaw;
  const binChunk = alignBuffer(binBuffer);

  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(total);
  let o = 0;
  out.writeUInt32LE(GLB_MAGIC, o); o += 4;
  out.writeUInt32LE(2, o); o += 4;
  out.writeUInt32LE(total, o); o += 4;
  out.writeUInt32LE(jsonChunk.length, o); o += 4;
  out.writeUInt32LE(CHUNK_JSON, o); o += 4;
  jsonChunk.copy(out, o); o += jsonChunk.length;
  out.writeUInt32LE(binChunk.length, o); o += 4;
  out.writeUInt32LE(CHUNK_BIN, o); o += 4;
  binChunk.copy(out, o);
  return out;
}

/** Read back a GLB into a plain structure (used by the validator and the software renderer). */
export function readGLB(buf) {
  if (buf.readUInt32LE(0) !== GLB_MAGIC) throw new Error('not a GLB');
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  const bin = buf.slice(binStart);

  // Strict, spec-following accessor reader. It refuses to read past the end of
  // its bufferView: the previous version trusted `count` blindly and happily
  // fabricated UV data out of whatever bytes followed a zero-length view, which
  // masked the invalid-glTF bug for weeks.
  const readAccessor = (index) => {
    const acc = json.accessors[index];
    if (acc.bufferView === undefined) throw new Error(`accessor ${index} has no bufferView`);
    const bv = json.bufferViews[acc.bufferView];
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
    const Ctor = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[acc.componentType];
    if (!Ctor) throw new Error(`accessor ${index}: unsupported componentType ${acc.componentType}`);
    if (!bv.byteLength) throw new Error(`accessor ${index}: bufferViews[${acc.bufferView}] has length 0 (invalid glTF)`);
    const elem = comps * Ctor.BYTES_PER_ELEMENT;
    const stride = bv.byteStride ?? elem;
    const needed = (acc.count - 1) * stride + elem + (acc.byteOffset ?? 0);
    if (needed > bv.byteLength) {
      throw new Error(`accessor ${index}: needs ${needed}B, bufferViews[${acc.bufferView}] holds ${bv.byteLength}B`);
    }
    const copy = Buffer.from(bin.slice(bv.byteOffset + (acc.byteOffset ?? 0), bv.byteOffset + (acc.byteOffset ?? 0) + needed));
    if (stride === elem) return new Ctor(copy.buffer, copy.byteOffset, acc.count * comps);
    // de-interleave strided vertex data
    const outArr = new Ctor(acc.count * comps);
    for (let i = 0; i < acc.count; i++) {
      const src = i * stride;
      for (let c = 0; c < comps; c++) {
        const off = src + c * Ctor.BYTES_PER_ELEMENT;
        outArr[i * comps + c] = Ctor === Float32Array
          ? copy.readFloatLE(off)
          : (Ctor === Uint16Array ? copy.readUInt16LE(off) : copy.readUInt32LE(off));
      }
    }
    return outArr;
  };

  const parts = [];
  for (const mesh of json.meshes) {
    for (const prim of mesh.primitives) {
      parts.push({
        name: mesh.name,
        material: json.materials[prim.material]?.name ?? 'default',
        positions: Array.from(readAccessor(prim.attributes.POSITION)),
        normals: prim.attributes.NORMAL !== undefined ? Array.from(readAccessor(prim.attributes.NORMAL)) : [],
        // legacy files have a TEXCOORD_0 accessor pointing at a zero-length view;
        // treat that as "no UVs" so old assets can still be rebuilt and deleted
        uvs: prim.attributes.TEXCOORD_0 !== undefined
          && json.bufferViews[json.accessors[prim.attributes.TEXCOORD_0].bufferView]?.byteLength
          ? Array.from(readAccessor(prim.attributes.TEXCOORD_0))
          : [],
        indices: Array.from(readAccessor(prim.indices)),
      });
    }
  }
  return { json, parts };
}
