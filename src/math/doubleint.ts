/**
 * MODEL SPECIFICATION — double integrals on rectangles and on regions between two graphs (chapter 12, lessons 12.1 and
 * 12.2; the core of the figure DoubleLab).
 *
 * 1. Integrands on rectangles (registry DR). Each preset is a function f(x, y) on R = [a, b] × [c, d] with STORED closed
 *    forms, each checked with sympy (screens/tools/doubleint_check.py, 2026-12-01; the brief's screens/tools/ch12_presets.py):
 *      plane  f = x + y           on [0, 2] × [0, 4]:  ∬ = 24,    A(x) = 4x + 8,        A(y) = 2y + 2
 *      dome   f = 8 − x² − y²     on [0, 2] × [0, 2]:  ∬ = 64/3,  A(x) = 40/3 − 2x²,    A(y) = 40/3 − 2y²
 *      tilt   f = x − y           on [0, 3] × [0, 2]:  ∬ = 3,     A(x) = 2x − 2,        A(y) = 9/2 − 3y   (both signs)
 *      trig   f = sin x · sin y   on [0, π] × [0, π]:  ∬ = 4,     A(x) = 2 sin x,       A(y) = 2 sin y    (separable)
 *    A(x) = ∫_c^d f(x, y) dy is the area of the slice of the solid under the graph at x (the inner integral when the
 *    outer variable is x); A(y) = ∫_a^b f(x, y) dx the slice at y. Fubini (stated in the course, not proved):
 *    ∬_R f dA = ∫_a^b A(x) dx = ∫_c^d A(y) dy. Every value a readout calls exact is the stored tex with its number.
 *
 * 2. Riemann sums. R is cut into n × n equal cells of area ΔA = ((b − a)/n)((d − c)/n); in each cell the sample point is
 *    its lower-left corner ('ll'), its upper-right corner ('ur') or its centre ('mid'); the sum is Σ f(sample) ΔA. This
 *    is a NUMERICAL value (a readout labels it "חישוב נומרי"). Known behaviour, tested: the midpoint sum's error is
 *    O(1/n²) (exactly ∝ 1/n² for the quadratic dome) and it is EXACT for every n when f is linear (plane, tilt); the
 *    corner sums' error is ∝ 1/n for plane, dome and tilt; for trig the corner sums coincide with the trapezoid sum
 *    (sin vanishes at both ends of [0, π]), so their error is O(1/n²) as well.
 *
 * 3. Regions between two graphs (registry DG). Each region is described in both orders, by exact pieces:
 *      by x (vertical strips):   lo ≤ x ≤ hi,  g₁(x) ≤ y ≤ g₂(x)
 *      by y (horizontal strips): lo ≤ y ≤ hi,  h₁(y) ≤ x ≤ h₂(y)
 *    a description that needs two pieces (the tent by x, the notes' region by y) has a breakpoint where consecutive
 *    pieces meet; the strip's ends are continuous across it. The boundary is a closed, counter-clockwise chain of exact
 *    parametrised arcs (segments and graph pieces) used for drawing; every boundary point satisfies one of the
 *    describing inequalities with equality (tested). Stored areas, recomputed in both orders with sympy:
 *      triangle 1, parab 8/3, lens 1/6, ey2 1/2, tent 1, notes79 7/3 − ln 2.
 *    regionAt() gives the strip at x = s (or y = s): its ends (numbers) and their formulas; iteratedTex() the full
 *    iterated integral of 1 over the region (a sum of two for two pieces); boxTex() the integral over the bounding
 *    rectangle (the slip MC-c12-bounding-rectangle).
 *
 * Pure TS, no DOM. Numerical work here is evidence (Simpson in the tests), never a proof.
 */

export type Pt = readonly [number, number];
export type Fn1 = (t: number) => number;
export type Fn2 = (x: number, y: number) => number;
export type Order = 'x' | 'y';
export type Sample = 'll' | 'ur' | 'mid';

/** an exact value: its tex, a plain-text form and its number */
export interface Exact {
  readonly tex: string;
  readonly text: string;
  readonly value: number;
}

