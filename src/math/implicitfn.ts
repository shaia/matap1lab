/**
 * MODEL SPECIFICATION
 *
 * System:        Implicit functions (lesson 10.6). (1) A plane curve F(x, y) = 0 (registry IC), each with a stored
 *                parametrisation r(t) for drawing and tracing: near a point where F_y ≠ 0 the curve is the graph of a
 *                function y = y(x) with slope dy/dx = −F_x/F_y (`slope`); where F_y = 0 the curve may have a vertical tangent
 *                (then x = x(y) works if F_x ≠ 0, slope dx/dy = −F_y/F_x) or cross itself (F_x = F_y = 0). `isGraphNear` asks
 *                whether the piece of the curve inside a box about r(t) crosses every vertical line (or, with swap, every
 *                horizontal line) at most once: a PROBE computed from a dense sampling of the parametrisation, not a proof.
 *                (2) A surface F(x, y, z) = 0 (registry ISF) with a (θ, h) parametrisation: near a point where F_z ≠ 0 it is
 *                the graph z = z(x, y) with z_x = −F_x/F_z and z_y = −F_y/F_z (`zPartials`); `surfaceHeight` solves F = 0 for
 *                z by Newton's method from the point's own z. The core of ImplicitFnLab. IEEE double precision.
 * Dynamics:      none.
 * Boundary:      F, F_x, F_y (F_z) and the parametrisations are STORED closed forms; the special points of each curve
 *                (F_y = 0) are stored with their exact coordinates (the folium's and the lemniscate's computed with sympy,
 *                2026-11-29). The numerical parts are `isGraphNear`, `curveInBox` and `surfaceHeight` (probes).
 * Ignored:       exact arithmetic; branches of the folium outside the stored parameter range.
 * Valid when:    t in the preset's range. `slope` is defined where |F_y| ≥ 1e-9.
 * Failure modes: `slope` and `zPartials` return null where the denominator is 0; `isGraphNear` samples the curve: a box
 *                smaller than the sample spacing (about range/4000, plus a dense run near t) may miss a fold; `surfaceHeight`
 *                returns NaN where Newton does not converge or the point has no height (a disc that leaves the surface).
 */

import type { Vec2, Vec3 } from './vec';

export type { Vec2, Vec3 };

export type IcId = 'circle' | 'folium' | 'lemniscate' | 'sideparab' | 'cubic';
export type IsfId = 'sphere' | 'ellipsoid' | 'cone';

export interface Special {
  /** the parameter(s) of the point on the stored parametrisation */
  t: number;
  /** vertical tangent (F_y = 0, F_x ≠ 0), or a crossing of the curve with itself (F_x = F_y = 0) */
  kind: 'vertical' | 'cross';
  /** the exact point, plain text */
  ptext: string;
  x: number;
  y: number;
}

export interface IcPreset {
  /** F(x, y) = 0 in TeX */
  tex: string;
  /** the same in plain text */
  text: string;
  F: (x: number, y: number) => number;
  Fx: (x: number, y: number) => number;
  Fy: (x: number, y: number) => number;
  r: (t: number) => Vec2;
  range: [number, number];
  t0: number;
  /** a window the curve fits in (the figure keeps equal scales) */
  window: { x: [number, number]; y: [number, number] };
  special: Special[];
  /**
   * further parameter ranges of the SAME curve outside `range`, sampled geometrically in |t| (from the first end to the
   * second): the probe and the drawing of the curve use them so that a branch that reaches a point only as t → ±∞ is not
   * missed (the folium's second branch through the origin). Not played and not reachable by the point.
   */
  extra?: [number, number][];
  /** the seconds one play loop takes */
  seconds: number;
}

const TAU = 2 * Math.PI;
const CBRT2 = Math.cbrt(2);
const CBRT4 = Math.cbrt(4);

