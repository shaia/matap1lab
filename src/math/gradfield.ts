/**
 * MODEL SPECIFICATION: the gradient ∇f of a function of two variables (steepest ascent, ⟂ the level curve) and of a
 * function of three variables (∇F ⟂ the level surface, the tangent plane) (lesson 10.4).
 *
 * Models:        GD, a registry of plane presets f(x, y) with EXACT closed-form partials f_x, f_y; LS, a registry of level
 *                surfaces F(x, y, z) = c with EXACT closed-form F_x, F_y, F_z and an exact parametrisation of the surface
 *                (θ the angle about the z axis, h = z).
 * Equations:     the rate of change of f at a in the direction of the unit vector û = (cos α, sin α) is
 *                    D_û f(a) = ∇f(a)·û = |∇f(a)| cos(α − α_∇)
 *                (α_∇ the direction of ∇f), so it is largest (= |∇f|) along ∇f, smallest (= −|∇f|) along −∇f and 0 along
 *                the two directions ⟂ ∇f, which are the tangent directions of the level curve through a (f is constant
 *                along it, so its rate along the tangent is 0). A level surface F = c has the normal ∇F at each of its
 *                points where ∇F ≠ 0, and there the tangent plane is F_x(x − x₀) + F_y(y − y₀) + F_z(z − z₀) = 0, that is
 *                    F_x x + F_y y + F_z z = F_x x₀ + F_y y₀ + F_z z₀.
 *                The surfaces: sphere x² + y² + z² = 9, ellipsoid x² + 2y² + 3z² = 6 and the family x² + y² − z² = a
 *                (one sheet for a > 0, the cone for a = 0, two sheets for a < 0). At the vertex of the cone (0, 0, 0)
 *                ∇F = 0 and there is no tangent plane.
 * Probes:        steepestPath(id, start, ds, n) integrates "step by ds along ∇f/|∇f|" numerically (the midpoint rule): a
 *                numerical probe of the curve of steepest ascent, never a proof. It stops at a point where |∇f| < 10⁻⁹ and
 *                at the window's edge.
 * Ignored:       second derivatives; rounding beyond double precision; the level curve itself is drawn by the island with
 *                marching squares (src/sims/core/contour.ts), a drawing probe.
 * Valid when:    the points are finite; hyper's h must avoid the gap |h| < √(−a) when a < 0 (param returns null there).
 *
 * Drives the figure GradLab (src/sims/GradLab.tsx).
 */

import type { Vec3 } from './vec';

export type GdId = 'ellip' | 'hill' | 'xy' | 'xexp' | 'wave';
export const GD_IDS: readonly GdId[] = ['ellip', 'hill', 'xy', 'xexp', 'wave'];
export type Pt = readonly [number, number];

export interface GdPreset {
  readonly id: GdId;
  /** f(x, y) = … as TeX */
  readonly tex: string;
  /** the formula as plain text */
  readonly formula: string;
  /** a Hebrew name */
  readonly text: string;
  readonly f: (x: number, y: number) => number;
  readonly fx: (x: number, y: number) => number;
  readonly fy: (x: number, y: number) => number;
  /** the plot window (equal scales are applied by the figure) */
  readonly window: { readonly x: readonly [number, number]; readonly y: readonly [number, number] };
  readonly a0: Pt;
  /** the spacing of the drawn level curves: f = k·levelStep */
  readonly levelStep: number;
  /** plane units of arrow per unit of gradient, for the single arrow of `steep` (fixed per preset, printed) */
  readonly gradScale: number;
}

