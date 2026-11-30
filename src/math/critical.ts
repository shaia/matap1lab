/**
 * MODEL SPECIFICATION: critical points of a function of two variables and the second-derivative test (lesson 10.7).
 *
 * Objects. A registry CP of presets f(x, y), each with its STORED closed forms f, f_x, f_y, f_xx, f_xy, f_yy (functions and
 * tex strings) and the complete list of its critical points (every solution of ∇f = 0), each with exact coordinates, the
 * exact critical value, A = f_xx, B = f_xy, C = f_yy, D = AC − B² (numbers and tex strings) and the kind of the point.
 * Nothing here is estimated: the figure reads these numbers; finite differences appear in the tests only.
 *
 * Kinds. 'min' / 'max' / 'saddle' are the true behaviour of f at the point. `decided` is whether the second-derivative
 * test decides it (D ≠ 0). The two presets with D = 0 show that the test can be silent: `quartic` x⁴ + y⁴ (a minimum: f ≥ 0)
 * and `monkey` x³ − 3xy² (neither: f = x(x² − 3y²) takes both signs in every neighbourhood and has three ascending and three descending sectors, the monkey saddle), kind 'none'.
 *
 * The quadratic form of the test: Q(Δx, Δy) = AΔx² + 2BΔxΔy + CΔy². Near a critical point f − f₀ ≈ ½Q (order-2 Taylor).
 *   verdict(A, B, C): D > 0 and A > 0 → 'min'; D > 0 and A < 0 → 'max'; D < 0 → 'saddle'; D = 0 → 'undecided'.
 *   nullLines(A, B, C): the directions θ ∈ [0, π) of the lines Q = 0 (the asymptotes of the level hyperbolas): two when D < 0,
 *   one when D = 0 and (A, B, C) ≠ 0, none otherwise. Q(cos θ, sin θ) = M + R cos(2θ − φ) with M = (A + C)/2, R = |((A − C)/2, B)|,
 *   φ = atan2(B, (A − C)/2); the zeros need |M| ≤ R, i.e. D ≤ 0.
 *   taylor1 / taylor2: the linear and the order-2 Taylor polynomial about a critical point or any point `a`:
 *   T₂ = f₀ + f_xΔx + f_yΔy + ½(f_xxΔx² + 2f_xyΔxΔy + f_yyΔy²).
 * Tests: tests/math/critical.test.ts. Every value stored here was checked with sympy (screens/tools/ch10_presets.py).
 */

export type Vec2 = readonly [number, number];
export type Kind = 'min' | 'max' | 'saddle' | 'none';
export type Verdict = 'min' | 'max' | 'saddle' | 'undecided';

export interface CritPoint {
  /** exact coordinates (as doubles of the exact values) */
  readonly p: Vec2;
  readonly ptex: string;
  /** the point as plain unicode text for readouts, e.g. "(−1, −1)" */
  readonly ptext: string;
  readonly value: number;
  readonly valueTex: string;
  readonly A: number;
  readonly B: number;
  readonly C: number;
  readonly D: number;
  readonly ATex: string;
  readonly BTex: string;
  readonly CTex: string;
  readonly DTex: string;
  /** the true behaviour of f at the point */
  readonly kind: Kind;
  /** D ≠ 0: the second-derivative test decides */
  readonly decided: boolean;
}

export interface CritPreset {
  readonly tex: string;
  /** the formula as plain unicode text (for a select and readouts) */
  readonly text: string;
  readonly f: (x: number, y: number) => number;
  readonly fx: (x: number, y: number) => number;
  readonly fy: (x: number, y: number) => number;
  readonly fxx: (x: number, y: number) => number;
  readonly fxy: (x: number, y: number) => number;
  readonly fyy: (x: number, y: number) => number;
  readonly fxTex: string;
  readonly fyTex: string;
  readonly fxxTex: string;
  readonly fxyTex: string;
  readonly fyyTex: string;
  readonly window: { readonly x: Vec2; readonly y: Vec2 };
  readonly points: readonly CritPoint[];
}

const S2 = (a: number): string => (a < 0 ? `−${-a}` : `${a}`);
const pt = (x: number, y: number): string => `(${S2(x)}, ${S2(y)})`;

interface PtSpec {
  p: Vec2;
  ptex: string;
  ptext?: string;
  value: number;
  valueTex: string;
  A: number;
  B: number;
  C: number;
  ATex: string;
  BTex: string;
  CTex: string;
  DTex: string;
  kind: Kind;
}
function mk(s: PtSpec): CritPoint {
  const D = s.A * s.C - s.B * s.B;
  return { ...s, ptext: s.ptext ?? pt(s.p[0], s.p[1]), D, decided: Math.abs(D) > 1e-12 };
}
/** a point with integer data: the tex strings follow from the numbers */
const ip = (x: number, y: number, value: number, A: number, B: number, C: number, kind: Kind): CritPoint =>
  mk({
    p: [x, y],
    ptex: `(${x},\\,${y})`,
    value,
    valueTex: String(value),
    A,
    B,
    C,
    ATex: String(A),
    BTex: String(B),
    CTex: String(C),
    DTex: String(A * C - B * B),
    kind,
  });

