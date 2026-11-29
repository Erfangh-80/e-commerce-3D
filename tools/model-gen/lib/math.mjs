// Small numeric helpers for the procedural sneaker generator.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => t * t * (3 - 2 * t);

/**
 * Piecewise interpolation over keyframes [[u, value], ...] (u ascending, 0..1).
 * Uses monotone cubic (Catmull-Rom clamped) so profiles stay smooth and do not
 * overshoot into negative widths.
 */
export function profile(keys) {
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => k[1]);
  const n = keys.length;

  return (u) => {
    u = clamp(u, xs[0], xs[n - 1]);
    let i = 0;
    while (i < n - 2 && u > xs[i + 1]) i++;
    const u0 = xs[i], u1 = xs[i + 1], t = (u - u0) / (u1 - u0 || 1);

    const y0 = ys[i], y1 = ys[i + 1];
    const ym = ys[Math.max(0, i - 1)], yp = ys[Math.min(n - 1, i + 2)];

    // tangents (Catmull-Rom, scaled to segment)
    const m0 = ((y1 - ym) / Math.max(1e-6, xs[i + 1] - xs[Math.max(0, i - 1)])) * (u1 - u0);
    const m1 = ((yp - y0) / Math.max(1e-6, xs[Math.min(n - 1, i + 2)] - xs[i])) * (u1 - u0);

    const t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return h00 * y0 + h10 * m0 + h01 * y1 + h11 * m1;
  };
}

export function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
export function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
export function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
export function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
export function norm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
export function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
