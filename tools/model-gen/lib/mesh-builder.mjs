// Minimal indexed mesh builder: accumulates vertices/normals/uvs/indices per part.
// One MeshBuilder instance == one glTF primitive (one recolorable part).

import { norm } from './math.mjs';

export class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
  }

  get vertexCount() { return this.positions.length / 3; }
  get triangleCount() { return this.indices.length / 3; }

  /** Push a vertex, returns its index. */
  v(p, n, uv) {
    const i = this.vertexCount;
    this.positions.push(p[0], p[1], p[2]);
    if (n) {
      const nn = norm(n);
      this.normals.push(nn[0], nn[1], nn[2]);
    } else {
      this.normals.push(0, 0, 0);
    }
    this.uvs.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
    return i;
  }

  tri(a, b, c) {
    this.indices.push(a, b, c);
  }

  quad(a, b, c, d) {
    this.indices.push(a, b, c, a, c, d);
  }

  /** Recompute smooth normals from geometry (area weighted). */
  computeNormals() {
    const n = new Float32Array(this.positions.length);
    const P = this.positions, I = this.indices;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
      const e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
      const cr = [
        e1[1] * e2[2] - e1[2] * e2[1],
        e1[2] * e2[0] - e1[0] * e2[2],
        e1[0] * e2[1] - e1[1] * e2[0],
      ];
      for (const k of [a, b, c]) {
        n[k] += cr[0]; n[k + 1] += cr[1]; n[k + 2] += cr[2];
      }
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    }
    this.normals = Array.from(n);
  }

  /**
   * Sweep a closed tube along a path.
   * @param {(t:number)=>{center:number[], normal:number[], binormal:number[], radius:number[]}} frame
   *   returns an ellipse frame: center, normal axis, binormal axis, and [rN, rB] radii.
   * @param {number} segments   samples along path (t 0..1)
   * @param {number} radial     samples around the tube
   * @param {{capStart?:boolean, capEnd?:boolean}} opts
   */
  tube(frame, segments = 64, radial = 12, opts = {}) {
    const { capStart = true, capEnd = true } = opts;
    const rows = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const f = frame(t);
      const row = [];
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const p = [
          f.center[0] + f.normal[0] * ca * f.radius[0] + f.binormal[0] * sa * f.radius[1],
          f.center[1] + f.normal[1] * ca * f.radius[0] + f.binormal[1] * sa * f.radius[1],
          f.center[2] + f.normal[2] * ca * f.radius[0] + f.binormal[2] * sa * f.radius[1],
        ];
        const nrm = norm([
          f.normal[0] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[0] * sa / Math.max(1e-6, f.radius[1]),
          f.normal[1] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[1] * sa / Math.max(1e-6, f.radius[1]),
          f.normal[2] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[2] * sa / Math.max(1e-6, f.radius[1]),
        ]);
        row.push(this.v(p, nrm, [t, j / radial]));
      }
      rows.push(row);
    }
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < radial; j++) {
        const j2 = (j + 1) % radial;
        this.quad(rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]);
      }
    }
    // caps (fan around centre point)
    if (capStart) {
      const f = frame(0);
      const c = this.v(f.center, [-f.normal[0], -f.normal[1], -f.normal[2]], [0, 0]);
      for (let j = 0; j < radial; j++) this.tri(c, rows[0][(j + 1) % radial], rows[0][j]);
    }
    if (capEnd) {
      const f = frame(1);
      const c = this.v(f.center, [f.normal[0], f.normal[1], f.normal[2]], [1, 1]);
      for (let j = 0; j < radial; j++) this.tri(c, rows[segments][j], rows[segments][(j + 1) % radial]);
    }
  }

  /** Build a rounded box (used for patches/bands/laces caps). */
  roundedBox(size, radius = 0.3, segments = 6) {
    // superellipsoid-ish: sphere with exponent shaping
    const [sx, sy, sz] = size;
    const e = Math.max(0.15, radius);
    const rows = [];
    for (let i = 0; i <= segments; i++) {
      const v = i / segments;              // 0..1 (bottom→top)
      const phi = (v - 0.5) * Math.PI;
      const row = [];
      for (let j = 0; j < segments * 2; j++) {
        const theta = (j / (segments * 2)) * Math.PI * 2;
        const sp = Math.sign(Math.cos(phi)) * Math.pow(Math.abs(Math.cos(phi)), e);
        const cp = Math.cos(theta), st = Math.sin(theta);
        const x = Math.sign(cp) * Math.pow(Math.abs(cp), e) * sp * sx;
        const z = Math.sign(st) * Math.pow(Math.abs(st), e) * sp * sz;
        const y = Math.sign(Math.sin(phi)) * Math.pow(Math.abs(Math.sin(phi)), e) * sy;
        row.push(this.v([x, y, z], [x / sx, y / sy, z / sz], [j / (segments * 2), v]));
      }
      rows.push(row);
    }
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < segments * 2; j++) {
        const j2 = (j + 1) % (segments * 2);
        this.quad(rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]);
      }
    }
  }

  /** Extrude a closed 2D polygon (in local XY) along +Z with rounded edges. */
  extrudePolygon(points, depth, bevel = 0.004) {
    const n = points.length;
    const front = [], back = [];
    for (const [x, y] of points) {
      front.push(this.v([x, y, depth / 2], [0, 0, 1], [x, y]));
      back.push(this.v([x, y, -depth / 2], [0, 0, -1], [x, y]));
    }
    // front/back fan from centroid
    const cx = points.reduce((s, p) => s + p[0], 0) / n;
    const cy = points.reduce((s, p) => s + p[1], 0) / n;
    const cf = this.v([cx, cy, depth / 2], [0, 0, 1], [cx, cy]);
    const cb = this.v([cx, cy, -depth / 2], [0, 0, -1], [cx, cy]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.tri(cf, front[i], front[j]);
      this.tri(cb, back[j], back[i]);
    }
    // side wall
    const outward = (i) => {
      const a = points[i], b = points[(i + 1) % n];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      return norm([dy, -dx, 0]);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const o = outward(i);
      const a = this.v(points[i].concat(depth / 2), o);
      const b = this.v(points[j].concat(depth / 2), o);
      const c = this.v(points[j].concat(-depth / 2), o);
      const d = this.v(points[i].concat(-depth / 2), o);
      this.quad(a, b, c, d);
    }
    void bevel;
  }

  /** Mirror the mesh on X (for left/right pairs). */
  mirroredX() {
    const m = new MeshBuilder();
    const flip = (arr) => {
      const out = [];
      for (let i = 0; i < arr.length; i += 3) out.push(-arr[i], arr[i + 1], arr[i + 2]);
      return out;
    };
    m.positions = flip(this.positions);
    m.normals = flip(this.normals);
    m.uvs = this.uvs.slice();
    for (let i = 0; i < this.indices.length; i += 3) {
      m.indices.push(this.indices[i], this.indices[i + 2], this.indices[i + 1]);
    }
    return m;
  }

  toJSON() {
    return {
      positions: this.positions,
      normals: this.normals,
      uvs: this.uvs,
      indices: this.indices,
      triangleCount: this.triangleCount,
      vertexCount: this.vertexCount,
    };
  }
}