export const GD: Record<GdId, GdPreset> = {
  ellip: {
    id: 'ellip',
    tex: 'f(x,y)=x^2+2y^2',
    formula: 'x² + 2y²',
    text: 'אליפסות',
    f: (x, y) => x * x + 2 * y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => 4 * y,
    window: { x: [-3, 3], y: [-2.5, 2.5] },
    a0: [2, 1],
    levelStep: 3,
    gradScale: 0.3,
  },
  hill: {
    id: 'hill',
    tex: 'f(x,y)=9-x^2-2y^2',
    formula: '9 − x² − 2y²',
    text: 'גבעה',
    f: (x, y) => 9 - x * x - 2 * y * y,
    fx: (x) => -2 * x,
    fy: (_x, y) => -4 * y,
    window: { x: [-3.5, 3.5], y: [-2.5, 2.5] },
    a0: [2, 1],
    levelStep: 3,
    gradScale: 0.25,
  },
  xy: {
    id: 'xy',
    tex: 'f(x,y)=xy',
    formula: 'xy',
    text: 'אוכף',
    f: (x, y) => x * y,
    fx: (_x, y) => y,
    fy: (x) => x,
    window: { x: [-3, 3], y: [-3, 3] },
    a0: [2, 1],
    levelStep: 2,
    gradScale: 0.6,
  },
  xexp: {
    id: 'xexp',
    tex: 'f(x,y)=xe^{y}',
    formula: 'x·eʸ',
    text: 'מעריכית',
    f: (x, y) => x * Math.exp(y),
    fx: (_x, y) => Math.exp(y),
    fy: (x, y) => x * Math.exp(y),
    window: { x: [-3, 3], y: [-2.5, 1.5] },
    a0: [2, 0],
    levelStep: 2,
    gradScale: 0.6,
  },
  wave: {
    id: 'wave',
    tex: 'f(x,y)=y-\\sin x',
    formula: 'y − sin x',
    text: 'גל',
    f: (x, y) => y - Math.sin(x),
    fx: (x) => -Math.cos(x),
    fy: () => 1,
    window: { x: [-6.5, 6.5], y: [-3.5, 3.5] },
    a0: [0, 0],
    levelStep: 1,
    gradScale: 0.8,
  },
};

export const isGdId = (x: unknown): x is GdId => typeof x === 'string' && (GD_IDS as readonly string[]).includes(x);

/** ∇f(x, y) */
export const grad = (id: GdId, x: number, y: number): Pt => [GD[id].fx(x, y), GD[id].fy(x, y)];
export const gradLen = (id: GdId, x: number, y: number): number => Math.hypot(GD[id].fx(x, y), GD[id].fy(x, y));

/** the direction of ∇f in degrees, 0 ≤ α < 360 (null where ∇f = 0) */
export function gradAngle(id: GdId, a: Pt): number | null {
  const [gx, gy] = grad(id, a[0], a[1]);
  if (Math.hypot(gx, gy) < 1e-12) return null;
  return (((Math.atan2(gy, gx) * 180) / Math.PI) % 360 + 360) % 360;
}

/** D_û f(a) = ∇f(a)·û for û = (cos deg, sin deg) */
export function rate(id: GdId, a: Pt, deg: number): number {
  const [gx, gy] = grad(id, a[0], a[1]);
  const al = (deg * Math.PI) / 180;
  return gx * Math.cos(al) + gy * Math.sin(al);
}

/** the angle in degrees, 0 … 180, between û(deg) and ∇f(a); null where ∇f = 0 */
export function angleToGrad(id: GdId, a: Pt, deg: number): number | null {
  const g = gradAngle(id, a);
  if (g === null) return null;
  const d = Math.abs((((deg - g) % 360) + 540) % 360 - 180);
  return d;
}

/** the band of the level curves a point lies in: floor(f / levelStep) */
export const levelBand = (id: GdId, x: number, y: number): number => Math.floor(GD[id].f(x, y) / GD[id].levelStep + 1e-9);

/** the 9 × 9 grid of gradient arrows of `field`: cell centres of the window, with one scale factor per preset */
export function fieldGrid(id: GdId, n = 9): { points: { x: number; y: number; gx: number; gy: number }[]; scale: number } {
  const p = GD[id];
  const W = p.window.x[1] - p.window.x[0];
  const H = p.window.y[1] - p.window.y[0];
  const pts: { x: number; y: number; gx: number; gy: number }[] = [];
  let gmax = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = p.window.x[0] + ((i + 0.5) * W) / n;
      const y = p.window.y[0] + ((j + 0.5) * H) / n;
      const [gx, gy] = grad(id, x, y);
      gmax = Math.max(gmax, Math.hypot(gx, gy));
      pts.push({ x, y, gx, gy });
    }
  }
  const cell = Math.min(W, H) / n;
  return { points: pts, scale: gmax > 0 ? (0.85 * cell) / gmax : 1 };
}

