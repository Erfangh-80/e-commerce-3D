// Procedural sneaker generator (v3 — correct anatomy).
//
// u axis: 0 = heel tip … 1 = toe tip. +Y up. Units: metres.
// Anatomy (measured from a real sneaker mesh, normalised by shoe length):
//   heel counter   u 0.00–0.24   (height 0.19 L, rounded)
//   ankle opening  u 0.20–0.46   (collar rim at 0.255 L — the highest point)
//   throat / laces u 0.28–0.72
//   ball of foot   u 0.60–0.80   (widest: 0.385 L)
//   toe box        u 0.86–1.00   (drops to 0.10 L)
//
// The upper is a closed shell parameterised by (u, θ): θ = 0 sits on the sole at
// the right side, θ = π is the top ridge, θ = 2π is the sole on the left side.
// The ankle opening is cut out of that grid, so the rim, lining and tongue all
// attach to a real boundary instead of floating.

import { MeshBuilder } from './mesh-builder.mjs';
import { profile, lerp, clamp, norm, add, scale, cross, dot } from './math.mjs';

export const PART_CODES = ['mesh', 'sole', 'capToe', 'stripes', 'band', 'laces', 'eyelets', 'patch', 'lining'];

export const PARTS = {
  mesh:    { fa: 'رویه',        en: 'Upper',        metallic: 0.02, roughness: 0.68 },
  sole:    { fa: 'زیره',        en: 'Sole',         metallic: 0.00, roughness: 0.44 },
  capToe:  { fa: 'نوک',         en: 'Toe cap',      metallic: 0.02, roughness: 0.34 },
  stripes: { fa: 'نوار کناری',  en: 'Side stripes', metallic: 0.10, roughness: 0.32 },
  band:    { fa: 'پاشنه',       en: 'Heel counter', metallic: 0.06, roughness: 0.38 },
  laces:   { fa: 'بند',         en: 'Laces',        metallic: 0.00, roughness: 0.92 },
  eyelets: { fa: 'سوراخ بند',   en: 'Eyelets',      metallic: 1.00, roughness: 0.26 },
  patch:   { fa: 'پلاک',        en: 'Patch',        metallic: 0.55, roughness: 0.30 },
  lining:  { fa: 'آستر',        en: 'Lining',       metallic: 0.00, roughness: 0.88 },
};