/** Closed-loop tube: pathFn returns a frame per sample, loop wraps around. */
MeshBuilder.prototype.tubeClosed = function tubeClosed(frame, segments = 64, radial = 8) {
  const rows = [];
  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const f = frame(t);
    const row = [];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const p = [
        f.center[0] + f.normal[0] * ca * f.radius[0] + f.binormal[0] * sa * f.radius[1],
        f.center[1] + f.normal[1] * ca * f.radius[0] + f.binormal[1] * sa * f.radius[1],
        f.center[2] + f.normal[2] * ca * f.radius[0] + f.binormal[2] * sa * f.radius[1],
      ];
      const nrm = norm([
        f.normal[0] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[0] * sa / Math.max(1e-6, f.radius[1]),
        f.normal[1] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[1] * sa / Math.max(1e-6, f.radius[1]),
        f.normal[2] * ca / Math.max(1e-6, f.radius[0]) + f.binormal[2] * sa / Math.max(1e-6, f.radius[1]),
      ]);
      row.push(this.v(p, nrm, [t, j / radial]));
    }
    rows.push(row);
  }
  for (let i = 0; i < segments; i++) {
    const i2 = (i + 1) % segments;
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial;
      this.quad(rows[i][j], rows[i][j2], rows[i2][j2], rows[i2][j]);
    }
  }
};

/** Append another builder's geometry into this one. */
MeshBuilder.prototype.merge = function merge(other) {
  const base = this.vertexCount;
  this.positions.push(...other.positions);
  this.normals.push(...other.normals);
  this.uvs.push(...other.uvs);
  for (const idx of other.indices) this.indices.push(idx + base);
};