/** the curve of steepest ascent from `start`: n steps of length ds along ∇f/|∇f| (midpoint rule); a numerical probe */
export function steepestPath(id: GdId, start: Pt, ds: number, n: number): Pt[] {
  const w = GD[id].window;
  const inside = (q: Pt) => q[0] >= w.x[0] && q[0] <= w.x[1] && q[1] >= w.y[0] && q[1] <= w.y[1];
  const out: Pt[] = [start];
  let p = start;
  for (let i = 0; i < n; i++) {
    const [gx, gy] = grad(id, p[0], p[1]);
    const m = Math.hypot(gx, gy);
    if (m < 1e-9) break;
    const mid: Pt = [p[0] + (0.5 * ds * gx) / m, p[1] + (0.5 * ds * gy) / m];
    const [hx, hy] = grad(id, mid[0], mid[1]);
    const m2 = Math.hypot(hx, hy);
    if (m2 < 1e-9) break;
    p = [p[0] + (ds * hx) / m2, p[1] + (ds * hy) / m2];
    out.push(p);
    if (!inside(p)) break;
  }
  return out;
}

/* ---------------------------------------------------------------- level surfaces */

export type LsId = 'sphere' | 'ellipsoid' | 'hyper';
export const LS_IDS: readonly LsId[] = ['sphere', 'ellipsoid', 'hyper'];

export interface LevelSurface {
  readonly id: LsId;
  /** the equation F = c as TeX / plain text (the plain text has the value of a for hyper) */
  readonly tex: string;
  readonly text: string;
  readonly F: (x: number, y: number, z: number) => number;
  readonly Fx: (x: number, y: number, z: number) => number;
  readonly Fy: (x: number, y: number, z: number) => number;
  readonly Fz: (x: number, y: number, z: number) => number;
  readonly c: number;
  /** the point of the surface at angle θ (radians) about the z axis and height h = z; null where h is not on the surface */
  readonly param: (theta: number, h: number) => Vec3 | null;
  readonly hRange: readonly [number, number];
  /** the excluded open interval of h (two sheets), or null */
  readonly hGap: readonly [number, number] | null;
}

const num = (x: number) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(x)).replace('-', '−');

/** the level surface; `a` is the value of the family x² + y² − z² = a (ignored by the others) */
export function levelSurface(id: LsId, a = 1): LevelSurface {
  if (id === 'sphere') {
    return {
      id,
      tex: 'x^2+y^2+z^2=9',
      text: 'x² + y² + z² = 9',
      F: (x, y, z) => x * x + y * y + z * z,
      Fx: (x) => 2 * x,
      Fy: (_x, y) => 2 * y,
      Fz: (_x, _y, z) => 2 * z,
      c: 9,
      param: (th, h) => (Math.abs(h) > 3 + 1e-12 ? null : [Math.sqrt(Math.max(0, 9 - h * h)) * Math.cos(th), Math.sqrt(Math.max(0, 9 - h * h)) * Math.sin(th), h]),
      hRange: [-3, 3],
      hGap: null,
    };
  }
  if (id === 'ellipsoid') {
    const hm = Math.sqrt(2);
    return {
      id,
      tex: 'x^2+2y^2+3z^2=6',
      text: 'x² + 2y² + 3z² = 6',
      F: (x, y, z) => x * x + 2 * y * y + 3 * z * z,
      Fx: (x) => 2 * x,
      Fy: (_x, y) => 4 * y,
      Fz: (_x, _y, z) => 6 * z,
      c: 6,
      param: (th, h) => (Math.abs(h) > hm + 1e-12 ? null : [Math.sqrt(Math.max(0, 6 - 3 * h * h)) * Math.cos(th), Math.sqrt(Math.max(0, (6 - 3 * h * h) / 2)) * Math.sin(th), h]),
      hRange: [-hm, hm],
      hGap: null,
    };
  }
  const gap = a < 0 ? Math.sqrt(-a) : 0;
  return {
    id: 'hyper',
    tex: `x^2+y^2-z^2=${num(a)}`,
    text: `x² + y² − z² = ${num(a)}`,
    F: (x, y, z) => x * x + y * y - z * z,
    Fx: (x) => 2 * x,
    Fy: (_x, y) => 2 * y,
    Fz: (_x, _y, z) => -2 * z,
    c: a,
    param: (th, h) => {
      const q = a + h * h;
      if (q < -1e-12) return null;
      const r = Math.sqrt(Math.max(0, q));
      return [r * Math.cos(th), r * Math.sin(th), h];
    },
    hRange: [-2.5, 2.5],
    hGap: a < 0 ? [-gap, gap] : null,
  };
}

