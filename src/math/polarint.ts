/**
 * MODEL SPECIFICATION: the double integral in polar coordinates, dA = r dr dθ, and the Gaussian integral (lesson 12.3).
 *
 * Models:        PR, a registry of polar regions α ≤ θ ≤ β, r₁(θ) ≤ r ≤ r₂(θ) (a ray from the origin at angle θ enters
 *                the region at r₁(θ) and leaves it at r₂(θ)), each bound stored as a function with its TeX and plain text,
 *                with the region's EXACT area ∬_D 1 dA = ∫_α^β ½(r₂² − r₁²) dθ (TeX, text, number) and a plot window:
 *                    disk       0 ≤ θ ≤ 2π,   0 ≤ r ≤ 2             area 4π
 *                    annulus    0 ≤ θ ≤ 2π,   1 ≤ r ≤ 2             area 3π
 *                    half-ring  0 ≤ θ ≤ π,    1 ≤ r ≤ 2             area 3π/2
 *                    sector     π/4 ≤ θ ≤ π/2, 0 ≤ r ≤ 2 (the notes: above y = x in the first quadrant)   area π/2
 *                    cardioid   0 ≤ θ ≤ 2π,   0 ≤ r ≤ 1 + cos θ     area 3π/2
 *                    offset     0 ≤ θ ≤ π,    0 ≤ r ≤ 2 sin θ (the disk x² + y² ≤ 2y)                  area π
 *                PF, a registry of integrands f(x, y) with the TeX / text in x, y and in r, θ (BEFORE the factor r):
 *                    one 1, r √(x² + y²) = r, exp e^{x² + y²} = e^{r²}, inv 1/(x² + y²) = 1/r², 2x-y 2x − y =
 *                    2r cos θ − r sin θ, x2 x² = r² cos² θ.
 *                PX, the EXACT table ∬_D f dA = ∫_α^β ∫_{r₁(θ)}^{r₂(θ)} f(r cos θ, r sin θ) r dr dθ (TeX, text, number)
 *                for every offered pair; a pair outside PX (cardioid/exp, offset/exp) is offered but only computed
 *                numerically (`numericValue`, a 2D Simpson in (r, θ), labelled "חישוב נומרי" by the figure). `inv` is
 *                offered only on regions whose r₁ > 0 (annulus, half-ring): on a region that reaches the origin
 *                ∬ 1/r² · r dr dθ = ∫∫ dr/r dθ diverges.
 * Equations:     a polar cell [r_in, r_out] × [θ₀, θ₀ + Δθ] has the EXACT area ½(r_out² − r_in²)Δθ, which equals
 *                r_mid Δr Δθ with the middle radius r_mid = (r_in + r_out)/2 and Δr = r_out − r_in (difference of squares):
 *                its sides are Δr and (about) r Δθ, hence dA = r dr dθ (11.3's area factor |J| = r).
 *                Gauss: on the square [0, T]², ∬ e^{−(x²+y²)} dA = I(T)² with I(T) = ∫₀ᵀ e^{−x²} dx (12.1's product form);
 *                the square lies between the quarter-disks of radius T and T√2, and on a quarter-disk of radius R the polar
 *                integral is EXACT: ∫₀^{π/2} ∫₀^R e^{−r²} r dr dθ = (π/4)(1 − e^{−R²}). Since e^{−(x²+y²)} > 0,
 *                    (π/4)(1 − e^{−T²}) ≤ I(T)² ≤ (π/4)(1 − e^{−2T²}),
 *                both ends → π/4, so I(∞)² = π/4, ∫₀^∞ e^{−x²} dx = √π/2 and ∫_{−∞}^{∞} e^{−x²} dx = √π.
 *                Every closed form here was recomputed with sympy (screens/tools/polarint_check.py, 2026-12-01).
 * Probes:        polarSum (the polar Riemann sum: nt wedges of equal Δθ; in wedge j the ray at its middle angle θ_j*
 *                from r₁(θ_j*) to r₂(θ_j*) cut into nr equal cells, f taken at each cell's middle point
 *                (r_mid cos θ_j*, r_mid sin θ_j*), times r_mid Δr Δθ, or times Δr Δθ when `withR` is false: the slip
 *                MC-c12-polar-no-r); its error against PX is ∝ 1/n² (the midpoint rule in both variables). gaussSquare
 *                (I(T)² by Simpson) and numericValue (2D Simpson) are numerical probes, never proofs.
 * Ignored:       a wedge whose boundary r₂(θ) is curved is cut along the ray at its middle angle (a staircase), which
 *                is exactly the sum the lesson describes; rounding beyond double precision.
 * Valid when:    nr, nt ≥ 1; the pair (region, f) is offered (`offered`).
 * Trap (the default state): on the disk of radius 2 with f = 1 the slip without r gives the SAME number,
 *                ∫₀² dr = ∫₀² r dr = 2, so both sums are 4π; any other integrand, or another region, shows the difference.
 *
 * Drives the figure PolarLab (src/sims/PolarLab.tsx).
 */

