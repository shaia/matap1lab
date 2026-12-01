/**
 * MODEL SPECIFICATION: the change of variables in a double integral (lesson 12.6),
 *     ∬_D f(x, y) dx dy = ∬_{D*} f(x(u, v), y(u, v)) |∂(x, y)/∂(u, v)| du dv,
 * shown cell by cell: the rectangle D* = [u₀, u₁] × [v₀, v₁] of the uv-plane cut into n × n cells, each cell's exact image
 * in the xy-plane, its area against |∂(x, y)/∂(u, v)| Δu Δv, and the sum of f·|J| Δu Δv over the cells.
 *
 * Models:        CV, a registry of one-to-one maps (x, y) = (x(u, v), y(u, v)) of a rectangle D* onto a region D, each with
 *                STORED closed forms (TeX for the figure's readouts, plain text for its live line and fallback, and a
 *                function): the map and its inverse (u, v) in x, y; J = ∂(x, y)/∂(u, v) in u, v; Jinv = ∂(u, v)/∂(x, y) in
 *                x, y; D* (TeX and numbers); the description of D in x, y; the integrand f(x, y); the transformed integrand
 *                f(x(u, v), y(u, v))·|J| in u, v; the exact value of ∬_D f dA (TeX and number):
 *                    rotated        x = (u + v)/2, y = (u − v)/2        J = −1/2     D* = [0, 2]²          f = x² − y²   2
 *                    parallelogram  x = (u + v)/3, y = (2v − u)/3       J = 1/3      D* = [0, 3]²          f = x         3
 *                    hyperbola      x = √(v/u), y = √(uv) (the notes)   J = −1/(2u)  D* = [½, 3] × [1, 5]  f = x²y
 *                                   value (√2 − 1/√3)(10√5 − 2/5) ≈ 18.378
 *                    elliptic       x = 2u cos v, y = u sin v           J = 2u       D* = [0, 1] × [0, 2π] f = 1        2π
 *                    polar          x = u cos v, y = u sin v            J = u        D* = [1, 2] × [0, π/2] f = xy      15/8
 *                Every closed form was recomputed with sympy (screens/tools/changevar_check.py, 2026-12-01; the values also
 *                in screens/tools/ch12_presets.py): J and Jinv as determinants of the partials, J(u, v)·Jinv(x(u, v),
 *                y(u, v)) = 1, the transformed integrand, the value, and inverse ∘ map = identity.
 * Equations:     the cell (i, j) of the n × n grid (i the column along u, j the row along v, both from 0) is
 *                [u₀ + iΔu, u₀ + (i + 1)Δu] × [v₀ + jΔv, v₀ + (j + 1)Δv], Δu = (u₁ − u₀)/n, Δv = (v₁ − v₀)/n, with its
 *                midpoint (u*, v*). Near the midpoint the map is its linear approximation (10.3), so the cell's image is
 *                close to the parallelogram centred at (x(u*, v*), y(u*, v*)) and spanned by J·(Δu, 0) and J·(0, Δv), of
 *                area |∂(x, y)/∂(u, v)| Δu Δv (11.3). The change-of-variables sum is the midpoint sum
 *                    Σ_{i,j} f(x(u*, v*), y(u*, v*)) |J(u*, v*)| Δu Δv,
 *                which tends to the value with an error ∝ 1/n² (the midpoint rule); for rotated, parallelogram and elliptic
 *                the transformed integrand is bilinear in (u, v) (uv/2, (u + v)/9, 2u), so the midpoint sum is EXACT for
 *                every n. Without |J| (withJ = false) the sum is Σ f Δu Δv: the slip MC-c12-change-no-jacobian.
 * Probes:        imageArea is the shoelace area of the exact image polygon of the cell's four sides, k points per side: a
 *                numerical probe (the curved sides are sampled), never a proof; imageArea / (Δu Δv) → |J(u*, v*)| as the
 *                cell shrinks. changeSum is a numerical sum, labelled "חישוב נומרי" by the figure.
 * Ignored:       the boundary of D* where a map stops being one-to-one (elliptic and polar at u = 0, elliptic's seam
 *                v = 0 ~ 2π: a set of zero area); rounding beyond double precision.
 * Valid when:    0 ≤ i, j < n, 1 ≤ n ≤ 16 (the figure's slider; the functions accept any n ≥ 1).
 *
 * Drives the figure ChangeLab (src/sims/ChangeLab.tsx). Reuses jacobmap.ts's shoelace (its exports are unchanged).
 */