export const LS: Record<LsId, LevelSurface> = { sphere: levelSurface('sphere'), ellipsoid: levelSurface('ellipsoid'), hyper: levelSurface('hyper', 1) };
export const isLsId = (x: unknown): x is LsId => typeof x === 'string' && (LS_IDS as readonly string[]).includes(x);
export const A_MIN = -2;
export const A_MAX = 2;
export const A_STEP = 0.5;

export type HyperKind = 'one' | 'cone' | 'two';
export const hyperKind = (a: number): HyperKind => (Math.abs(a) < 1e-9 ? 'cone' : a > 0 ? 'one' : 'two');
export const HYPER_KIND_HE: Record<HyperKind, string> = { one: 'חד-יריעתי', cone: 'חרוט', two: 'דו-יריעתי' };

/** move h out of the excluded gap (to the nearer edge; h = 0 goes to the positive edge) and into the range */
export function clampH(s: LevelSurface, h: number): number {
  let v = Math.max(s.hRange[0], Math.min(s.hRange[1], h));
  if (s.hGap && v > s.hGap[0] && v < s.hGap[1]) v = v < 0 ? s.hGap[0] : s.hGap[1];
  return v;
}

/** ∇F at the point param(θ, h); null where h is not on the surface */
export function surfaceGrad(id: LsId, theta: number, h: number, a = 1): Vec3 | null {
  const s = levelSurface(id, a);
  const P = s.param(theta, h);
  if (!P) return null;
  return [s.Fx(P[0], P[1], P[2]), s.Fy(P[0], P[1], P[2]), s.Fz(P[0], P[1], P[2])];
}

const fmtCoef = (x: number) => {
  const r = Math.abs(x) < 5e-4 ? 0 : x;
  return String(Number(r.toFixed(3))).replace('-', '−');
};

/**
 * The tangent plane at `point` of the level surface, F_x x + F_y y + F_z z = d, as plain text with U+2212 minus
 * ("2x + 4y − 6z = 12"); the numbers are the exact gradient at the point (exact when the point is). null where ∇F = 0.
 */
export function tangentPlaneTex(id: LsId, point: Vec3, a = 1): string | null {
  const s = levelSurface(id, a);
  const n: Vec3 = [s.Fx(...point), s.Fy(...point), s.Fz(...point)];
  if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return null;
  const d = n[0] * point[0] + n[1] * point[1] + n[2] * point[2];
  const names = ['x', 'y', 'z'];
  let out = '';
  n.forEach((c, i) => {
    if (Math.abs(c) < 5e-4) return;
    const mag = Math.abs(c);
    const body = Math.abs(mag - 1) < 5e-4 ? names[i] : `${fmtCoef(mag)}${names[i]}`;
    out += out === '' ? `${c < 0 ? '−' : ''}${body}` : ` ${c < 0 ? '−' : '+'} ${body}`;
  });
  return `${out} = ${fmtCoef(d)}`;
}