/** a closed-form function of one variable: fn, its tex and a plain-text form */
export interface Formula {
  readonly fn: Fn1;
  readonly tex: string;
  readonly text: string;
}

/** a slice area A(s) with the inner integral that defines it */
export interface SliceArea extends Formula {
  /** the inner integral, e.g. \int_0^2(8-x^2-y^2)\,dy */
  readonly integralTex: string;
  readonly integralText: string;
}

export interface RectSpec {
  readonly f: Fn2;
  /** f(x,y)=… */
  readonly tex: string;
  readonly text: string;
  /** [a, b, c, d] */
  readonly R: readonly [number, number, number, number];
  /** R=[a,b]\times[c,d] */
  readonly rTex: string;
  readonly rText: string;
  /** a short label for a select: "f = x + y, R = [0, 2] × [0, 4]" */
  readonly label: string;
  /** ∬_R f dA */
  readonly value: Exact;
  /** A(x) = ∫_c^d f dy */
  readonly Ax: SliceArea;
  /** A(y) = ∫_a^b f dx */
  readonly Ay: SliceArea;
  /** the tex of the factorisation g(x)·h(y), or null */
  readonly separable: string | null;
  /** the exact minimum and maximum of f on R (drawing) */
  readonly zRange: readonly [number, number];
  /** the display factor of the z-axis in the 3D views (the axis is ticked with true values) */
  readonly zScale: number;
  /** the learner's slider step for s along x and along y */
  readonly step: { readonly x: number; readonly y: number };
}

export const DR_IDS = ['plane', 'dome', 'tilt', 'trig'] as const;
export type RectId = (typeof DR_IDS)[number];
export const isRectId = (s: unknown): s is RectId => typeof s === 'string' && (DR_IDS as readonly string[]).includes(s);

const PI = Math.PI;

export const DR: Record<RectId, RectSpec> = {
  plane: {
    f: (x, y) => x + y,
    tex: 'f(x,y)=x+y',
    text: 'f(x, y) = x + y',
    R: [0, 2, 0, 4],
    rTex: 'R=[0,2]\\times[0,4]',
    rText: 'R = [0, 2] × [0, 4]',
    label: 'f = x + y, R = [0, 2] × [0, 4]',
    value: { tex: '24', text: '24', value: 24 },
    Ax: { fn: (x) => 4 * x + 8, tex: '4x+8', text: '4x + 8', integralTex: '\\int_0^4(x+y)\\,dy', integralText: '∫₀⁴ (x + y) dy' },
    Ay: { fn: (y) => 2 * y + 2, tex: '2y+2', text: '2y + 2', integralTex: '\\int_0^2(x+y)\\,dx', integralText: '∫₀² (x + y) dx' },
    separable: null,
    zRange: [0, 6],
    zScale: 0.5,
    step: { x: 0.05, y: 0.05 },
  },
  dome: {
    f: (x, y) => 8 - x * x - y * y,
    tex: 'f(x,y)=8-x^2-y^2',
    text: 'f(x, y) = 8 − x² − y²',
    R: [0, 2, 0, 2],
    rTex: 'R=[0,2]\\times[0,2]',
    rText: 'R = [0, 2] × [0, 2]',
    label: 'f = 8 − x² − y², R = [0, 2] × [0, 2]',
    value: { tex: '\\frac{64}{3}', text: '64/3', value: 64 / 3 },
    Ax: { fn: (x) => 40 / 3 - 2 * x * x, tex: '\\frac{40}{3}-2x^2', text: '40/3 − 2x²', integralTex: '\\int_0^2(8-x^2-y^2)\\,dy', integralText: '∫₀² (8 − x² − y²) dy' },
    Ay: { fn: (y) => 40 / 3 - 2 * y * y, tex: '\\frac{40}{3}-2y^2', text: '40/3 − 2y²', integralTex: '\\int_0^2(8-x^2-y^2)\\,dx', integralText: '∫₀² (8 − x² − y²) dx' },
    separable: null,
    zRange: [0, 8],
    zScale: 0.25,
    step: { x: 0.05, y: 0.05 },
  },
  tilt: {
    f: (x, y) => x - y,
    tex: 'f(x,y)=x-y',
    text: 'f(x, y) = x − y',
    R: [0, 3, 0, 2],
    rTex: 'R=[0,3]\\times[0,2]',
    rText: 'R = [0, 3] × [0, 2]',
    label: 'f = x − y, R = [0, 3] × [0, 2]',
    value: { tex: '3', text: '3', value: 3 },
    Ax: { fn: (x) => 2 * x - 2, tex: '2x-2', text: '2x − 2', integralTex: '\\int_0^2(x-y)\\,dy', integralText: '∫₀² (x − y) dy' },
    Ay: { fn: (y) => 4.5 - 3 * y, tex: '\\frac{9}{2}-3y', text: '9/2 − 3y', integralTex: '\\int_0^3(x-y)\\,dx', integralText: '∫₀³ (x − y) dx' },
    separable: null,
    zRange: [-2, 3],
    zScale: 0.5,
    step: { x: 0.05, y: 0.05 },
  },
  trig: {
    f: (x, y) => Math.sin(x) * Math.sin(y),
    tex: 'f(x,y)=\\sin x\\sin y',
    text: 'f(x, y) = sin x sin y',
    R: [0, PI, 0, PI],
    rTex: 'R=[0,\\pi]\\times[0,\\pi]',
    rText: 'R = [0, π] × [0, π]',
    label: 'f = sin x sin y, R = [0, π] × [0, π]',
    value: { tex: '4', text: '4', value: 4 },
    Ax: { fn: (x) => 2 * Math.sin(x), tex: '2\\sin x', text: '2 sin x', integralTex: '\\int_0^{\\pi}\\sin x\\sin y\\,dy', integralText: '∫₀^π sin x sin y dy' },
    Ay: { fn: (y) => 2 * Math.sin(y), tex: '2\\sin y', text: '2 sin y', integralTex: '\\int_0^{\\pi}\\sin x\\sin y\\,dx', integralText: '∫₀^π sin x sin y dx' },
    separable: '\\sin x\\cdot\\sin y',
    zRange: [0, 1],
    zScale: 2,
    step: { x: PI / 60, y: PI / 60 },
  },
};