import { simpson } from './multivar';

export type Range = readonly [number, number];

/** an exact value: TeX, plain text for readouts, and its number */
export interface Exact {
  readonly tex: string;
  readonly text: string;
  readonly value: number;
}

/** a bound r = r(θ) of a polar region */
export interface Bound {
  readonly f: (th: number) => number;
  readonly tex: string;
  readonly text: string;
}

export type RegionId = 'disk' | 'annulus' | 'half-ring' | 'sector' | 'cardioid' | 'offset';
export const REGION_IDS: readonly RegionId[] = ['disk', 'annulus', 'half-ring', 'sector', 'cardioid', 'offset'];
export const isRegionId = (x: unknown): x is RegionId => typeof x === 'string' && (REGION_IDS as readonly string[]).includes(x);

export interface PolarRegion {
  readonly id: RegionId;
  /** the select's label: a Hebrew name and the region in x, y */
  readonly text: string;
  /** the polar description as TeX and as plain text */
  readonly tex: string;
  readonly desc: string;
  readonly alpha: Exact;
  readonly beta: Exact;
  readonly r1: Bound;
  readonly r2: Bound;
  readonly area: Exact;
  /** the plot window (the figure applies equal scales) */
  readonly window: { readonly x: Range; readonly y: Range };
}

const PI = Math.PI;
const ex = (tex: string, text: string, value: number): Exact => ({ tex, text, value });
const bd = (f: (th: number) => number, tex: string, text: string): Bound => ({ f, tex, text });
const ZERO = bd(() => 0, '0', '0');
const ONE = bd(() => 1, '1', '1');
const TWO = bd(() => 2, '2', '2');
const A0 = ex('0', '0', 0);
const A2PI = ex('2\\pi', '2π', 2 * PI);
const API = ex('\\pi', 'π', PI);