const E = Math.E;
const gauss = (x: number, y: number) => Math.exp(-(x * x + y * y) / 2);

export const CP = {
  notes: {
    tex: 'x^2+y^2-xy+x+y',
    text: 'x² + y² − xy + x + y',
    f: (x, y) => x * x + y * y - x * y + x + y,
    fx: (x, y) => 2 * x - y + 1,
    fy: (x, y) => 2 * y - x + 1,
    fxx: () => 2,
    fxy: () => -1,
    fyy: () => 2,
    fxTex: '2x-y+1',
    fyTex: '2y-x+1',
    fxxTex: '2',
    fxyTex: '-1',
    fyyTex: '2',
    window: { x: [-3, 2], y: [-3, 2] },
    points: [ip(-1, -1, -1, 2, -1, 2, 'min')],
  },
  cubic3: {
    tex: 'x^3+y^3-3xy',
    text: 'x³ + y³ − 3xy',
    f: (x, y) => x ** 3 + y ** 3 - 3 * x * y,
    fx: (x, y) => 3 * x * x - 3 * y,
    fy: (x, y) => 3 * y * y - 3 * x,
    fxx: (x) => 6 * x,
    fxy: () => -3,
    fyy: (_x, y) => 6 * y,
    fxTex: '3x^2-3y',
    fyTex: '3y^2-3x',
    fxxTex: '6x',
    fxyTex: '-3',
    fyyTex: '6y',
    window: { x: [-1.5, 2], y: [-1.5, 2] },
    points: [ip(0, 0, 0, 0, -3, 0, 'saddle'), ip(1, 1, -1, 6, -3, 6, 'min')],
  },
  four: {
    tex: 'x^3-12x+y^3-3y',
    text: 'x³ − 12x + y³ − 3y',
    f: (x, y) => x ** 3 - 12 * x + y ** 3 - 3 * y,
    fx: (x) => 3 * x * x - 12,
    fy: (_x, y) => 3 * y * y - 3,
    fxx: (x) => 6 * x,
    fxy: () => 0,
    fyy: (_x, y) => 6 * y,
    fxTex: '3x^2-12',
    fyTex: '3y^2-3',
    fxxTex: '6x',
    fxyTex: '0',
    fyyTex: '6y',
    window: { x: [-3.5, 3.5], y: [-2.5, 2.5] },
    points: [
      ip(2, 1, -18, 12, 0, 6, 'min'),
      ip(-2, -1, 18, -12, 0, -6, 'max'),
      ip(2, -1, -14, 12, 0, -6, 'saddle'),
      ip(-2, 1, 14, -12, 0, 6, 'saddle'),
    ],
  },
  xye: {
    tex: 'xy\\,e^{-(x^2+y^2)/2}',
    text: 'xy·e^(−(x² + y²)/2)',
    f: (x, y) => x * y * gauss(x, y),
    fx: (x, y) => y * (1 - x * x) * gauss(x, y),
    fy: (x, y) => x * (1 - y * y) * gauss(x, y),
    fxx: (x, y) => x * y * (x * x - 3) * gauss(x, y),
    fxy: (x, y) => (1 - x * x) * (1 - y * y) * gauss(x, y),
    fyy: (x, y) => x * y * (y * y - 3) * gauss(x, y),
    fxTex: 'y(1-x^2)\\,e^{-(x^2+y^2)/2}',
    fyTex: 'x(1-y^2)\\,e^{-(x^2+y^2)/2}',
    fxxTex: 'xy(x^2-3)\\,e^{-(x^2+y^2)/2}',
    fxyTex: '(1-x^2)(1-y^2)\\,e^{-(x^2+y^2)/2}',
    fyyTex: 'xy(y^2-3)\\,e^{-(x^2+y^2)/2}',
    window: { x: [-2.5, 2.5], y: [-2.5, 2.5] },
    points: [
      ip(0, 0, 0, 0, 1, 0, 'saddle'),
      mk({ p: [1, 1], ptex: '(1,\\,1)', value: 1 / E, valueTex: '\\frac{1}{e}', A: -2 / E, B: 0, C: -2 / E, ATex: '-\\frac{2}{e}', BTex: '0', CTex: '-\\frac{2}{e}', DTex: '\\frac{4}{e^{2}}', kind: 'max' }),
      mk({ p: [-1, -1], ptex: '(-1,\\,-1)', value: 1 / E, valueTex: '\\frac{1}{e}', A: -2 / E, B: 0, C: -2 / E, ATex: '-\\frac{2}{e}', BTex: '0', CTex: '-\\frac{2}{e}', DTex: '\\frac{4}{e^{2}}', kind: 'max' }),
      mk({ p: [1, -1], ptex: '(1,\\,-1)', value: -1 / E, valueTex: '-\\frac{1}{e}', A: 2 / E, B: 0, C: 2 / E, ATex: '\\frac{2}{e}', BTex: '0', CTex: '\\frac{2}{e}', DTex: '\\frac{4}{e^{2}}', kind: 'min' }),
      mk({ p: [-1, 1], ptex: '(-1,\\,1)', value: -1 / E, valueTex: '-\\frac{1}{e}', A: 2 / E, B: 0, C: 2 / E, ATex: '\\frac{2}{e}', BTex: '0', CTex: '\\frac{2}{e}', DTex: '\\frac{4}{e^{2}}', kind: 'min' }),
    ],
  },
  quartic: {
    tex: 'x^4+y^4',
    text: 'x⁴ + y⁴',
    f: (x, y) => x ** 4 + y ** 4,
    fx: (x) => 4 * x ** 3,
    fy: (_x, y) => 4 * y ** 3,
    fxx: (x) => 12 * x * x,
    fxy: () => 0,
    fyy: (_x, y) => 12 * y * y,
    fxTex: '4x^3',
    fyTex: '4y^3',
    fxxTex: '12x^2',
    fxyTex: '0',
    fyyTex: '12y^2',
    window: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
    points: [ip(0, 0, 0, 0, 0, 0, 'min')],
  },
  monkey: {
    tex: 'x^3-3xy^2',
    text: 'x³ − 3xy²',
    f: (x, y) => x ** 3 - 3 * x * y * y,
    fx: (x, y) => 3 * x * x - 3 * y * y,
    fy: (x, y) => -6 * x * y,
    fxx: (x) => 6 * x,
    fxy: (_x, y) => -6 * y,
    fyy: (x) => -6 * x,
    fxTex: '3x^2-3y^2',
    fyTex: '-6xy',
    fxxTex: '6x',
    fxyTex: '-6y',
    fyyTex: '-6x',
    window: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
    points: [ip(0, 0, 0, 0, 0, 0, 'none')],
  },
} as const satisfies Record<string, CritPreset>;