/** the slice area of the order: A(x) for 'x' (slices x = s), A(y) for 'y' */
export const sliceArea = (id: RectId, order: Order): SliceArea => (order === 'x' ? DR[id].Ax : DR[id].Ay);

/** the range of s for the order: [a, b] for 'x', [c, d] for 'y' */
export function sliceRange(id: RectId, order: Order): [number, number] {
  const [a, b, c, d] = DR[id].R;
  return order === 'x' ? [a, b] : [c, d];
}

/* ------------------------------------------------------------------ Riemann sums */

export interface Cell {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  /** the sample point */
  readonly xs: number;
  readonly ys: number;
  /** f at the sample point */
  readonly h: number;
}

export const SAMPLES: readonly Sample[] = ['ll', 'ur', 'mid'];
export const isSample = (s: unknown): s is Sample => s === 'll' || s === 'ur' || s === 'mid';
export const N_MIN = 1;
export const N_MAX = 20;

const pick = (lo: number, hi: number, sample: Sample) => (sample === 'll' ? lo : sample === 'ur' ? hi : (lo + hi) / 2);

/** the n × n cells of R with their sample points and heights, row by row in x (i), then y (j) */
export function cellValues(id: RectId, n: number, sample: Sample): Cell[] {
  const { f, R } = DR[id];
  const [a, b, c, d] = R;
  const m = Math.max(1, Math.round(n));
  const out: Cell[] = [];
  for (let i = 0; i < m; i++) {
    const x0 = a + ((b - a) * i) / m;
    const x1 = a + ((b - a) * (i + 1)) / m;
    for (let j = 0; j < m; j++) {
      const y0 = c + ((d - c) * j) / m;
      const y1 = c + ((d - c) * (j + 1)) / m;
      const xs = pick(x0, x1, sample);
      const ys = pick(y0, y1, sample);
      out.push({ x0, x1, y0, y1, xs, ys, h: f(xs, ys) });
    }
  }
  return out;
}

/** the area of one cell, ((b − a)/n)((d − c)/n) */
export function cellArea(id: RectId, n: number): number {
  const [a, b, c, d] = DR[id].R;
  const m = Math.max(1, Math.round(n));
  return ((b - a) / m) * ((d - c) / m);
}