export const PR: Record<RegionId, PolarRegion> = {
  disk: {
    id: 'disk',
    text: 'עיגול x² + y² ≤ 4',
    tex: '0\\le\\theta\\le 2\\pi,\\ 0\\le r\\le 2',
    desc: '0 ≤ θ ≤ 2π, 0 ≤ r ≤ 2',
    alpha: A0,
    beta: A2PI,
    r1: ZERO,
    r2: TWO,
    area: ex('4\\pi', '4π', 4 * PI),
    window: { x: [-2.3, 2.3], y: [-2.3, 2.3] },
  },
  annulus: {
    id: 'annulus',
    text: 'טבעת 1 ≤ x² + y² ≤ 4',
    tex: '0\\le\\theta\\le 2\\pi,\\ 1\\le r\\le 2',
    desc: '0 ≤ θ ≤ 2π, 1 ≤ r ≤ 2',
    alpha: A0,
    beta: A2PI,
    r1: ONE,
    r2: TWO,
    area: ex('3\\pi', '3π', 3 * PI),
    window: { x: [-2.3, 2.3], y: [-2.3, 2.3] },
  },
  'half-ring': {
    id: 'half-ring',
    text: 'חצי טבעת 1 ≤ x² + y² ≤ 4, y ≥ 0',
    tex: '0\\le\\theta\\le \\pi,\\ 1\\le r\\le 2',
    desc: '0 ≤ θ ≤ π, 1 ≤ r ≤ 2',
    alpha: A0,
    beta: API,
    r1: ONE,
    r2: TWO,
    area: ex('\\frac{3\\pi}{2}', '3π/2', (3 * PI) / 2),
    window: { x: [-2.3, 2.3], y: [-0.4, 2.3] },
  },
  sector: {
    id: 'sector',
    text: 'גזרה x² + y² ≤ 4, 0 ≤ x ≤ y',
    tex: '\\frac{\\pi}{4}\\le\\theta\\le\\frac{\\pi}{2},\\ 0\\le r\\le 2',
    desc: 'π/4 ≤ θ ≤ π/2, 0 ≤ r ≤ 2',
    alpha: ex('\\frac{\\pi}{4}', 'π/4', PI / 4),
    beta: ex('\\frac{\\pi}{2}', 'π/2', PI / 2),
    r1: ZERO,
    r2: TWO,
    area: ex('\\frac{\\pi}{2}', 'π/2', PI / 2),
    window: { x: [-0.4, 2.2], y: [-0.3, 2.3] },
  },
  cardioid: {
    id: 'cardioid',
    text: 'קרדיואידה r ≤ 1 + cos θ',
    tex: '0\\le\\theta\\le 2\\pi,\\ 0\\le r\\le 1+\\cos\\theta',
    desc: '0 ≤ θ ≤ 2π, 0 ≤ r ≤ 1 + cos θ',
    alpha: A0,
    beta: A2PI,
    r1: ZERO,
    r2: bd((th) => 1 + Math.cos(th), '1+\\cos\\theta', '1 + cos θ'),
    area: ex('\\frac{3\\pi}{2}', '3π/2', (3 * PI) / 2),
    window: { x: [-0.6, 2.3], y: [-1.45, 1.45] },
  },
  offset: {
    id: 'offset',
    text: 'עיגול מוזז x² + y² ≤ 2y',
    tex: '0\\le\\theta\\le \\pi,\\ 0\\le r\\le 2\\sin\\theta',
    desc: '0 ≤ θ ≤ π, 0 ≤ r ≤ 2 sin θ',
    alpha: A0,
    beta: API,
    r1: ZERO,
    // max(0, ·) only guards rounding at θ = π, where 2 sin θ is 1.2·10⁻¹⁶ instead of 0
    r2: bd((th) => Math.max(0, 2 * Math.sin(th)), '2\\sin\\theta', '2 sin θ'),
    area: ex('\\pi', 'π', PI),
    window: { x: [-1.3, 1.3], y: [-0.3, 2.3] },
  },
};

export type FnId = 'one' | 'r' | 'exp' | 'inv' | '2x-y' | 'x2';
export const FN_IDS: readonly FnId[] = ['one', 'r', 'exp', 'inv', '2x-y', 'x2'];
export const isFnId = (x: unknown): x is FnId => typeof x === 'string' && (FN_IDS as readonly string[]).includes(x);

export interface PolarFn {
  readonly id: FnId;
  /** f in x, y */
  readonly tex: string;
  readonly text: string;
  /** f(r cos θ, r sin θ) in r, θ, BEFORE the factor r */
  readonly polarTex: string;
  readonly polarText: string;
  readonly f: (x: number, y: number) => number;
}

export const PF: Record<FnId, PolarFn> = {
  one: { id: 'one', tex: '1', text: '1', polarTex: '1', polarText: '1', f: () => 1 },
  r: { id: 'r', tex: '\\sqrt{x^2+y^2}', text: '√(x² + y²)', polarTex: 'r', polarText: 'r', f: (x, y) => Math.hypot(x, y) },
  exp: { id: 'exp', tex: 'e^{x^2+y^2}', text: 'e^(x² + y²)', polarTex: 'e^{r^2}', polarText: 'e^(r²)', f: (x, y) => Math.exp(x * x + y * y) },
  inv: { id: 'inv', tex: '\\frac{1}{x^2+y^2}', text: '1/(x² + y²)', polarTex: '\\frac{1}{r^2}', polarText: '1/r²', f: (x, y) => 1 / (x * x + y * y) },
  '2x-y': { id: '2x-y', tex: '2x-y', text: '2x − y', polarTex: '2r\\cos\\theta-r\\sin\\theta', polarText: '2r cos θ − r sin θ', f: (x, y) => 2 * x - y },
  x2: { id: 'x2', tex: 'x^2', text: 'x²', polarTex: 'r^2\\cos^2\\theta', polarText: 'r² cos² θ', f: (x) => x * x },
};