export const IC: Record<IcId, IcPreset> = {
  circle: {
    tex: 'x^2+y^2-4=0',
    text: 'x² + y² − 4 = 0',
    F: (x, y) => x * x + y * y - 4,
    Fx: (x) => 2 * x,
    Fy: (_x, y) => 2 * y,
    r: (t) => [2 * Math.cos(t), 2 * Math.sin(t)],
    range: [0, TAU],
    t0: 1,
    window: { x: [-3, 3], y: [-3, 3] },
    special: [
      { t: 0, kind: 'vertical', ptext: '(2, 0)', x: 2, y: 0 },
      { t: Math.PI, kind: 'vertical', ptext: '(−2, 0)', x: -2, y: 0 },
      { t: TAU, kind: 'vertical', ptext: '(2, 0)', x: 2, y: 0 },
    ],
    seconds: 8,
  },
  folium: {
    tex: 'x^3+y^3-6xy=0',
    text: 'x³ + y³ − 6xy = 0',
    F: (x, y) => x * x * x + y * y * y - 6 * x * y,
    Fx: (x, y) => 3 * x * x - 6 * y,
    Fy: (x, y) => 3 * y * y - 6 * x,
    r: (t) => {
      const d = 1 + t * t * t;
      return [(6 * t) / d, (6 * t * t) / d];
    },
    range: [-0.6, 12],
    t0: 0.7,
    window: { x: [-4, 5], y: [-4, 5] },
    special: [
      { t: 0, kind: 'cross', ptext: '(0, 0)', x: 0, y: 0 },
      { t: Math.pow(2, -1 / 3), kind: 'vertical', ptext: '(2∛4, 2∛2)', x: 2 * CBRT4, y: 2 * CBRT2 },
    ],
    // the branch x = y²/6 through the origin is t → +∞ (y > 0) and t → −∞ (y < 0)
    extra: [
      [12, 3000],
      [-3000, -1.5],
    ],
    seconds: 10,
  },
  lemniscate: {
    tex: '(x^2+y^2)^2-2(x^2-y^2)=0',
    text: '(x² + y²)² − 2(x² − y²) = 0',
    F: (x, y) => (x * x + y * y) ** 2 - 2 * (x * x - y * y),
    Fx: (x, y) => 4 * x * (x * x + y * y - 1),
    Fy: (x, y) => 4 * y * (x * x + y * y + 1),
    r: (t) => {
      const d = 1 + Math.sin(t) ** 2;
      return [(Math.SQRT2 * Math.cos(t)) / d, (Math.SQRT2 * Math.sin(t) * Math.cos(t)) / d];
    },
    range: [0, TAU],
    t0: 0.6,
    window: { x: [-2, 2], y: [-1.2, 1.2] },
    special: [
      { t: 0, kind: 'vertical', ptext: '(√2, 0)', x: Math.SQRT2, y: 0 },
      { t: Math.PI / 2, kind: 'cross', ptext: '(0, 0)', x: 0, y: 0 },
      { t: Math.PI, kind: 'vertical', ptext: '(−√2, 0)', x: -Math.SQRT2, y: 0 },
      { t: (3 * Math.PI) / 2, kind: 'cross', ptext: '(0, 0)', x: 0, y: 0 },
      { t: TAU, kind: 'vertical', ptext: '(√2, 0)', x: Math.SQRT2, y: 0 },
    ],
    seconds: 10,
  },
  sideparab: {
    tex: 'y^2-x=0',
    text: 'y² − x = 0',
    F: (x, y) => y * y - x,
    Fx: () => -1,
    Fy: (_x, y) => 2 * y,
    r: (t) => [t * t, t],
    range: [-2, 2],
    t0: 1,
    window: { x: [-0.5, 4.5], y: [-2.5, 2.5] },
    special: [{ t: 0, kind: 'vertical', ptext: '(0, 0)', x: 0, y: 0 }],
    seconds: 6,
  },
  cubic: {
    tex: 'y^3+y-x=0',
    text: 'y³ + y − x = 0',
    F: (x, y) => y * y * y + y - x,
    Fx: () => -1,
    Fy: (_x, y) => 3 * y * y + 1,
    r: (t) => [t * t * t + t, t],
    range: [-1.5, 1.5],
    t0: 0.8,
    window: { x: [-5, 5], y: [-2.5, 2.5] },
    special: [],
    seconds: 6,
  },
};
export const IC_IDS = Object.keys(IC) as IcId[];
export const isIcId = (s: unknown): s is IcId => typeof s === 'string' && s in IC;