import { shoelace, type Pt, type Range } from './jacobmap';

export type { Pt, Range };
export type CvId = 'rotated' | 'parallelogram' | 'hyperbola' | 'elliptic' | 'polar';
export const CV_IDS: readonly CvId[] = ['rotated', 'parallelogram', 'hyperbola', 'elliptic', 'polar'];
export const isCvId = (x: unknown): x is CvId => typeof x === 'string' && (CV_IDS as readonly string[]).includes(x);

/** a stored closed form: TeX (rendered at build time by ChangeLab.astro), plain text and a function */
export interface Form {
  readonly tex: string;
  readonly text: string;
}
export interface Fn2 extends Form {
  readonly f: (a: number, b: number) => number;
}

export interface CvPreset {
  readonly id: CvId;
  /** the option text of the select "ההחלפה" (plain, LTR) */
  readonly option: string;
  /** the map (x, y) in u, v */
  readonly map: Form & { readonly fn: (u: number, v: number) => Pt };
  /** the inverse (u, v) in x, y; NaN outside the map's range */
  readonly inverse: Form & { readonly fn: (x: number, y: number) => Pt };
  /** J = ∂(x, y)/∂(u, v), a function of (u, v) */
  readonly J: Fn2;
  /** Jinv = ∂(u, v)/∂(x, y), a function of (x, y) */
  readonly Jinv: Fn2;
  /** D* = [u0, u1] × [v0, v1] */
  readonly box: Form & { readonly u: Range; readonly v: Range };
  /** the description of D in x, y */
  readonly D: Form;
  /** the integrand f(x, y) */
  readonly fxy: Fn2;
  /** the transformed integrand f(x(u, v), y(u, v))·|J| in u, v */
  readonly fJ: Fn2;
  /** ∬_D f dA, exact */
  readonly value: Form & { readonly v: number };
  /** the plot windows (the figure applies equal scales on both axes) */
  readonly uvWindow: { readonly x: Range; readonly y: Range };
  readonly xyWindow: { readonly x: Range; readonly y: Range };
}

const TAU = 2 * Math.PI;
const fn2 = (f: (a: number, b: number) => number, tex: string, text: string): Fn2 => ({ f, tex, text });
const wrapTau = (t: number) => (t < 0 ? t + TAU : t);