export type CpId = keyof typeof CP;
export const CP_IDS = Object.keys(CP) as CpId[];
export const isCpId = (x: unknown): x is CpId => typeof x === 'string' && x in CP;

/** the quadratic form Q(Δx, Δy) = AΔx² + 2BΔxΔy + CΔy² */
export const quadForm = (A: number, B: number, C: number, dx: number, dy: number): number => A * dx * dx + 2 * B * dx * dy + C * dy * dy;

/** D = AC − B² */
export const discriminant = (A: number, B: number, C: number): number => A * C - B * B;

/** the second-derivative test on A, B, C */
export function verdict(A: number, B: number, C: number): Verdict {
  const D = discriminant(A, B, C);
  if (Math.abs(D) < 1e-12) return 'undecided';
  if (D < 0) return 'saddle';
  return A > 0 ? 'min' : 'max';
}

/** the directions θ ∈ [0, π) of the lines where Q = 0 (see the model specification) */
export function nullLines(A: number, B: number, C: number): number[] {
  const M = (A + C) / 2;
  const R = Math.hypot((A - C) / 2, B);
  if (R < 1e-12) return [];
  const ratio = -M / R;
  if (ratio > 1 + 1e-12 || ratio < -1 - 1e-12) return [];
  const phi = Math.atan2(B, (A - C) / 2);
  const w = Math.acos(Math.max(-1, Math.min(1, ratio)));
  const norm = (a: number) => ((a % Math.PI) + Math.PI) % Math.PI;
  const a1 = norm((phi + w) / 2);
  const a2 = norm((phi - w) / 2);
  const d = Math.min(Math.abs(a1 - a2), Math.PI - Math.abs(a1 - a2));
  return d < 1e-9 ? [a1] : [a1, a2].sort((u, v) => u - v);
}

/** the linear Taylor polynomial of preset `id` about a: f(a) + f_x(a)Δx + f_y(a)Δy */
export function taylor1(id: CpId, a: Vec2, dx: number, dy: number): number {
  const s: CritPreset = CP[id];
  return s.f(a[0], a[1]) + s.fx(a[0], a[1]) * dx + s.fy(a[0], a[1]) * dy;
}

/** the order-2 Taylor polynomial of preset `id` about a */
export function taylor2(id: CpId, a: Vec2, dx: number, dy: number): number {
  const s: CritPreset = CP[id];
  return taylor1(id, a, dx, dy) + 0.5 * quadForm(s.fxx(a[0], a[1]), s.fxy(a[0], a[1]), s.fyy(a[0], a[1]), dx, dy);
}

/** Hebrew names of the kinds, for readouts */
export const KIND_HE: Record<Verdict | Kind, string> = {
  min: 'מינימום מקומי',
  max: 'מקסימום מקומי',
  saddle: 'נקודת אוכף',
  none: 'לא מינימום ולא מקסימום (אוכף קוף)',
  undecided: 'D = 0: המבחן לא מכריע',
};