/** the Riemann sum Σ f(sample) ΔA over n × n cells (a numerical value) */
export function riemann(id: RectId, n: number, sample: Sample): number {
  const dA = cellArea(id, n);
  let s = 0;
  for (const q of cellValues(id, n, sample)) s += q.h;
  return s * dA;
}

/* ------------------------------------------------------------------ regions */

export interface Piece {
  /** the outer limits */
  readonly lo: Exact;
  readonly hi: Exact;
  /** the inner limits: g₁, g₂ (by x) or h₁, h₂ (by y) */
  readonly lower: Formula;
  readonly upper: Formula;
}

/** an exact arc of the boundary: p(t) for t from t0 to t1 */
export interface Arc {
  readonly p: (t: number) => Pt;
  readonly t0: number;
  readonly t1: number;
}

export interface RegionSpec {
  /** the curves that bound it, a plain math text for the select: "y = 0, x = 2, y = x²" */
  readonly text: string;
  readonly byX: readonly Piece[];
  readonly byY: readonly Piece[];
  readonly area: Exact;
  /** the bounding rectangle [a, b, c, d] and the tex of its four numbers */
  readonly box: readonly [number, number, number, number];
  readonly boxTex: readonly [string, string, string, string];
  /** a closed counter-clockwise chain of arcs */
  readonly boundary: readonly Arc[];
  /** the learner's slider step for s */
  readonly step: number;
}

export const DG_IDS = ['triangle', 'parab', 'lens', 'ey2', 'tent', 'notes79'] as const;
export type RegionId = (typeof DG_IDS)[number];
export const isRegionId = (s: unknown): s is RegionId => typeof s === 'string' && (DG_IDS as readonly string[]).includes(s);

const ex = (value: number, tex: string, text = tex): Exact => ({ value, tex, text });
const fo = (fn: Fn1, tex: string, text: string): Formula => ({ fn, tex, text });
const seg = (p: Pt, q: Pt): Arc => ({ p: (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], t0: 0, t1: 1 });
/** the graph y = g(x) traced for x from x0 to x1 (x1 < x0 runs backwards) */
const graphY = (g: Fn1, x0: number, x1: number): Arc => ({ p: (t) => [t, g(t)], t0: x0, t1: x1 });

const zero = fo(() => 0, '0', '0');
const two = fo(() => 2, '2', '2');
const one = fo(() => 1, '1', '1');