const E = Math.E;
const E4 = Math.exp(4);
const LN2 = Math.LN2;
const SQ2 = Math.SQRT2;

/** the exact table ∬_D f dA (sympy, screens/tools/polarint_check.py); a missing offered pair is numerical only */
export const PX: Record<RegionId, Partial<Record<FnId, Exact>>> = {
  disk: {
    one: ex('4\\pi', '4π', 4 * PI),
    r: ex('\\frac{16\\pi}{3}', '16π/3', (16 * PI) / 3),
    exp: ex('\\pi(e^4-1)', 'π(e⁴ − 1)', PI * (E4 - 1)),
    '2x-y': ex('0', '0', 0),
    x2: ex('4\\pi', '4π', 4 * PI),
  },
  annulus: {
    one: ex('3\\pi', '3π', 3 * PI),
    r: ex('\\frac{14\\pi}{3}', '14π/3', (14 * PI) / 3),
    exp: ex('\\pi(e^4-e)', 'π(e⁴ − e)', PI * (E4 - E)),
    inv: ex('2\\pi\\ln 2', '2π ln 2', 2 * PI * LN2),
    '2x-y': ex('0', '0', 0),
    x2: ex('\\frac{15\\pi}{4}', '15π/4', (15 * PI) / 4),
  },
  'half-ring': {
    one: ex('\\frac{3\\pi}{2}', '3π/2', (3 * PI) / 2),
    r: ex('\\frac{7\\pi}{3}', '7π/3', (7 * PI) / 3),
    exp: ex('\\frac{\\pi(e^4-e)}{2}', 'π(e⁴ − e)/2', (PI * (E4 - E)) / 2),
    inv: ex('\\pi\\ln 2', 'π ln 2', PI * LN2),
    '2x-y': ex('-\\frac{14}{3}', '−14/3', -14 / 3),
    x2: ex('\\frac{15\\pi}{8}', '15π/8', (15 * PI) / 8),
  },
  sector: {
    one: ex('\\frac{\\pi}{2}', 'π/2', PI / 2),
    r: ex('\\frac{2\\pi}{3}', '2π/3', (2 * PI) / 3),
    exp: ex('\\frac{\\pi(e^4-1)}{8}', 'π(e⁴ − 1)/8', (PI * (E4 - 1)) / 8),
    '2x-y': ex('\\frac{16}{3}-4\\sqrt2', '16/3 − 4√2', 16 / 3 - 4 * SQ2),
    x2: ex('\\frac{\\pi}{2}-1', 'π/2 − 1', PI / 2 - 1),
  },
  cardioid: {
    one: ex('\\frac{3\\pi}{2}', '3π/2', (3 * PI) / 2),
    r: ex('\\frac{5\\pi}{3}', '5π/3', (5 * PI) / 3),
    '2x-y': ex('\\frac{5\\pi}{2}', '5π/2', (5 * PI) / 2),
    x2: ex('\\frac{49\\pi}{32}', '49π/32', (49 * PI) / 32),
  },
  offset: {
    one: ex('\\pi', 'π', PI),
    r: ex('\\frac{32}{9}', '32/9', 32 / 9),
    '2x-y': ex('-\\pi', '−π', -PI),
    x2: ex('\\frac{\\pi}{4}', 'π/4', PI / 4),
  },
};

/** the pair is offered: 1/(x² + y²) only on a region that stays away from the origin (r₁ > 0) */
export function offered(region: RegionId, f: FnId): boolean {
  if (f !== 'inv') return true;
  return region === 'annulus' || region === 'half-ring';
}

/** the integrands offered on a region, in registry order */
export const fnsFor = (region: RegionId): FnId[] => FN_IDS.filter((f) => offered(region, f));

/** the exact value of ∬_D f dA, or null when the pair is shown only numerically (or not offered) */
export const exactValue = (region: RegionId, f: FnId): Exact | null => (offered(region, f) ? (PX[region][f] ?? null) : null);

/* ------------------------------------------------------------------ cells */