/** the slope dy/dx = −F_x/F_y of the level curve, or null where F_y = 0 */
export function slope(id: IcId, x: number, y: number): number | null {
  const fy = IC[id].Fy(x, y);
  if (Math.abs(fy) < 1e-9) return null;
  return -IC[id].Fx(x, y) / fy;
}

/** the slope dx/dy = −F_y/F_x of the level curve read as x = x(y), or null where F_x = 0 */
export function slopeSwap(id: IcId, x: number, y: number): number | null {
  const fx = IC[id].Fx(x, y);
  if (Math.abs(fx) < 1e-9) return null;
  return -IC[id].Fy(x, y) / fx;
}

/** the special point (a stored one) whose parameter is within `tol` of t, or null */
export function specialNear(id: IcId, t: number, tol: number): Special | null {
  for (const s of IC[id].special) if (Math.abs(s.t - t) <= tol + 1e-9) return s;
  return null;
}

/* ---------------------------------------------------------------- the box probe */

const N_UNIFORM = 4000;
const N_LOCAL = 800;
const N_EXTRA = 600;

/** the parameters of one run: from a to b in n + 1 steps, geometric in |t| when `geo` */
function geoRange(a: number, b: number, n: number): number[] {
  const sg = a < 0 ? -1 : 1;
  const lo = Math.abs(a);
  const hi = Math.abs(b);
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(sg * lo * (hi / lo) ** (i / n));
  return sg < 0 ? out.reverse() : out;
}

/** The sample parameters of the whole curve in runs that are not joined to each other: the preset's range (uniform, plus a
 * fine run around t so a small box is resolved) and its `extra` ranges. */
export function sampleSets(id: IcId, t: number, w: number, fine = true): number[][] {
  const [t0, t1] = IC[id].range;
  const ts: number[] = [];
  for (let i = 0; i <= N_UNIFORM; i++) ts.push(t0 + ((t1 - t0) * i) / N_UNIFORM);
  if (fine) {
    // the parameter distance that moves the point by about 3w: |r′| by a difference, bounded below
    const h = 1e-4;
    const a = IC[id].r(Math.max(t0, t - h));
    const b = IC[id].r(Math.min(t1, t + h));
    const sp = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]) / (Math.min(t1, t + h) - Math.max(t0, t - h)), 1e-3);
    const s = Math.min((t1 - t0) / 2, (3 * w) / sp);
    const lo = Math.max(t0, t - s);
    const hi = Math.min(t1, t + s);
    for (let i = 0; i <= N_LOCAL; i++) ts.push(lo + ((hi - lo) * i) / N_LOCAL);
    ts.push(t);
  }
  ts.sort((p, q) => p - q);
  const main = ts.filter((u, i) => i === 0 || u - ts[i - 1] > 1e-12);
  return [main, ...(IC[id].extra ?? []).map(([a, b]) => geoRange(a, b, N_EXTRA))];
}

/** the part of the segment a–b inside the box [x0 ± w] × [y0 ± w] (Liang–Barsky), or null */
function clipSeg(a: Vec2, b: Vec2, cx: number, cy: number, w: number): [Vec2, Vec2] | null {
  let u0 = 0;
  let u1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const test = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > u1) return false;
      if (r > u0) u0 = r;
    } else {
      if (r < u0) return false;
      if (r < u1) u1 = r;
    }
    return true;
  };
  if (!test(-dx, a[0] - (cx - w)) || !test(dx, cx + w - a[0]) || !test(-dy, a[1] - (cy - w)) || !test(dy, cy + w - a[1])) return null;
  return [
    [a[0] + u0 * dx, a[1] + u0 * dy],
    [a[0] + u1 * dx, a[1] + u1 * dy],
  ];
}

/**
 * The pieces of the curve inside the box of half-width w about r(t), as polylines (consecutive clipped segments are joined).
 * A probe: the parametrisation is sampled, not solved.
 */