export const CV: Record<CvId, CvPreset> = {
  rotated: {
    id: 'rotated',
    option: 'u = x + y, v = x − y',
    map: { tex: 'x=\\frac{u+v}{2},\\ y=\\frac{u-v}{2}', text: 'x = (u + v)/2, y = (u − v)/2', fn: (u, v) => [(u + v) / 2, (u - v) / 2] },
    inverse: { tex: 'u=x+y,\\ v=x-y', text: 'u = x + y, v = x − y', fn: (x, y) => [x + y, x - y] },
    J: fn2(() => -0.5, '-\\frac{1}{2}', '−1/2'),
    Jinv: fn2(() => -2, '-2', '−2'),
    box: { tex: '[0,2]\\times[0,2]', text: '[0, 2] × [0, 2]', u: [0, 2], v: [0, 2] },
    D: { tex: '0\\le x+y\\le 2,\\ 0\\le x-y\\le 2', text: '0 ≤ x + y ≤ 2, 0 ≤ x − y ≤ 2' },
    fxy: fn2((x, y) => x * x - y * y, 'x^2-y^2', 'x² − y²'),
    fJ: fn2((u, v) => (u * v) / 2, '\\frac{uv}{2}', 'uv/2'),
    value: { tex: '2', text: '2', v: 2 },
    uvWindow: { x: [-0.3, 2.3], y: [-0.3, 2.3] },
    xyWindow: { x: [-0.3, 2.3], y: [-1.3, 1.3] },
  },
  parallelogram: {
    id: 'parallelogram',
    option: 'u = 2x − y, v = x + y',
    map: { tex: 'x=\\frac{u+v}{3},\\ y=\\frac{2v-u}{3}', text: 'x = (u + v)/3, y = (2v − u)/3', fn: (u, v) => [(u + v) / 3, (2 * v - u) / 3] },
    inverse: { tex: 'u=2x-y,\\ v=x+y', text: 'u = 2x − y, v = x + y', fn: (x, y) => [2 * x - y, x + y] },
    J: fn2(() => 1 / 3, '\\frac{1}{3}', '1/3'),
    Jinv: fn2(() => 3, '3', '3'),
    box: { tex: '[0,3]\\times[0,3]', text: '[0, 3] × [0, 3]', u: [0, 3], v: [0, 3] },
    D: { tex: '0\\le 2x-y\\le 3,\\ 0\\le x+y\\le 3', text: '0 ≤ 2x − y ≤ 3, 0 ≤ x + y ≤ 3' },
    fxy: fn2((x) => x, 'x', 'x'),
    fJ: fn2((u, v) => (u + v) / 9, '\\frac{u+v}{9}', '(u + v)/9'),
    value: { tex: '3', text: '3', v: 3 },
    uvWindow: { x: [-0.3, 3.3], y: [-0.3, 3.3] },
    xyWindow: { x: [-0.3, 2.3], y: [-1.3, 2.3] },
  },
  hyperbola: {
    id: 'hyperbola',
    option: 'u = y/x, v = xy',
    map: { tex: 'x=\\sqrt{v/u},\\ y=\\sqrt{uv}', text: 'x = √(v/u), y = √(uv)', fn: (u, v) => [Math.sqrt(v / u), Math.sqrt(u * v)] },
    inverse: { tex: 'u=\\frac{y}{x},\\ v=xy', text: 'u = y/x, v = xy', fn: (x, y) => (x > 0 && y > 0 ? [y / x, x * y] : [NaN, NaN]) },
    J: fn2((u) => -1 / (2 * u), '-\\frac{1}{2u}', '−1/(2u)'),
    Jinv: fn2((x, y) => (-2 * y) / x, '-\\frac{2y}{x}', '−2y/x'),
    box: { tex: '\\left[\\tfrac{1}{2},3\\right]\\times[1,5]', text: '[1/2, 3] × [1, 5]', u: [0.5, 3], v: [1, 5] },
    D: { tex: '\\frac{x}{2}\\le y\\le 3x,\\ 1\\le xy\\le 5', text: 'x/2 ≤ y ≤ 3x, 1 ≤ xy ≤ 5' },
    fxy: fn2((x, y) => x * x * y, 'x^2y', 'x²y'),
    fJ: fn2((u, v) => (v * Math.sqrt(v)) / (2 * u * Math.sqrt(u)), '\\frac{v^{3/2}}{2u^{3/2}}', 'v^(3/2) / (2u^(3/2))'),
    value: {
      tex: '\\left(\\sqrt{2}-\\frac{1}{\\sqrt{3}}\\right)\\left(10\\sqrt{5}-\\frac{2}{5}\\right)',
      text: '(√2 − 1/√3)(10√5 − 2/5)',
      v: (Math.SQRT2 - 1 / Math.sqrt(3)) * (10 * Math.sqrt(5) - 0.4),
    },
    uvWindow: { x: [0, 3.5], y: [0, 5.5] },
    xyWindow: { x: [0, 4.2], y: [0, 4.2] },
  },
  elliptic: {
    id: 'elliptic',
    option: 'x = 2u cos v, y = u sin v',
    map: { tex: 'x=2u\\cos v,\\ y=u\\sin v', text: 'x = 2u cos v, y = u sin v', fn: (u, v) => [2 * u * Math.cos(v), u * Math.sin(v)] },
    inverse: {
      tex: 'u=\\sqrt{\\frac{x^2}{4}+y^2},\\ \\tan v=\\frac{2y}{x}',
      text: 'u = √(x²/4 + y²), tan v = 2y/x',
      fn: (x, y) => [Math.hypot(x / 2, y), wrapTau(Math.atan2(y, x / 2))],
    },
    J: fn2((u) => 2 * u, '2u', '2u'),
    Jinv: fn2((x, y) => 1 / Math.sqrt(x * x + 4 * y * y), '\\frac{1}{\\sqrt{x^2+4y^2}}', '1/√(x² + 4y²)'),
    box: { tex: '[0,1]\\times[0,2\\pi]', text: '[0, 1] × [0, 2π]', u: [0, 1], v: [0, TAU] },
    D: { tex: '\\frac{x^2}{4}+y^2\\le 1', text: 'x²/4 + y² ≤ 1' },
    fxy: fn2(() => 1, '1', '1'),
    fJ: fn2((u) => 2 * u, '2u', '2u'),
    value: { tex: '2\\pi', text: '2π', v: TAU },
    uvWindow: { x: [-0.3, 1.3], y: [-0.35, 6.65] },
    xyWindow: { x: [-2.3, 2.3], y: [-1.5, 1.5] },
  },
  polar: {
    id: 'polar',
    option: 'x = u cos v, y = u sin v',
    map: { tex: 'x=u\\cos v,\\ y=u\\sin v', text: 'x = u cos v, y = u sin v', fn: (u, v) => [u * Math.cos(v), u * Math.sin(v)] },
    inverse: {
      tex: 'u=\\sqrt{x^2+y^2},\\ \\tan v=\\frac{y}{x}',
      text: 'u = √(x² + y²), tan v = y/x',
      fn: (x, y) => [Math.hypot(x, y), wrapTau(Math.atan2(y, x))],
    },
    J: fn2((u) => u, 'u', 'u'),
    Jinv: fn2((x, y) => 1 / Math.hypot(x, y), '\\frac{1}{\\sqrt{x^2+y^2}}', '1/√(x² + y²)'),
    box: { tex: '[1,2]\\times\\left[0,\\tfrac{\\pi}{2}\\right]', text: '[1, 2] × [0, π/2]', u: [1, 2], v: [0, Math.PI / 2] },
    D: { tex: '1\\le x^2+y^2\\le 4,\\ x\\ge 0,\\ y\\ge 0', text: '1 ≤ x² + y² ≤ 4, x ≥ 0, y ≥ 0' },
    fxy: fn2((x, y) => x * y, 'xy', 'xy'),
    fJ: fn2((u, v) => u * u * u * Math.cos(v) * Math.sin(v), 'u^3\\cos v\\sin v', 'u³ cos v sin v'),
    value: { tex: '\\frac{15}{8}', text: '15/8', v: 15 / 8 },
    uvWindow: { x: [-0.2, 2.3], y: [-0.2, 2.3] },
    xyWindow: { x: [-0.2, 2.3], y: [-0.2, 2.3] },
  },
};