export const DG: Record<RegionId, RegionSpec> = {
  triangle: {
    text: 'y = 0, x = 2, y = x/2',
    byX: [{ lo: ex(0, '0'), hi: ex(2, '2'), lower: zero, upper: fo((x) => x / 2, '\\frac{x}{2}', 'x/2') }],
    byY: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: fo((y) => 2 * y, '2y', '2y'), upper: two }],
    area: ex(1, '1'),
    box: [0, 2, 0, 1],
    boxTex: ['0', '2', '0', '1'],
    boundary: [seg([0, 0], [2, 0]), seg([2, 0], [2, 1]), seg([2, 1], [0, 0])],
    step: 0.05,
  },
  parab: {
    text: 'y = 0, x = 2, y = x²',
    byX: [{ lo: ex(0, '0'), hi: ex(2, '2'), lower: zero, upper: fo((x) => x * x, 'x^2', 'x²') }],
    byY: [{ lo: ex(0, '0'), hi: ex(4, '4'), lower: fo((y) => Math.sqrt(y), '\\sqrt{y}', '√y'), upper: two }],
    area: ex(8 / 3, '\\frac{8}{3}', '8/3'),
    box: [0, 2, 0, 4],
    boxTex: ['0', '2', '0', '4'],
    boundary: [seg([0, 0], [2, 0]), seg([2, 0], [2, 4]), graphY((x) => x * x, 2, 0)],
    step: 0.05,
  },
  lens: {
    text: 'y = x², y = x',
    byX: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: fo((x) => x * x, 'x^2', 'x²'), upper: fo((x) => x, 'x', 'x') }],
    byY: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: fo((y) => y, 'y', 'y'), upper: fo((y) => Math.sqrt(y), '\\sqrt{y}', '√y') }],
    area: ex(1 / 6, '\\frac{1}{6}', '1/6'),
    box: [0, 1, 0, 1],
    boxTex: ['0', '1', '0', '1'],
    boundary: [graphY((x) => x * x, 0, 1), graphY((x) => x, 1, 0)],
    step: 0.025,
  },
  ey2: {
    text: 'x = 0, y = 1, y = x',
    byX: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: fo((x) => x, 'x', 'x'), upper: one }],
    byY: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: zero, upper: fo((y) => y, 'y', 'y') }],
    area: ex(0.5, '\\frac{1}{2}', '1/2'),
    box: [0, 1, 0, 1],
    boxTex: ['0', '1', '0', '1'],
    boundary: [seg([0, 0], [1, 1]), seg([1, 1], [0, 1]), seg([0, 1], [0, 0])],
    step: 0.025,
  },
  tent: {
    text: 'y = 0, y = x, y = 2 − x',
    byX: [
      { lo: ex(0, '0'), hi: ex(1, '1'), lower: zero, upper: fo((x) => x, 'x', 'x') },
      { lo: ex(1, '1'), hi: ex(2, '2'), lower: zero, upper: fo((x) => 2 - x, '2-x', '2 − x') },
    ],
    byY: [{ lo: ex(0, '0'), hi: ex(1, '1'), lower: fo((y) => y, 'y', 'y'), upper: fo((y) => 2 - y, '2-y', '2 − y') }],
    area: ex(1, '1'),
    box: [0, 2, 0, 1],
    boxTex: ['0', '2', '0', '1'],
    boundary: [seg([0, 0], [2, 0]), seg([2, 0], [1, 1]), seg([1, 1], [0, 0])],
    step: 0.05,
  },
  notes79: {
    text: 'x = 2, y = 1/x, y = x²',
    byX: [{ lo: ex(1, '1'), hi: ex(2, '2'), lower: fo((x) => 1 / x, '\\frac{1}{x}', '1/x'), upper: fo((x) => x * x, 'x^2', 'x²') }],
    byY: [
      { lo: ex(0.5, '\\frac{1}{2}', '1/2'), hi: ex(1, '1'), lower: fo((y) => 1 / y, '\\frac{1}{y}', '1/y'), upper: two },
      { lo: ex(1, '1'), hi: ex(4, '4'), lower: fo((y) => Math.sqrt(y), '\\sqrt{y}', '√y'), upper: two },
    ],
    area: ex(7 / 3 - Math.log(2), '\\frac{7}{3}-\\ln 2', '7/3 − ln 2'),
    box: [1, 2, 0.5, 4],
    boxTex: ['1', '2', '\\frac{1}{2}', '4'],
    boundary: [graphY((x) => 1 / x, 1, 2), seg([2, 0.5], [2, 4]), graphY((x) => x * x, 2, 1)],
    step: 0.05,
  },
};

export const pieces = (id: RegionId, order: Order): readonly Piece[] => (order === 'x' ? DG[id].byX : DG[id].byY);

/** the range of the outer variable in the order: [first piece's lo, last piece's hi] */
export function regionRange(id: RegionId, order: Order): [number, number] {
  const ps = pieces(id, order);
  return [ps[0].lo.value, ps[ps.length - 1].hi.value];
}

/** the breakpoints of the order's description (where consecutive pieces meet); empty for one piece */
export const breakpoints = (id: RegionId, order: Order): number[] => pieces(id, order).slice(1).map((p) => p.lo.value);

/** the order whose description needs two pieces, or null */
export function twoPieceOrder(id: RegionId): Order | null {
  if (DG[id].byX.length > 1) return 'x';
  if (DG[id].byY.length > 1) return 'y';
  return null;
}

export interface Strip {
  /** the index of the piece (a breakpoint belongs to the piece below it) */
  readonly piece: number;
  /** the inner limits at s, as numbers */
  readonly lo: number;
  readonly hi: number;
  readonly lower: Formula;
  readonly upper: Formula;
  /** hi − lo */
  readonly length: number;
}

const TOL = 1e-12;