export function curveInBox(id: IcId, t: number, w: number): Vec2[][] {
  const c = IC[id].r(t);
  const runs: Vec2[][] = [];
  const same = (p: Vec2, q: Vec2) => Math.abs(p[0] - q[0]) < 1e-12 && Math.abs(p[1] - q[1]) < 1e-12;
  for (const ts of sampleSets(id, t, w)) {
    const pts = ts.map((u) => IC[id].r(u));
    let cur: Vec2[] = [];
    for (let i = 1; i < pts.length; i++) {
      const cl = clipSeg(pts[i - 1], pts[i], c[0], c[1], w);
      if (!cl) {
        if (cur.length > 1) runs.push(cur);
        cur = [];
        continue;
      }
      if (cur.length && same(cur[cur.length - 1], cl[0])) cur.push(cl[1]);
      else {
        if (cur.length > 1) runs.push(cur);
        cur = [cl[0], cl[1]];
      }
    }
    if (cur.length > 1) runs.push(cur);
  }
  return runs;
}

interface Seg {
  lo: number;
  hi: number;
  a: Vec2;
  b: Vec2;
}

const swapXY = (p: Vec2): Vec2 => [p[1], p[0]];

/** the segments of the runs, with x (or y when swap) as the horizontal coordinate */
function segsOf(runs: Vec2[][], swap: boolean): Seg[] {
  const out: Seg[] = [];
  for (const run of runs) {
    for (let i = 1; i < run.length; i++) {
      const a = swap ? swapXY(run[i - 1]) : run[i - 1];
      const b = swap ? swapXY(run[i]) : run[i];
      if (Math.abs(a[0] - b[0]) < 1e-12 && Math.abs(a[1] - b[1]) < 1e-12) continue;
      out.push({ lo: Math.min(a[0], b[0]), hi: Math.max(a[0], b[0]), a, b });
    }
  }
  return out;
}

const yAt = (s: Seg, x: number): number => {
  const dx = s.b[0] - s.a[0];
  if (Math.abs(dx) < 1e-14) return s.a[1];
  return s.a[1] + ((s.b[1] - s.a[1]) * (x - s.a[0])) / dx;
};

export interface GraphProbe {
  /** true when every vertical line (horizontal with swap) meets the piece at most once */
  isGraph: boolean;
  /** when not: two points of the piece on one vertical line (a horizontal one with swap), in the plane's own coordinates */
  pair: [Vec2, Vec2] | null;
}

/**
 * Is the curve inside the box about r(t) the graph of a function of x (of y with swap)? Computed from the sampled
 * parametrisation: sort the segments by their left end; an overlap of two x-intervals of positive length, or a vertical
 * segment, means one vertical line meets the piece twice. A PROBE, labelled so in the figure's caption.
 */
export function probeBox(id: IcId, t: number, w: number, swap = false): GraphProbe {
  const tol = 1e-9 * Math.max(1, w);
  const runs = curveInBox(id, t, w);
  const segs = segsOf(runs, swap);
  const back = (p: Vec2): Vec2 => (swap ? swapXY(p) : p);
  for (const s of segs) {
    if (s.hi - s.lo < tol && Math.abs(s.b[1] - s.a[1]) > 1e-6 * w) {
      const x = (s.a[0] + s.b[0]) / 2;
      return { isGraph: false, pair: [back([x, s.a[1]]), back([x, s.b[1]])] };
    }
  }
  segs.sort((p, q) => p.lo - q.lo);
  let best: Seg | null = null;
  for (const s of segs) {
    if (best && s.lo < best.hi - tol) {
      const hi = Math.min(best.hi, s.hi);
      for (const f of [0.5, 0.25, 0.75]) {
        const x = s.lo + (hi - s.lo) * f;
        const y1 = yAt(best, x);
        const y2 = yAt(s, x);
        if (Math.abs(y1 - y2) > 1e-6 * w) return { isGraph: false, pair: [back([x, y1]), back([x, y2])] };
      }
      // the two pieces touch at a crossing: still not a graph near it, but no clean pair here
      return { isGraph: false, pair: null };
    }
    if (!best || s.hi > best.hi) best = s;
  }
  return { isGraph: true, pair: null };
}