/**
 * The full TeX strings a readout shows (each a complete formula, rendered at build time by ChangeLab.astro in KaTeX's
 * strict mode; the tests render them too).
 */
export interface CvTex {
  map: string;
  inverse: string;
  J: string;
  Jinv: string;
  box: string;
  D: string;
  fxy: string;
  fJ: string;
  value: string;
}
export const ABS_J_TEX = '\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right|';
export function cvTex(id: CvId): CvTex {
  const P = CV[id];
  return {
    map: P.map.tex,
    inverse: P.inverse.tex,
    J: `\\frac{\\partial(x,y)}{\\partial(u,v)}=${P.J.tex}`,
    Jinv: `\\frac{\\partial(u,v)}{\\partial(x,y)}=${P.Jinv.tex}`,
    box: `D^*=${P.box.tex}`,
    D: P.D.tex,
    fxy: `f(x,y)=${P.fxy.tex}`,
    fJ: `f\\bigl(x(u,v),y(u,v)\\bigr)${ABS_J_TEX}=${P.fJ.tex}`,
    value: `\\iint_D f\\,dA=${P.value.tex}${Number.isInteger(P.value.v) ? '' : `\\approx ${P.value.v.toFixed(3)}`}`,
  };
}

/* ---------------------------------------------------------------- the grid of cells */

export const N_MIN = 1;
export const N_MAX = 16;
export type Cell = readonly [number, number];