export const SILHOUETTES = {
  runner: {
    label: { fa: 'رانینگ', en: 'Runner' },
    length: 0.300, width: 0.108, height: 0.118,
    soleHeight: 0.0175, heelStack: 0.0125, toeSpring: 0.010,
    sideSquare: 0.60, topSquare: 0.72,
    opening: { u0: 0.205, u1: 0.455, theta0: 0.30, theta1: 0.96 },
    laceRows: 6, laceU0: 0.30, laceU1: 0.70,
    // u → half-width / max half-width (peak at the ball, 0.62, measured)
    widths: [[0, 0.46], [0.04, 0.66], [0.10, 0.78], [0.18, 0.86], [0.26, 0.90], [0.36, 0.94], [0.46, 0.97], [0.56, 0.995], [0.64, 1.00], [0.72, 0.975], [0.80, 0.92], [0.88, 0.80], [0.94, 0.62], [1, 0.34]],
    // u → top height / max height (peak at the collar, 0.34, measured)
    heights: [[0, 0.72], [0.05, 0.80], [0.12, 0.90], [0.20, 0.96], [0.30, 1.00], [0.38, 0.985], [0.46, 0.93], [0.54, 0.87], [0.62, 0.815], [0.70, 0.75], [0.80, 0.62], [0.90, 0.45], [0.96, 0.33], [1, 0.26]],
  },
  court: {
    label: { fa: 'کورت', en: 'Court' },
    length: 0.292, width: 0.103, height: 0.103,
    soleHeight: 0.0145, heelStack: 0.007, toeSpring: 0.007,
    sideSquare: 0.62, topSquare: 0.74,
    opening: { u0: 0.205, u1: 0.445, theta0: 0.32, theta1: 0.96 },
    laceRows: 6, laceU0: 0.30, laceU1: 0.70,
    widths: [[0, 0.48], [0.04, 0.68], [0.10, 0.80], [0.18, 0.87], [0.26, 0.91], [0.36, 0.94], [0.46, 0.97], [0.56, 0.99], [0.64, 1.00], [0.72, 0.97], [0.80, 0.91], [0.88, 0.79], [0.94, 0.60], [1, 0.32]],
    heights: [[0, 0.70], [0.05, 0.78], [0.12, 0.88], [0.20, 0.95], [0.30, 1.00], [0.38, 0.97], [0.46, 0.90], [0.54, 0.83], [0.62, 0.77], [0.70, 0.70], [0.80, 0.58], [0.90, 0.42], [0.96, 0.31], [1, 0.24]],
  },
  high: {
    label: { fa: 'ساق‌بلند', en: 'High-top' },
    length: 0.302, width: 0.108, height: 0.152,
    soleHeight: 0.017, heelStack: 0.008, toeSpring: 0.009,
    sideSquare: 0.58, topSquare: 0.70,
    opening: { u0: 0.175, u1: 0.475, theta0: 0.24, theta1: 0.98 },
    laceRows: 8, laceU0: 0.30, laceU1: 0.74,
    widths: [[0, 0.50], [0.04, 0.70], [0.10, 0.81], [0.18, 0.88], [0.26, 0.92], [0.36, 0.95], [0.46, 0.97], [0.56, 0.99], [0.64, 1.00], [0.72, 0.975], [0.80, 0.92], [0.88, 0.80], [0.94, 0.62], [1, 0.34]],
    heights: [[0, 0.86], [0.05, 0.92], [0.12, 0.97], [0.20, 1.00], [0.30, 1.00], [0.38, 0.96], [0.46, 0.88], [0.54, 0.80], [0.62, 0.73], [0.70, 0.66], [0.80, 0.54], [0.90, 0.40], [0.96, 0.30], [1, 0.24]],
  },
  kids: {
    label: { fa: 'کودک', en: 'Kids' },
    length: 0.222, width: 0.089, height: 0.090,
    soleHeight: 0.0135, heelStack: 0.005, toeSpring: 0.006,
    sideSquare: 0.62, topSquare: 0.76,
    opening: { u0: 0.21, u1: 0.46, theta0: 0.34, theta1: 0.96 },
    laceRows: 5, laceU0: 0.31, laceU1: 0.70,
    widths: [[0, 0.49], [0.04, 0.69], [0.10, 0.81], [0.18, 0.88], [0.26, 0.92], [0.36, 0.95], [0.46, 0.97], [0.56, 0.99], [0.64, 1.00], [0.72, 0.97], [0.80, 0.89], [0.88, 0.76], [0.94, 0.58], [1, 0.31]],
    heights: [[0, 0.73], [0.05, 0.81], [0.12, 0.90], [0.20, 0.96], [0.30, 1.00], [0.38, 0.97], [0.46, 0.90], [0.54, 0.84], [0.62, 0.78], [0.70, 0.71], [0.80, 0.58], [0.90, 0.42], [0.96, 0.31], [1, 0.24]],
  },
};

export function makeShape(key, overrides = {}) {
  const S = { ...SILHOUETTES[key], ...overrides, opening: { ...SILHOUETTES[key].opening, ...(overrides.opening ?? {}) } };
  const widthAt = profile(S.widths);
  const heightAt = profile(S.heights);

  const halfW = (u) => (S.width / 2) * Math.max(0.02, widthAt(clamp(u, 0, 1)));
  const topY = (u) => {
    const toe = S.toeSpring * Math.pow(clamp((0.22 - u) / 0.22, 0, 1), 2.0);
    const h = (S.height - S.soleHeight - S.heelStack * Math.pow(u, 3)) * Math.max(0.08, heightAt(u));
    return S.soleHeight + toe + S.heelStack * Math.pow(u, 3) + h;
  };
  const bottomY = (u) => S.toeSpring * Math.pow(clamp((0.22 - u) / 0.22, 0, 1), 2.0);
  const insoleY = (u) => bottomY(u) + S.soleHeight + S.heelStack * Math.pow(u, 3);
  const xOf = (u) => (u - 0.5) * S.length;

  // ---- opening (the hole cut in the top of the shell) ---------------------
  const { u0, u1, theta0, theta1 } = S.opening;
  /** half angular width of the opening at u (0 when outside the opening) */
  const openDelta = (u) => {
    if (u <= u0 || u >= u1) return 0;
    const t = (u - u0) / (u1 - u0);
    // narrow at the toe end (lace start), wide at the collar end
    const w = lerp(theta0, theta1, Math.pow(t, 0.75));
    return w * 0.5 * Math.min(1, Math.pow(Math.min(t, 1 - t) / 0.10, 0.45));
  };
  const inOpening = (u, theta) => Math.abs(Math.abs(theta - Math.PI) - 0) < openDelta(u);

  /** surface point of the closed upper shell */
  const point = (u, theta) => {
    const w = halfW(u);
    const yIn = insoleY(u), yTop = topY(u);
    const sy = Math.sin(theta), cy = Math.cos(theta);
    const z = w * Math.sign(sy) * Math.pow(Math.abs(sy), S.sideSquare) * 1.0;
    const v = (1 - cy) / 2;                        // 0 at sole, 1 at top ridge
    const y = yIn + (yTop - yIn) * Math.pow(clamp(v, 0, 1), 1 / Math.pow(S.topSquare, 1.0) * 1.0);
    return [xOf(u), y, z];
  };

  const normalAt = (u, theta) => {
    const e = 0.004;
    const du = 0.0035, dth = 0.02;
    const p = point(u, theta);
    const pu = point(clamp(u + du, 0, 1), theta);
    const pt = point(u, theta + dth);
    const pu0 = point(clamp(u - du, 0, 1), theta);
    const tangentU = norm([(pu[0] - pu0[0]), (pu[1] - pu0[1]), (pu[2] - pu0[2])]);
    const tangentT = norm([pt[0] - p[0], pt[1] - p[1], pt[2] - p[2]]);
    let n = norm(cross(tangentT, tangentU));
    // make sure it points away from the shoe's centre line
    const centre = [xOf(u), insoleY(u) + (topY(u) - insoleY(u)) * 0.5, 0];
    if (dot(n, [p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]]) < 0) n = scale(n, -1);
    void e;
    return n;
  };

  return { S, halfW, topY, bottomY, insoleY, xOf, point, normalAt, openDelta, inOpening };
}