/** Is the piece of the curve inside the box of half-width w about r(t) the graph of a function (a probe)? */
export function isGraphNear(id: IcId, t: number, w: number, swap = false): boolean {
  return probeBox(id, t, w, swap).isGraph;
}

/* ---------------------------------------------------------------- surfaces */

export interface IsfPreset {
  /** F(x, y, z) = 0 in TeX */
  tex: string;
  text: string;
  /** the Hebrew name */
  name: string;
  F: (x: number, y: number, z: number) => number;
  Fx: (x: number, y: number, z: number) => number;
  Fy: (x: number, y: number, z: number) => number;
  Fz: (x: number, y: number, z: number) => number;
  /** the point at angle θ about the z axis and height h */
  param: (theta: number, h: number) => Vec3;
  hRange: [number, number];
  /** the view radius that holds the surface */
  extent: number;
}

export const ISF: Record<IsfId, IsfPreset> = {
  sphere: {
    tex: 'x^2+y^2+z^2-4=0',
    text: 'x² + y² + z² − 4 = 0',
    name: 'ספירה',
    F: (x, y, z) => x * x + y * y + z * z - 4,
    Fx: (x) => 2 * x,
    Fy: (_x, y) => 2 * y,
    Fz: (_x, _y, z) => 2 * z,
    param: (th, h) => {
      const q = Math.sqrt(Math.max(0, 4 - h * h));
      return [q * Math.cos(th), q * Math.sin(th), h];
    },
    hRange: [-2, 2],
    extent: 2,
  },
  ellipsoid: {
    tex: 'x^2+2y^2+3z^2-6=0',
    text: 'x² + 2y² + 3z² − 6 = 0',
    name: 'אליפסואיד',
    F: (x, y, z) => x * x + 2 * y * y + 3 * z * z - 6,
    Fx: (x) => 2 * x,
    Fy: (_x, y) => 4 * y,
    Fz: (_x, _y, z) => 6 * z,
    param: (th, h) => {
      const q = Math.sqrt(Math.max(0, 6 - 3 * h * h));
      return [q * Math.cos(th), (q / Math.SQRT2) * Math.sin(th), h];
    },
    hRange: [-Math.SQRT2, Math.SQRT2],
    extent: Math.sqrt(6),
  },
  cone: {
    tex: 'x^2+y^2-z^2=0',
    text: 'x² + y² − z² = 0',
    name: 'חרוט',
    F: (x, y, z) => x * x + y * y - z * z,
    Fx: (x) => 2 * x,
    Fy: (_x, y) => 2 * y,
    Fz: (_x, _y, z) => -2 * z,
    param: (th, h) => [Math.abs(h) * Math.cos(th), Math.abs(h) * Math.sin(th), h],
    hRange: [-2.5, 2.5],
    extent: 2.6,
  },
};
export const ISF_IDS = Object.keys(ISF) as IsfId[];
export const isIsfId = (s: unknown): s is IsfId => typeof s === 'string' && s in ISF;

/** (z_x, z_y) = (−F_x/F_z, −F_y/F_z) at a point of the surface, or null where F_z = 0 */
export function zPartials(id: IsfId, x: number, y: number, z: number): [number, number] | null {
  const S = ISF[id];
  const fz = S.Fz(x, y, z);
  if (Math.abs(fz) < 1e-9) return null;
  return [-S.Fx(x, y, z) / fz, -S.Fy(x, y, z) / fz];
}

/**
 * The z with F(x, y, z) = 0 nearest the start value z0, by Newton's method in z (a probe: NaN where F_z vanishes on the
 * way or the iteration does not converge, e.g. where the disc leaves the surface).
 */
export function surfaceHeight(id: IsfId, x: number, y: number, z0: number): number {
  const S = ISF[id];
  let z = z0;
  for (let i = 0; i < 60; i++) {
    const f = S.F(x, y, z);
    if (Math.abs(f) < 1e-13) return z;
    const d = S.Fz(x, y, z);
    if (Math.abs(d) < 1e-9) return NaN;
    const step = f / d;
    z -= step;
    if (!Number.isFinite(z) || Math.abs(z) > 1e3) return NaN;
  }
  return Math.abs(S.F(x, y, z)) < 1e-9 ? z : NaN;
}