/** n rounded and clamped to the slider's range 1 … 16 */
export const fixN = (n: number): number => Math.min(N_MAX, Math.max(N_MIN, Math.round(n)));
/** a cell's indices rounded and clamped to 0 … n − 1 */
export const fixCell = (c: Cell, n: number): Cell => [Math.min(n - 1, Math.max(0, Math.round(c[0]))), Math.min(n - 1, Math.max(0, Math.round(c[1])))];
/** the cell of the n′-grid that contains the midpoint of the cell c of the n-grid (n changes, the cell stays put) */
export const rescaleCell = (c: Cell, n: number, n2: number): Cell => fixCell([Math.floor(((c[0] + 0.5) * n2) / n), Math.floor(((c[1] + 0.5) * n2) / n)], n2);

/** Δu, Δv of the n × n grid */
export function steps(id: CvId, n: number): [number, number] {
  const b = CV[id].box;
  return [(b.u[1] - b.u[0]) / n, (b.v[1] - b.v[0]) / n];
}

/** the cell (i, j) as [u0, u1, v0, v1] */
export function cellBox(id: CvId, i: number, j: number, n: number): [number, number, number, number] {
  const b = CV[id].box;
  const [du, dv] = steps(id, n);
  return [b.u[0] + i * du, b.u[0] + (i + 1) * du, b.v[0] + j * dv, b.v[0] + (j + 1) * dv];
}

/** the midpoint (u*, v*) of the cell (i, j) */
export function cellMid(id: CvId, i: number, j: number, n: number): Pt {
  const [u0, u1, v0, v1] = cellBox(id, i, j, n);
  return [(u0 + u1) / 2, (v0 + v1) / 2];
}

/**
 * The exact image of the boundary of [u0, u1] × [v0, v1], walked counter-clockwise in the uv-plane (v = v0 forward,
 * u = u1 up, v = v1 back, u = u0 down), k points per side (4k points; a map with J < 0 walks its image clockwise).
 */
export function boxImage(id: CvId, u0: number, u1: number, v0: number, v1: number, k = 24): Pt[] {
  const F = CV[id].map.fn;
  const out: Pt[] = [];
  for (let t = 0; t < k; t++) out.push(F(u0 + ((u1 - u0) * t) / k, v0));
  for (let t = 0; t < k; t++) out.push(F(u1, v0 + ((v1 - v0) * t) / k));
  for (let t = 0; t < k; t++) out.push(F(u1 - ((u1 - u0) * t) / k, v1));
  for (let t = 0; t < k; t++) out.push(F(u0, v1 - ((v1 - v0) * t) / k));
  return out;
}

/** the exact image polygon of the cell (i, j) of the n × n grid, k points per side */
export function cellImage(id: CvId, i: number, j: number, n: number, k = 24): Pt[] {
  const [u0, u1, v0, v1] = cellBox(id, i, j, n);
  return boxImage(id, u0, u1, v0, v1, k);
}

/** the shoelace area of the cell's image polygon (a numerical probe) */
export const imageArea = (id: CvId, i: number, j: number, n: number, k = 64): number => Math.abs(shoelace(cellImage(id, i, j, n, k)));

/** the boundary of D: the image of the boundary of D* (k points per side) */
export const regionImage = (id: CvId, k = 160): Pt[] => {
  const b = CV[id].box;
  return boxImage(id, b.u[0], b.u[1], b.v[0], b.v[1], k);
};

/** J = ∂(x, y)/∂(u, v) at (u, v), from its stored closed form */
export const jAt = (id: CvId, u: number, v: number): number => CV[id].J.f(u, v);

/** Jinv = ∂(u, v)/∂(x, y) at the image point (x(u, v), y(u, v)), from its stored closed form: J · Jinv = 1 */
export function jinvAt(id: CvId, u: number, v: number): number {
  const [x, y] = CV[id].map.fn(u, v);
  return CV[id].Jinv.f(x, y);
}

/**
 * The parallelogram of the linear approximation of the cell (i, j): centred at the image of its midpoint, spanned by
 * J·(Δu, 0) and J·(0, Δv), with J the matrix of the partials at the midpoint (central differences of the exact map: the
 * figure draws it, no readout prints its entries). Its area is |∂(x, y)/∂(u, v)(u*, v*)| Δu Δv.
 */