/** the exact area of a polar cell [r_in, r_out] × [θ₀, θ₀ + Δθ] */
export const cellArea = (rIn: number, rOut: number, dth: number): number => 0.5 * (rOut * rOut - rIn * rIn) * dth;
/** the middle radius of a cell: r_mid Δr Δθ = cellArea exactly */
export const rMid = (rIn: number, rOut: number): number => (rIn + rOut) / 2;

export interface Cell {
  /** radial index 0 … nr − 1 (outward) and wedge index 0 … nt − 1 (θ growing) */
  readonly i: number;
  readonly j: number;
  readonly rIn: number;
  readonly rOut: number;
  readonly th0: number;
  readonly th1: number;
  /** the wedge's middle angle θ_j*, at which its r-range r₁(θ_j*) … r₂(θ_j*) is cut */
  readonly thMid: number;
  /** r₁(θ_j*) and r₂(θ_j*): the ends of the wedge's ray */
  readonly r1: number;
  readonly r2: number;
}

/** the wedge j of nt: [θ_j, θ_j + Δθ], its middle angle, and the ends of its ray */
export function wedge(region: RegionId, nt: number, j: number): { th0: number; th1: number; thMid: number; r1: number; r2: number } {
  const g = PR[region];
  const dth = (g.beta.value - g.alpha.value) / nt;
  const th0 = g.alpha.value + j * dth;
  const thMid = th0 + dth / 2;
  return { th0, th1: th0 + dth, thMid, r1: g.r1.f(thMid), r2: g.r2.f(thMid) };
}

/** the cell (i, j) of the nr × nt polar grid */
export function cellAt(region: RegionId, nr: number, nt: number, i: number, j: number): Cell {
  const w = wedge(region, nt, j);
  const dr = (w.r2 - w.r1) / nr;
  return { i, j, rIn: w.r1 + i * dr, rOut: w.r1 + (i + 1) * dr, th0: w.th0, th1: w.th1, thMid: w.thMid, r1: w.r1, r2: w.r2 };
}

/** every cell of the grid (for drawing): wedge by wedge, outward */
export function cells(region: RegionId, nr: number, nt: number): Cell[] {
  const out: Cell[] = [];
  for (let j = 0; j < nt; j++) for (let i = 0; i < nr; i++) out.push(cellAt(region, nr, nt, i, j));
  return out;
}

/**
 * The polar Riemann sum: Σ f(r_mid cos θ_j*, r_mid sin θ_j*) · r_mid Δr Δθ over the nr × nt cells; with `withR` false the
 * factor r_mid is dropped (the slip MC-c12-polar-no-r), so the sum tends to ∫∫ f dr dθ instead of ∬_D f dA.
 */
export function polarSum(region: RegionId, f: FnId, nr: number, nt: number, withR = true): number {
  const g = PR[region];
  const fn = PF[f].f;
  const dth = (g.beta.value - g.alpha.value) / nt;
  let s = 0;
  for (let j = 0; j < nt; j++) {
    const th = g.alpha.value + (j + 0.5) * dth;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const r1 = g.r1.f(th);
    const dr = (g.r2.f(th) - r1) / nr;
    for (let i = 0; i < nr; i++) {
      const rm = r1 + (i + 0.5) * dr;
      s += fn(rm * c, rm * sn) * (withR ? rm : 1) * dr * dth;
    }
  }
  return s;
}

/** ∫_α^β ∫_{r₁(θ)}^{r₂(θ)} f(r cos θ, r sin θ) · r dr dθ (or without r) by a 2D Simpson: a numerical probe */
export function numericValue(region: RegionId, f: FnId, withR = true, n = 200): number {
  const g = PR[region];
  const fn = PF[f].f;
  return simpson(
    (th) => {
      const c = Math.cos(th);
      const sn = Math.sin(th);
      return simpson((r) => fn(r * c, r * sn) * (withR ? r : 1), g.r1.f(th), g.r2.f(th), n);
    },
    g.alpha.value,
    g.beta.value,
    n,
  );
}

/** a point (x, y) of the plane in the region's own angle range: θ ∈ [α, α + 2π) and r */
export function toPolar(region: RegionId, x: number, y: number): { r: number; th: number } {
  const a = PR[region].alpha.value;
  let th = Math.atan2(y, x);
  while (th < a) th += 2 * PI;
  while (th >= a + 2 * PI) th -= 2 * PI;
  return { r: Math.hypot(x, y), th };
}