// ---------------------------------------------------------------------- sole
function addSole(parts, shape) {
  const { S, halfW, insoleY, bottomY } = shape;
  const N = 110, M = 32;
  const b = new MeshBuilder();
  const rings = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = shape.xOf(u);
    const yIn = insoleY(u), yBot = bottomY(u);
    const h = yIn - yBot;
    const w = halfW(u);
    const ring = [];
    for (let j = 0; j < M; j++) {
      const th = (j / M) * Math.PI * 2;
      const c = Math.cos(th), s = Math.sin(th);
      const px = Math.sign(c) * Math.pow(Math.abs(c), 0.34);
      const py = Math.sign(s) * Math.pow(Math.abs(s), 0.52);
      // outsole tucked under, midsole flared: waist profile
      const waist = 0.945 + 0.075 * Math.pow(Math.max(0, -py), 1.35) - 0.045 * Math.pow(Math.max(0, py), 2.0);
      ring.push(b.v([x, (yBot + yIn) / 2 + py * (h / 2), px * w * waist], [0, py, px], [u, j / M]));
    }
    rings.push(ring);
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M;
      b.quad(rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]);
    }
  }
  for (const [i, dir] of [[0, -1], [N, 1]]) {
    const u = i / N;
    const c = b.v([shape.xOf(u), (insoleY(u) + bottomY(u)) / 2, 0], [dir, 0, 0], [0.5, 0.5]);
    const ring = rings[i];
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M;
      if (dir < 0) b.tri(c, ring[j2], ring[j]);
      else b.tri(c, ring[j], ring[j2]);
    }
  }
  b.computeNormals();
  parts.push({ name: 'sole', mesh: b, material: 'sole' });
  void S;
}

// --------------------------------------------------------------------- upper
/** Emit the upper shell, skipping the quads that fall inside the opening. */
function shell(shape, opts = {}) {
  const { uStart = 0, uEnd = 1, N = 170, M = 72, inflate = 0, inflateFn = null, skipOpening = true } = opts;
  const b = new MeshBuilder();
  const grid = [];
  for (let i = 0; i <= N; i++) {
    const u = lerp(uStart, uEnd, i / N);
    const row = [];
    for (let j = 0; j <= M; j++) {
      // theta 0..2π, sampled so that the top ridge is a grid line
      const theta = (j / M) * Math.PI * 2;
      const p = shape.point(u, theta);
      const n = shape.normalAt(u, theta);
      const infl = inflateFn ? inflateFn(u, theta) : inflate;
      const q = infl ? add(p, scale(n, infl)) : p;
      row.push({ p: q, n, hide: skipOpening && shape.inOpening(u, theta) });
    }
    grid.push(row);
  }
  const vIdx = grid.map((row) => row.map((cell) => b.v(cell.p, cell.n, [0, 0])));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = grid[i][j], bb = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      if (a.hide || bb.hide || c.hide || d.hide) continue;
      b.quad(vIdx[i][j], vIdx[i][j + 1], vIdx[i + 1][j + 1], vIdx[i + 1][j]);
    }
  }
  b.computeNormals();
  return b;
}