export function linCell(id: CvId, i: number, j: number, n: number): [Pt, Pt, Pt, Pt] {
  const F = CV[id].map.fn;
  const [u, v] = cellMid(id, i, j, n);
  const [du, dv] = steps(id, n);
  const h = 1e-6;
  const a = F(u + h, v);
  const b = F(u - h, v);
  const c = F(u, v + h);
  const d = F(u, v - h);
  const eu: Pt = [((a[0] - b[0]) / (2 * h)) * du, ((a[1] - b[1]) / (2 * h)) * du];
  const ev: Pt = [((c[0] - d[0]) / (2 * h)) * dv, ((c[1] - d[1]) / (2 * h)) * dv];
  const P = F(u, v);
  const at = (s: number, t: number): Pt => [P[0] + s * eu[0] + t * ev[0], P[1] + s * eu[1] + t * ev[1]];
  return [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)];
}

/**
 * The change-of-variables sum over the n × n grid at the cells' midpoints:
 * Σ f(x(u*, v*), y(u*, v*))·|J(u*, v*)|·Δu Δv; withJ = false drops |J| (the slip MC-c12-change-no-jacobian).
 * A numerical sum.
 */
export function changeSum(id: CvId, n: number, withJ = true): number {
  const P = CV[id];
  const [du, dv] = steps(id, n);
  let s = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const [u, v] = cellMid(id, i, j, n);
      const [x, y] = P.map.fn(u, v);
      s += P.fxy.f(x, y) * (withJ ? Math.abs(P.J.f(u, v)) : 1);
    }
  }
  return s * du * dv;
}

/** the term of the cell (i, j) in changeSum */
export function cellTerm(id: CvId, i: number, j: number, n: number, withJ = true): number {
  const P = CV[id];
  const [du, dv] = steps(id, n);
  const [u, v] = cellMid(id, i, j, n);
  const [x, y] = P.map.fn(u, v);
  return P.fxy.f(x, y) * (withJ ? Math.abs(P.J.f(u, v)) : 1) * du * dv;
}

export interface GridLine {
  /** 'u' when u is constant on the line, 'v' when v is */
  readonly along: 'u' | 'v';
  readonly at: number;
  /** the two ends of the line in the uv-plane */
  readonly uv: readonly [Pt, Pt];
  /** its exact image, k + 1 samples */
  readonly xy: Pt[];
}

/** the n + 1 lines u = const and the n + 1 lines v = const of the grid, with their images (k + 1 samples each) */
export function gridLines(id: CvId, n: number, k = 64): GridLine[] {
  const P = CV[id];
  const b = P.box;
  const out: GridLine[] = [];
  for (let i = 0; i <= n; i++) {
    const u = b.u[0] + ((b.u[1] - b.u[0]) * i) / n;
    const xy: Pt[] = [];
    for (let t = 0; t <= k; t++) xy.push(P.map.fn(u, b.v[0] + ((b.v[1] - b.v[0]) * t) / k));
    out.push({ along: 'u', at: u, uv: [[u, b.v[0]], [u, b.v[1]]], xy });
  }
  for (let j = 0; j <= n; j++) {
    const v = b.v[0] + ((b.v[1] - b.v[0]) * j) / n;
    const xy: Pt[] = [];
    for (let t = 0; t <= k; t++) xy.push(P.map.fn(b.u[0] + ((b.u[1] - b.u[0]) * t) / k, v));
    out.push({ along: 'v', at: v, uv: [[b.u[0], v], [b.u[1], v]], xy });
  }
  return out;
}

/** the cell of the n × n grid that contains (u, v), or null outside D* */
export function cellAt(id: CvId, n: number, u: number, v: number): Cell | null {
  const b = CV[id].box;
  if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  const s = (u - b.u[0]) / (b.u[1] - b.u[0]);
  const t = (v - b.v[0]) / (b.v[1] - b.v[0]);
  if (s < 0 || s > 1 || t < 0 || t > 1) return null;
  return [Math.min(n - 1, Math.floor(s * n)), Math.min(n - 1, Math.floor(t * n))];
}

/** the cell whose image contains (x, y), through the inverse map; null outside D */
export function cellAtXY(id: CvId, n: number, x: number, y: number): Cell | null {
  const [u, v] = CV[id].inverse.fn(x, y);
  return cellAt(id, n, u, v);
}