/**
 * The cell nearest to a point: its wedge (an angle outside [α, β] goes to the nearer end of the range) and, along the
 * wedge's ray, its radial cell (r clamped to [r₁(θ_j*), r₂(θ_j*)]).
 */
export function cellIndexAt(region: RegionId, nr: number, nt: number, x: number, y: number): { i: number; j: number } {
  const g = PR[region];
  const { r, th } = toPolar(region, x, y);
  const a = g.alpha.value;
  const b = g.beta.value;
  let t = th;
  if (t > b) t = t - b < a + 2 * PI - t ? b : a;
  const j = Math.min(nt - 1, Math.max(0, Math.floor(((t - a) / (b - a)) * nt)));
  const w = wedge(region, nt, j);
  const span = w.r2 - w.r1;
  const i = span > 0 ? Math.min(nr - 1, Math.max(0, Math.floor(((r - w.r1) / span) * nr))) : 0;
  return { i, j };
}

/** the region's boundary as a closed polyline (n points per curved piece), for drawing */
export function boundary(region: RegionId, n = 240): [number, number][] {
  const g = PR[region];
  const a = g.alpha.value;
  const b = g.beta.value;
  const full = Math.abs(b - a - 2 * PI) < 1e-12;
  const outer: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const th = a + ((b - a) * k) / n;
    const rr = g.r2.f(th);
    outer.push([rr * Math.cos(th), rr * Math.sin(th)]);
  }
  // r₁ ≡ 0: the inner bound is the origin (a full turn closes by itself, a sector closes through the origin)
  if (g.r1 === ZERO) return full ? outer : [...outer, [0, 0]];
  // an annulus: the inner circle is a separate curve (`innerBoundary`)
  if (full) return outer;
  const inner: [number, number][] = [];
  for (let k = n; k >= 0; k--) {
    const th = a + ((b - a) * k) / n;
    const rr = g.r1.f(th);
    inner.push([rr * Math.cos(th), rr * Math.sin(th)]);
  }
  return [...outer, ...inner];
}

/** a full-turn region with r₁ > 0 has a hole: its inner circle as a closed polyline, else null */
export function innerBoundary(region: RegionId, n = 240): [number, number][] | null {
  const g = PR[region];
  const full = Math.abs(g.beta.value - g.alpha.value - 2 * PI) < 1e-12;
  if (!full || !(g.r1.f(g.alpha.value) > 0)) return null;
  const out: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const th = g.alpha.value + (2 * PI * k) / n;
    const rr = g.r1.f(th);
    out.push([rr * Math.cos(th), rr * Math.sin(th)]);
  }
  return out;
}

/* ------------------------------------------------------------------ Gauss */

/** I(T)² = (∫₀ᵀ e^{−x²} dx)², the integral of e^{−(x²+y²)} over the square [0, T]²: Simpson, a numerical probe */
export function gaussSquare(T: number, n = 400): number {
  const I = simpson((x) => Math.exp(-x * x), 0, T, n);
  return I * I;
}

/** ∬ e^{−(x²+y²)} over the quarter-disk of radius R in the first quadrant, EXACT: (π/4)(1 − e^{−R²}) */
export const gaussQuarter = (R: number): number => (PI / 4) * (1 - Math.exp(-R * R));

export const GAUSS_QUARTER_TEX = '\\frac{\\pi}{4}\\left(1-e^{-R^2}\\right)';
/** the limit of both ends of the squeeze, and the half-line integral */
export const GAUSS_LIMIT: Exact = ex('\\frac{\\pi}{4}', 'π/4', PI / 4);
export const GAUSS_HALF: Exact = ex('\\frac{\\sqrt{\\pi}}{2}', '√π/2', Math.sqrt(PI) / 2);
export const GAUSS_FULL: Exact = ex('\\sqrt{\\pi}', '√π', Math.sqrt(PI));

/** the ranges of the figure's controls (a step value is clamped into them) */
export const NR_MIN = 1;
export const NR_MAX = 24;
export const NT_MIN = 1;
export const NT_MAX = 48;
export const T_MIN = 0.3;
export const T_MAX = 3;
export const T_STEP = 0.05;
/** the Gauss panel: the first quadrant [0, 3.2]² */
export const GAUSS_WINDOW = 3.2;