function addUpper(parts, shape) {
  const { S, point, normalAt, xOf, insoleY, topY, halfW } = shape;

  parts.push({ name: 'mesh', mesh: shell(shape), material: 'mesh' });

  // ---- toe cap: overlay from the toe back to ~u 0.86 ----------------
  {
    const cap = shell(shape, {
      uStart: 0.855, uEnd: 1.0, N: 34, M: 72, skipOpening: false,
      inflateFn: (u) => 0.0011 * Math.pow(clamp((1.0 - u) / 0.145, 0, 1), 0.55),
    });
    parts.push({ name: 'capToe', mesh: cap, material: 'capToe' });
  }

  // ---- heel counter: overlay wrapping u 0.0 → 0.235 ------------------
  {
    const band = shell(shape, {
      uStart: 0, uEnd: 0.245, N: 34, M: 72, skipOpening: false,
      inflateFn: (u) => 0.0012 * Math.pow(clamp(u / 0.245, 0, 1), 0.5),
    });
    // plus the pull tab at the top of the heel
    const tab = new MeshBuilder();
    const uTab = 0.135;
    const wTab = halfW(uTab) * 0.19;
    const anchor = point(uTab, Math.PI);
    const height = 0.020;
    const N2 = 12, M2 = 10;
    const grid = [];
    for (let i = 0; i <= N2; i++) {
      const t = i / N2;
      const row = [];
      for (let j = 0; j <= M2; j++) {
        const z = lerp(-wTab, wTab, j / M2);
        const y = anchor[1] + height * Math.sin(Math.PI * 0.5 * Math.pow(t, 0.65));
        const x = anchor[0] - 0.004 * Math.pow(t, 1.6);
        row.push(tab.v([x, y, z], [0, 0.2, z / Math.max(1e-4, wTab)], [j / M2, t]));
      }
      grid.push(row);
    }
    for (let i = 0; i < N2; i++) {
      for (let j = 0; j < M2; j++) {
        tab.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
        tab.quad(grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j], grid[i][j]);
      }
    }
    tab.computeNormals();
    band.merge(tab);
    band.computeNormals();
    parts.push({ name: 'band', mesh: band, material: 'band' });
  }

  // ---- heel logo patch (small rounded plate on the heel counter) ----
  {
    const patch = new MeshBuilder();
    const uC = 0.055, thC = Math.PI;
    const centre = point(uC, thC);
    const n = normalAt(uC, thC);
    const up = [0, 1, 0];
    const t1 = norm(cross(n, [0, 0, 1]));
    const t2 = norm(cross(n, t1));
    void up;
    const R = 0.011, r = 0.0085, SEG = 26;
    const ringAt = (ri, off) => {
      const out = [];
      for (let k = 0; k < SEG; k++) {
        const a = (k / SEG) * Math.PI * 2;
        const px = Math.cos(a), py = Math.sin(a);
        // teardrop-ish plate: slightly taller than wide
        const p = add(add(centre, scale(t1, px * ri * 0.85)), add(scale(t2, py * ri * 1.15), scale(n, off)));
        out.push(p);
      }
      return out;
    };
    const outer = ringAt(R, 0.0012), inner = ringAt(r, 0.0022);
    const vo = outer.map((q) => patch.v(q, n));
    const vi = inner.map((q) => patch.v(q, n));
    for (let k = 0; k < SEG; k++) {
      const k2 = (k + 1) % SEG;
      patch.quad(vo[k], vo[k2], vi[k2], vi[k]);
    }
    const capCentre = patch.v(add(centre, scale(n, 0.0022)), n);
    for (let k = 0; k < SEG; k++) patch.tri(capCentre, vi[k], vi[(k + 1) % SEG]);
    patch.computeNormals();
    parts.push({ name: 'patch', mesh: patch, material: 'patch' });
  }

  // ---- three side stripes, both sides --------------------------------
  {
    const stripes = new MeshBuilder();
    const specs = [{ a: 0.30, b: 0.44 }, { a: 0.42, b: 0.56 }, { a: 0.54, b: 0.68 }];
    for (const side of [1, -1]) {
      for (const sp of specs) {
        const N2 = 22, M2 = 5;
        const grid = [];
        for (let i = 0; i <= N2; i++) {
          const t = i / N2;
          const u = lerp(sp.a, sp.b, t);
          const thBase = side > 0 ? 0.30 : Math.PI * 2 - 0.30;
          const row = [];
          for (let j = 0; j <= M2; j++) {
            const sj = j / M2;
            // climb from the sole edge toward the lace line, leaning forward
            const th = thBase + side * (0.34 * sj - 0.30 * 0.0) + (side > 0 ? 1 : -1) * 0.55 * t * 0.35;
            const p = shape.point(clamp(u, 0, 1), th);
            const n = shape.normalAt(clamp(u, 0, 1), th);
            row.push(stripes.v(add(p, scale(n, 0.0011)), n, [sj, t]));
          }
          grid.push(row);
        }
        for (let i = 0; i < N2; i++) {
          for (let j = 0; j < M2; j++) {
            if (side > 0) stripes.quad(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]);
            else stripes.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
          }
        }
      }
    }
    stripes.computeNormals();
    parts.push({ name: 'stripes', mesh: stripes, material: 'stripes' });
  }

  // ---- tongue + lining filling the opening ---------------------------
  {
    const lining = new MeshBuilder();
    const tongue = new MeshBuilder();
    const { u0, u1 } = S.opening;

    // tongue: an arched slab over the front 60% of the opening
    const tN = 30, tM = 16;
    const tg = [];
    for (let i = 0; i <= tN; i++) {
      const t = i / tN;
      const u = lerp(u0 + 0.01, lerp(u0, u1, 0.62), t);
      const d = shape.openDelta(u) * 1.02;
      const row = [];
      for (let j = 0; j <= tM; j++) {
        const sj = j / tM;
        const theta = Math.PI - d + 2 * d * sj;
        const p = shape.point(u, theta);
        const arch = Math.sin(Math.PI * sj) ** 0.7 * 0.006 * Math.pow(t, 0.6);
        row.push(tongue.v([p[0], p[1] + arch + 0.0012, p[2]], shape.normalAt(u, theta), [sj, t]));
      }
      tg.push(row);
    }
    for (let i = 0; i < tN; i++) {
      for (let j = 0; j < tM; j++) tg[i] && tongue.quad(tg[i][j], tg[i][j + 1], tg[i + 1][j + 1], tg[i + 1][j]);
    }
    tongue.computeNormals();
    parts.push({ name: 'mesh', mesh: tongue, material: 'mesh', merge: true });

    // lining: a sunken sock inside the opening
    const lN = 34, lM = 26;
    const lg = [];
    for (let i = 0; i <= lN; i++) {
      const t = i / lN;
      const u = lerp(u0, u1, t);
      const d = shape.openDelta(u);
      const row = [];
      for (let j = 0; j <= lM; j++) {
        const sj = j / lM;
        const theta = Math.PI - d * 0.94 + 2 * d * 0.94 * sj;
        const p = shape.point(u, theta);
        const depth = 0.030 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6;
        const yFloor = insoleY(u) + 0.006;
        const y = Math.max(yFloor, p[1] - depth);
        row.push(lining.v([p[0], y, p[2]], [0, 1, 0], [sj, t]));
      }
      lg.push(row);
    }
    for (let i = 0; i < lN; i++) {
      for (let j = 0; j < lM; j++) lining.quad(lg[i][j], lg[i + 1][j], lg[i + 1][j + 1], lg[i][j + 1]);
    }
    lining.computeNormals();
    parts.push({ name: 'lining', mesh: lining, material: 'lining' });

    // padded collar rim along the opening boundary
    const rim = new MeshBuilder();
    const RSEG = 132;
    rim.tubeClosed((t) => {
      // walk the closed boundary: right edge (toe→heel), around the heel end, left edge (heel→toe), around the toe end
      const uA = u0, uB = u1;
      const quarter = 1 / 4;
      let u, theta;
      if (t < quarter) { const k = t / quarter; u = lerp(uA, uB, k); theta = Math.PI - shape.openDelta(u); }
      else if (t < 2 * quarter) { const k = (t - quarter) / quarter; u = uB - 0.006 * Math.sin(Math.PI * k); theta = Math.PI - shape.openDelta(u) + 2 * shape.openDelta(u) * 0; const a = Math.PI - shape.openDelta(uB) - 2 * shape.openDelta(uB) * k; theta = a; }
      else if (t < 3 * quarter) { const k = (t - 2 * quarter) / quarter; u = lerp(uB, uA, k); theta = Math.PI + shape.openDelta(u); }
      else { const k = (t - 3 * quarter) / quarter; u = uA + 0.006 * Math.sin(Math.PI * k); theta = Math.PI + shape.openDelta(uA) - 2 * shape.openDelta(uA) * k; }
      const p = shape.point(clamp(u, 0, 1), theta);
      const n = shape.normalAt(clamp(u, 0, 1), theta);
      const tangent = norm(cross(n, [1, 0, 0]));
      return { center: add(p, scale(n, 0.0012)), normal: n, binormal: tangent, radius: [0.0034, 0.0042] };
    }, RSEG, 9);
    rim.computeNormals();
    parts.push({ name: 'lining', mesh: rim, material: 'lining', merge: true });

    // ---- laces across the opening + eyelets on the rim ----
    const lace = new MeshBuilder();
    const eye = new MeshBuilder();
    const { laceRows, laceU0, laceU1 } = S;
    for (let r = 0; r < laceRows; r++) {
      const uA = lerp(laceU0, laceU1, r / Math.max(1, laceRows - 1));
      const uB = lerp(laceU0, laceU1, Math.min(1, (r + 0.85) / Math.max(1, laceRows - 1)));
      const dA = shape.openDelta(uA), dB = shape.openDelta(uB);
      const pR = shape.point(uA, Math.PI - dA * 1.06);
      const pL = shape.point(uA, Math.PI + dA * 1.06);
      const qR = shape.point(uB, Math.PI - dB * 1.06);
      const qL = shape.point(uB, Math.PI + dB * 1.06);
      const strand = (p, q) => {
        const dir = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
        const up = norm([0.0, 1, 0]);
        const side = norm(cross(dir, up));
        lace.tube((t) => {
          const arc = Math.sin(Math.PI * t);
          const c = add(add(p, scale([q[0] - p[0], q[1] - p[1], q[2] - p[2]], t)), [0, 0.0055 * arc, 0]);
          const rr = 0.0021 * (1 + 0.22 * arc);
          return { center: c, normal: side, binormal: up, radius: [rr, rr * 0.8] };
        }, 16, 7);
      };
      strand(pR, qL);
      strand(pL, qR);
      for (const [pt, th] of [[pR, Math.PI - dA * 1.06], [pL, Math.PI + dA * 1.06]]) {
        const n = shape.normalAt(uA, th);
        const t1 = norm(cross(n, [1, 0, 0]));
        const t2 = norm(cross(n, t1));
        const SEG = 12, R = 0.0029, r2 = 0.0015;
        const ringAt = (rad, off) => {
          const out = [];
          for (let k = 0; k < SEG; k++) {
            const a = (k / SEG) * Math.PI * 2;
            out.push(add(add(pt, add(scale(t1, Math.cos(a) * rad), scale(t2, Math.sin(a) * rad))), scale(n, off)));
          }
          return out;
        };
        const vo = ringAt(R, 0.0012).map((x) => eye.v(x, n, [0, 0]));
        const vi = ringAt(r2, 0.0018).map((x) => eye.v(x, n, [1, 1]));
        for (let k = 0; k < SEG; k++) {
          const k2 = (k + 1) % SEG;
          eye.quad(vo[k], vo[k2], vi[k2], vi[k]);
        }
        void xOf; void topY;
      }
    }
    lace.computeNormals();
    eye.computeNormals();
    parts.push({ name: 'laces', mesh: lace, material: 'laces' });
    parts.push({ name: 'eyelets', mesh: eye, material: 'eyelets' });
  }
}

// ----------------------------------------------------------------------- all
export function buildSneaker(silhouetteKey = 'runner', overrides = {}) {
  const shape = makeShape(silhouetteKey, overrides);
  const raw = [];
  addSole(raw, shape);
  addUpper(raw, shape);

  const parts = [];
  for (const piece of raw) {
    const existing = parts.find((p) => p.name === piece.name);
    if (existing && piece.merge !== false) existing.mesh.merge(piece.mesh);
    else parts.push({ name: piece.name, mesh: piece.mesh, material: piece.material });
  }

  const materials = parts.map((p) => ({
    name: p.name,
    baseColor: [1, 1, 1, 1],
    metallic: PARTS[p.material]?.metallic ?? 0,
    roughness: PARTS[p.material]?.roughness ?? 0.8,
    doubleSided: p.name === 'lining',
  }));

  return {
    parts: parts.map((p, i) => ({ ...p.mesh.toJSON(), name: p.name, material: i })),
    materials,
    meta: { silhouette: silhouetteKey, ...shape.S },
  };
}