/** the strip at x = s (order 'x') or y = s (order 'y'): its ends and their formulas; null outside the outer range */
export function regionAt(id: RegionId, order: Order, s: number): Strip | null {
  const ps = pieces(id, order);
  for (let k = 0; k < ps.length; k++) {
    const p = ps[k];
    if (s >= p.lo.value - TOL && s <= p.hi.value + TOL) {
      const lo = p.lower.fn(s);
      const hi = p.upper.fn(s);
      return { piece: k, lo, hi, lower: p.lower, upper: p.upper, length: hi - lo };
    }
  }
  return null;
}

const lim = (s: string) => `{${s}}`;

/** the iterated integral of 1 over the region in the order: \int_0^2\!\int_0^{x^2}dy\,dx (a sum for two pieces) */
export function iteratedTex(id: RegionId, order: Order): string {
  const d = order === 'x' ? 'dy\\,dx' : 'dx\\,dy';
  return pieces(id, order)
    .map((p) => `\\int_${lim(p.lo.tex)}^${lim(p.hi.tex)}\\!\\int_${lim(p.lower.tex)}^${lim(p.upper.tex)}${d}`)
    .join('+');
}

/** a plain-text form of iteratedTex: "∫[0, 2] ∫[0, x²] dy dx" */
export function iteratedText(id: RegionId, order: Order): string {
  const d = order === 'x' ? 'dy dx' : 'dx dy';
  return pieces(id, order)
    .map((p) => `∫[${p.lo.text}, ${p.hi.text}] ∫[${p.lower.text}, ${p.upper.text}] ${d}`)
    .join(' + ');
}

/** the integral of 1 over the bounding rectangle in the order (constant limits) */
export function boxTex(id: RegionId, order: Order): string {
  const [a, b, c, d] = DG[id].boxTex;
  return order === 'x' ? `\\int_${lim(a)}^${lim(b)}\\!\\int_${lim(c)}^${lim(d)}dy\\,dx` : `\\int_${lim(c)}^${lim(d)}\\!\\int_${lim(a)}^${lim(b)}dx\\,dy`;
}

export function boxText(id: RegionId, order: Order): string {
  const t = (v: number) => (v === 0.5 ? '1/2' : String(v));
  const [a, b, c, d] = DG[id].box.map(t);
  return order === 'x' ? `∫[${a}, ${b}] ∫[${c}, ${d}] dy dx` : `∫[${c}, ${d}] ∫[${a}, ${b}] dx dy`;
}

/** the area of the bounding rectangle */
export function boxArea(id: RegionId): number {
  const [a, b, c, d] = DG[id].box;
  return (b - a) * (d - c);
}

/** the boundary sampled as a closed polyline (the last point repeats the first), `per` points per arc */
export function boundaryPoints(id: RegionId, per = 48): Pt[] {
  const out: Pt[] = [];
  for (const arc of DG[id].boundary) {
    for (let k = 0; k < per; k++) out.push(arc.p(arc.t0 + ((arc.t1 - arc.t0) * k) / per));
  }
  out.push(out[0]);
  return out;
}

/* ------------------------------------------------------------------ the tex the figure renders at build time */

/** every tex string the figure shows, by key: f:<id>, val:<id>, A:<id>:<order>, it:<id>:<order>, box:<id>:<order>, area:<id> */
export function doubleTex(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of DR_IDS) {
    const r = DR[id];
    out[`f:${id}`] = `${r.tex},\\quad ${r.rTex}`;
    out[`val:${id}`] = `\\iint_R f\\,dA=${r.value.tex}`;
    for (const o of ['x', 'y'] as const) {
      const A = sliceArea(id, o);
      out[`A:${id}:${o}`] = `A(${o})=${A.integralTex}=${A.tex}`;
    }
  }
  for (const id of DG_IDS) {
    for (const o of ['x', 'y'] as const) {
      out[`it:${id}:${o}`] = `\\iint_D 1\\,dA=${iteratedTex(id, o)}`;
      out[`box:${id}:${o}`] = boxTex(id, o);
    }
    out[`area:${id}`] = `\\iint_D 1\\,dA=${DG[id].area.tex}`;
  }
  return out;
}
