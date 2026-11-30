/**
 * MODEL SPECIFICATION: absolute extrema on a closed bounded region (lesson 10.8) and extrema under a constraint, Lagrange
 * multipliers (lesson 10.9).
 *
 * Region problems (registry RG). A function f(x, y) with stored closed forms f, f_x, f_y on a closed bounded plane region: a
 * polygon (kind 'poly', its vertices in order) or a disk (kind 'disk'). The BOUNDARY is a list of pieces in order; each piece
 * has a parametrisation r(u), a range for u, the restricted function f(r(u)) as a stored closed form `fOn(u)` (also as text and
 * tex), and an `offset`: the boundary is parametrised globally by s, a polygon edge i by s = i + u (u ∈ [0, 1], so the corners
 * are the integers) and the disk by s = φ ∈ [0, 2π]. The CANDIDATES of the recipe of 10.8 are stored exactly: the interior
 * critical points (∇f = 0 inside), the critical points of f(r(u)) on each piece (`edge`) and the corners. A critical point of
 * f outside the region is listed with `inside: false` (it is not a candidate). `max` and `min` are the exact extreme values
 * and the points where they are attained. Nothing is estimated: finite sampling appears in the tests only.
 *
 * Lagrange problems (registry LG). A function f and a constraint curve g(x, y) = 0 with stored closed forms f, f_x, f_y, g, g_x,
 * g_y and a parametrisation r(s) of the curve (a closed curve for the ellipses and circles, a segment of the line for
 * `line-dist`). `points` are ALL the solutions of ∇f = λ∇g, g = 0 with ∇g ≠ 0, each with the exact multiplier λ and the exact
 * value f; at such a point f(r(s)) is stationary along the curve. `max` / `min` are the exact extreme values on the curve, or
 * null when not attained (a line is unbounded, so x² + y² has no maximum on it).
 *   fAlong(id, s) = f(r(s)).  meetPoints(id, c): the points where the level curve f = c meets the constraint (sign changes of
 *   f(r(s)) − c on a fine sample, refined by bisection: a probe, labelled as such in the figure; closed curves wrap).
 *   touching(id, c): 'max' / 'min' when c is within 0.01 of the exact extreme value, else null (the sweep's "the line touches").
 *   gradAngle(id, s): the angle in degrees between ∇f and ∇g at r(s) (null when one of them is 0): 0 or 180 at a Lagrange point.
 * Tests: tests/math/extrema.test.ts. The values were computed with sympy (screens/tools/ch10_presets.py, 2026-11-29); the
 * disk example's boundary function and the exact extremes ±√101/2 of 5x + y on the ellipse correct the lecture notes' slips.
 */

import { bisect, centralDiff } from '~/math/analysis';

export type Vec2 = readonly [number, number];
export type Source = 'interior' | 'edge' | 'corner';

const TAU = 2 * Math.PI;
const S2 = Math.SQRT2;
const mn = (s: string) => s.replace(/-/g, '−');
const r3 = (x: number) => mn(String(Number(x.toFixed(3))));
const ptx = (p: Vec2) => `(${r3(p[0])}, ${r3(p[1])})`;

/* ------------------------------------------------------------------------------------------------ region problems */

export interface Piece {
  /** the piece named for the learner (Hebrew), e.g. "הצלע y = 0" */
  readonly label: string;
  /** the name of the local parameter */
  readonly param: 'u' | 'φ';
  /** r(u) as text and tex */
  readonly rText: string;
  readonly rTex: string;
  /** the restricted function f(r(u)) as text and tex */
  readonly fText: string;
  readonly fTex: string;
  /** the first s of the piece and the range of the local parameter */
  readonly offset: number;
  readonly range: Vec2;
  readonly r: (u: number) => Vec2;
  /** the restricted function, a stored closed form independent of r and f */
  readonly fOn: (u: number) => number;
}

export interface Candidate {
  readonly p: Vec2;
  readonly ptex: string;
  readonly ptext: string;
  readonly value: number;
  readonly valueTex: string;
  readonly valueText: string;
  readonly source: Source;
  /** the point is in the closed region (false: a critical point of f outside, not a candidate) */
  readonly inside: boolean;
  /** the global boundary parameter of an edge or corner candidate, null for an interior one */
  readonly s: number | null;
  /** the index of the piece an edge or corner candidate lies on, null for an interior one */
  readonly piece: number | null;
}

export interface Extreme {
  readonly value: number;
  readonly valueTex: string;
  readonly valueText: string;
  readonly points: readonly Vec2[];
  /** a remark in Hebrew when the extreme is attained on more than the listed points */
  readonly note?: string;
}

export type Region = { readonly kind: 'poly'; readonly vertices: readonly Vec2[] } | { readonly kind: 'disk'; readonly centre: Vec2; readonly radius: number };

export interface RegionProblem {
  readonly tex: string;
  readonly regionTex: string;
  /** the function and the region as plain text (for the select) */
  readonly text: string;
  /** the formula of f alone (LTR math), and the region as a Hebrew phrase plus an LTR math chunk (for readouts) */
  readonly fText: string;
  readonly regionWords: string;
  readonly regionMath: string;
  readonly f: (x: number, y: number) => number;
  readonly fx: (x: number, y: number) => number;
  readonly fy: (x: number, y: number) => number;
  readonly region: Region;
  readonly window: { readonly x: Vec2; readonly y: Vec2 };
  readonly boundary: readonly Piece[];
  /** every critical point of f in the plane, with whether it is in the closed region */
  readonly critical: readonly { readonly p: Vec2; readonly inside: boolean }[];
  readonly candidates: readonly Candidate[];
  readonly max: Extreme;
  readonly min: Extreme;
}

const cand = (p: Vec2, value: number, valueTex: string, valueText: string, source: Source, s: number | null, piece: number | null, inside = true, ptexOverride?: string, ptextOverride?: string): Candidate => ({
  p,
  ptex: ptexOverride ?? `(${p[0]},\\,${p[1]})`,
  ptext: ptextOverride ?? ptx(p),
  value,
  valueTex,
  valueText: mn(valueText),
  source,
  inside,
  s,
  piece,
});
const edge = (p: Vec2, v: number, vt: string, vx: string, s: number, piece: number, tex?: string, text?: string) => cand(p, v, vt, vx, 'edge', s, piece, true, tex, text);
const corner = (p: Vec2, v: number, vt: string, vx: string, s: number, piece: number) => cand(p, v, vt, vx, 'corner', s, piece);
const inner = (p: Vec2, v: number, vt: string, vx: string, inside = true) => cand(p, v, vt, vx, 'interior', null, null, inside);

/** the edges of a polygon: edge i from vertex i to vertex i + 1, local u ∈ [0, 1], s = i + u */
function edgePiece(i: number, a: Vec2, b: Vec2, label: string, rText: string, rTex: string, fText: string, fTex: string, fOn: (u: number) => number): Piece {
  return { label, param: 'u', rText, rTex, fText, fTex, offset: i, range: [0, 1], r: (u) => [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])], fOn };
}
const circlePiece = (fText: string, fTex: string, fOn: (u: number) => number): Piece => ({
  label: 'המעגל x² + y² = 1',
  param: 'φ',
  rText: '(cos φ, sin φ)',
  rTex: '(\\cos\\varphi,\\,\\sin\\varphi)',
  fText,
  fTex,
  offset: 0,
  range: [0, TAU],
  r: (u) => [Math.cos(u), Math.sin(u)],
  fOn,
});

const fNotes = (x: number, y: number) => x * x + y * y - x * y + x + y;
const V_TRI: readonly Vec2[] = [
  [0, 0],
  [-3, 0],
  [0, -3],
];
const V_RECT: readonly Vec2[] = [
  [0, 0],
  [3, 0],
  [3, 3],
  [0, 3],
];
const V_XY: readonly Vec2[] = [
  [0, 0],
  [3, 0],
  [0, 3],
];

export const RG = {
  'notes-tri': {
    tex: 'x^2+y^2-xy+x+y',
    regionTex: '\\text{triangle }(0,0),(-3,0),(0,-3)',
    text: 'x² + y² − xy + x + y על המשולש (0, 0), (−3, 0), (0, −3)',
    fText: 'x² + y² − xy + x + y',
    regionWords: 'משולש שקודקודיו',
    regionMath: '(0, 0), (−3, 0), (0, −3)',
    f: fNotes,
    fx: (x, y) => 2 * x - y + 1,
    fy: (x, y) => 2 * y - x + 1,
    region: { kind: 'poly', vertices: V_TRI },
    window: { x: [-3.8, 0.8], y: [-3.8, 0.8] },
    boundary: [
      edgePiece(0, V_TRI[0], V_TRI[1], 'הצלע y = 0', '(−3u, 0)', '(-3u,\\,0)', '9u² − 3u', '9u^2-3u', (u) => 9 * u * u - 3 * u),
      edgePiece(1, V_TRI[1], V_TRI[2], 'הצלע x + y = −3', '(−3 + 3u, −3u)', '(-3+3u,\\,-3u)', '27u² − 27u + 6', '27u^2-27u+6', (u) => 27 * u * u - 27 * u + 6),
      edgePiece(2, V_TRI[2], V_TRI[0], 'הצלע x = 0', '(0, −3 + 3u)', '(0,\\,-3+3u)', '9u² − 15u + 6', '9u^2-15u+6', (u) => 9 * u * u - 15 * u + 6),
    ],
    critical: [{ p: [-1, -1], inside: true }],
    candidates: [
      inner([-1, -1], -1, '-1', '−1'),
      edge([-0.5, 0], -0.25, '-\\frac14', '−¼', 1 / 6, 0, '(-\\frac12,\\,0)', '(−½, 0)'),
      edge([-1.5, -1.5], -0.75, '-\\frac34', '−¾', 1.5, 1, '(-\\frac32,\\,-\\frac32)', '(−3/2, −3/2)'),
      edge([0, -0.5], -0.25, '-\\frac14', '−¼', 2 + 5 / 6, 2, '(0,\\,-\\frac12)', '(0, −½)'),
      corner([0, 0], 0, '0', '0', 0, 0),
      corner([-3, 0], 6, '6', '6', 1, 1),
      corner([0, -3], 6, '6', '6', 2, 2),
    ],
    max: { value: 6, valueTex: '6', valueText: '6', points: [[-3, 0], [0, -3]] },
    min: { value: -1, valueTex: '-1', valueText: '−1', points: [[-1, -1]] },
  },
  'notes-disk': {
    tex: 'x^2+y^2-xy+x+y',
    regionTex: 'x^2+y^2\\le 1',
    text: 'x² + y² − xy + x + y על x² + y² ≤ 1',
    fText: 'x² + y² − xy + x + y',
    regionWords: 'הדיסק',
    regionMath: 'x² + y² ≤ 1',
    f: fNotes,
    fx: (x, y) => 2 * x - y + 1,
    fy: (x, y) => 2 * y - x + 1,
    region: { kind: 'disk', centre: [0, 0], radius: 1 },
    window: { x: [-2, 2], y: [-2, 2] },
    boundary: [circlePiece('1 − cos φ sin φ + cos φ + sin φ', '1-\\cos\\varphi\\sin\\varphi+\\cos\\varphi+\\sin\\varphi', (u) => 1 - Math.cos(u) * Math.sin(u) + Math.cos(u) + Math.sin(u))],
    critical: [{ p: [-1, -1], inside: false }],
    candidates: [
      inner([-1, -1], -1, '-1', '−1', false),
      edge([1, 0], 2, '2', '2', 0, 0, '(1,\\,0)', '(1, 0)'),
      edge([0, 1], 2, '2', '2', Math.PI / 2, 0, '(0,\\,1)', '(0, 1)'),
      edge([S2 / 2, S2 / 2], 0.5 + S2, '\\frac12+\\sqrt2', '½ + √2', Math.PI / 4, 0, '(\\frac{\\sqrt2}{2},\\,\\frac{\\sqrt2}{2})', '(√2/2, √2/2)'),
      edge([-S2 / 2, -S2 / 2], 0.5 - S2, '\\frac12-\\sqrt2', '½ − √2', (5 * Math.PI) / 4, 0, '(-\\frac{\\sqrt2}{2},\\,-\\frac{\\sqrt2}{2})', '(−√2/2, −√2/2)'),
    ],
    max: { value: 2, valueTex: '2', valueText: '2', points: [[1, 0], [0, 1]] },
    min: { value: 0.5 - S2, valueTex: '\\frac12-\\sqrt2', valueText: '½ − √2', points: [[-S2 / 2, -S2 / 2]] },
  },
  rect: {
    tex: 'x^2-2x+y^2-4y',
    regionTex: '[0,3]\\times[0,3]',
    text: 'x² − 2x + y² − 4y על [0, 3] × [0, 3]',
    fText: 'x² − 2x + y² − 4y',
    regionWords: 'המלבן',
    regionMath: '[0, 3] × [0, 3]',
    f: (x, y) => x * x - 2 * x + y * y - 4 * y,
    fx: (x) => 2 * x - 2,
    fy: (_x, y) => 2 * y - 4,
    region: { kind: 'poly', vertices: V_RECT },
    window: { x: [-0.8, 3.8], y: [-0.8, 3.8] },
    boundary: [
      edgePiece(0, V_RECT[0], V_RECT[1], 'הצלע y = 0', '(3u, 0)', '(3u,\\,0)', '9u² − 6u', '9u^2-6u', (u) => 9 * u * u - 6 * u),
      edgePiece(1, V_RECT[1], V_RECT[2], 'הצלע x = 3', '(3, 3u)', '(3,\\,3u)', '9u² − 12u + 3', '9u^2-12u+3', (u) => 9 * u * u - 12 * u + 3),
      edgePiece(2, V_RECT[2], V_RECT[3], 'הצלע y = 3', '(3 − 3u, 3)', '(3-3u,\\,3)', '9u² − 12u', '9u^2-12u', (u) => 9 * u * u - 12 * u),
      edgePiece(3, V_RECT[3], V_RECT[0], 'הצלע x = 0', '(0, 3 − 3u)', '(0,\\,3-3u)', '9u² − 6u − 3', '9u^2-6u-3', (u) => 9 * u * u - 6 * u - 3),
    ],
    critical: [{ p: [1, 2], inside: true }],
    candidates: [
      inner([1, 2], -5, '-5', '−5'),
      edge([1, 0], -1, '-1', '−1', 1 / 3, 0),
      edge([3, 2], -1, '-1', '−1', 1 + 2 / 3, 1),
      edge([1, 3], -4, '-4', '−4', 2 + 2 / 3, 2),
      edge([0, 2], -4, '-4', '−4', 3 + 1 / 3, 3),
      corner([0, 0], 0, '0', '0', 0, 0),
      corner([3, 0], 3, '3', '3', 1, 1),
      corner([3, 3], 0, '0', '0', 2, 2),
      corner([0, 3], -3, '-3', '−3', 3, 3),
    ],
    max: { value: 3, valueTex: '3', valueText: '3', points: [[3, 0]] },
    min: { value: -5, valueTex: '-5', valueText: '−5', points: [[1, 2]] },
  },
  'saddle-disk': {
    tex: 'x^2-y^2',
    regionTex: 'x^2+y^2\\le 1',
    text: 'x² − y² על x² + y² ≤ 1',
    fText: 'x² − y²',
    regionWords: 'הדיסק',
    regionMath: 'x² + y² ≤ 1',
    f: (x, y) => x * x - y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => -2 * y,
    region: { kind: 'disk', centre: [0, 0], radius: 1 },
    window: { x: [-1.6, 1.6], y: [-1.6, 1.6] },
    boundary: [circlePiece('cos 2φ', '\\cos 2\\varphi', (u) => Math.cos(2 * u))],
    critical: [{ p: [0, 0], inside: true }],
    candidates: [
      inner([0, 0], 0, '0', '0'),
      edge([1, 0], 1, '1', '1', 0, 0),
      edge([0, 1], -1, '-1', '−1', Math.PI / 2, 0),
      edge([-1, 0], 1, '1', '1', Math.PI, 0),
      edge([0, -1], -1, '-1', '−1', (3 * Math.PI) / 2, 0),
    ],
    max: { value: 1, valueTex: '1', valueText: '1', points: [[1, 0], [-1, 0]] },
    min: { value: -1, valueTex: '-1', valueText: '−1', points: [[0, 1], [0, -1]] },
  },
  'xy-tri': {
    tex: 'xy',
    regionTex: '\\text{triangle }(0,0),(3,0),(0,3)',
    text: 'xy על המשולש (0, 0), (3, 0), (0, 3)',
    fText: 'xy',
    regionWords: 'משולש שקודקודיו',
    regionMath: '(0, 0), (3, 0), (0, 3)',
    f: (x, y) => x * y,
    fx: (_x, y) => y,
    fy: (x) => x,
    region: { kind: 'poly', vertices: V_XY },
    window: { x: [-0.6, 3.6], y: [-0.6, 3.6] },
    boundary: [
      edgePiece(0, V_XY[0], V_XY[1], 'הצלע y = 0', '(3u, 0)', '(3u,\\,0)', '0', '0', () => 0),
      edgePiece(1, V_XY[1], V_XY[2], 'הצלע x + y = 3', '(3 − 3u, 3u)', '(3-3u,\\,3u)', '9u − 9u²', '9u-9u^2', (u) => 9 * u - 9 * u * u),
      edgePiece(2, V_XY[2], V_XY[0], 'הצלע x = 0', '(0, 3 − 3u)', '(0,\\,3-3u)', '0', '0', () => 0),
    ],
    critical: [{ p: [0, 0], inside: true }],
    candidates: [
      edge([1.5, 1.5], 2.25, '\\frac94', '9/4', 1.5, 1, '(\\frac32,\\,\\frac32)', '(3/2, 3/2)'),
      corner([0, 0], 0, '0', '0', 0, 0),
      corner([3, 0], 0, '0', '0', 1, 1),
      corner([0, 3], 0, '0', '0', 2, 2),
    ],
    max: { value: 2.25, valueTex: '\\frac94', valueText: '9/4', points: [[1.5, 1.5]] },
    min: { value: 0, valueTex: '0', valueText: '0', points: [[0, 0], [3, 0], [0, 3]], note: 'המינימום מתקבל גם בכל נקודה של שתי הצלעות הניצבות' },
  },
} as const satisfies Record<string, RegionProblem>;

export type RgId = keyof typeof RG;
export const RG_IDS = Object.keys(RG) as RgId[];
export const isRgId = (x: unknown): x is RgId => typeof x === 'string' && x in RG;

/** the length of the global boundary parameter: the number of edges of a polygon, 2π for the disk */
export function boundaryTotal(id: RgId): number {
  const reg: Region = RG[id].region;
  return reg.kind === 'disk' ? TAU : reg.vertices.length;
}

/** the piece, the local parameter and the point at the global parameter s (clamped to [0, total]) */
export function pointAtS(id: RgId, s: number): { piece: number; u: number; p: Vec2 } {
  const pieces: readonly Piece[] = RG[id].boundary;
  const total = boundaryTotal(id);
  const sc = Math.max(0, Math.min(total, s));
  const piece = Math.min(pieces.length - 1, Math.floor(sc + 1e-12));
  const u = pieces[piece].range[0] + (sc - pieces[piece].offset);
  return { piece, u, p: pieces[piece].r(u) };
}

/** f at the boundary point of parameter s */
export function fAtS(id: RgId, s: number): number {
  const q = pointAtS(id, s);
  return RG[id].f(q.p[0], q.p[1]);
}

/** the closed region contains (x, y) (within `tol`) */
export function inRegion(id: RgId, x: number, y: number, tol = 1e-9): boolean {
  const reg: Region = RG[id].region;
  if (reg.kind === 'disk') return Math.hypot(x - reg.centre[0], y - reg.centre[1]) <= reg.radius + tol;
  // a convex polygon with vertices in order: (x, y) is on the same side of every edge (or on it)
  let pos = false;
  let neg = false;
  const n = reg.vertices.length;
  for (let i = 0; i < n; i++) {
    const a = reg.vertices[i];
    const b = reg.vertices[(i + 1) % n];
    const cr = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (cr > tol) pos = true;
    if (cr < -tol) neg = true;
  }
  return !(pos && neg);
}

/** the parameter s of the boundary point nearest (x, y), by a fine sample (for dragging along the boundary) */
export function nearestS(id: RgId, x: number, y: number, samples = 720): number {
  const total = boundaryTotal(id);
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i <= samples; i++) {
    const s = (total * i) / samples;
    const q = pointAtS(id, s).p;
    const d = (q[0] - x) ** 2 + (q[1] - y) ** 2;
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}

/** the corners of the boundary as values of s (dotted verticals in the graph of f along the boundary) */
export function cornerS(id: RgId): number[] {
  const reg: Region = RG[id].region;
  return reg.kind === 'disk' ? [] : reg.vertices.map((_, i) => i);
}

/** the candidates that count (those in the closed region) */
export const counted = (id: RgId): readonly Candidate[] => RG[id].candidates.filter((c) => c.inside);

/* ------------------------------------------------------------------------------------------------ Lagrange problems */

export interface LPoint {
  readonly p: Vec2;
  readonly ptex: string;
  readonly ptext: string;
  readonly lambda: number;
  readonly lambdaTex: string;
  readonly lambdaText: string;
  readonly value: number;
  readonly valueTex: string;
  readonly valueText: string;
  /** the curve parameter of the point */
  readonly s: number;
}

export interface LExtreme {
  readonly value: number;
  readonly valueTex: string;
  readonly valueText: string;
}

export interface LagrangeProblem {
  readonly tex: string;
  readonly gTex: string;
  /** f, g and the constraint as plain text */
  readonly text: string;
  readonly gText: string;
  readonly f: (x: number, y: number) => number;
  readonly fx: (x: number, y: number) => number;
  readonly fy: (x: number, y: number) => number;
  readonly g: (x: number, y: number) => number;
  readonly gx: (x: number, y: number) => number;
  readonly gy: (x: number, y: number) => number;
  readonly r: (s: number) => Vec2;
  readonly range: Vec2;
  readonly closed: boolean;
  readonly window: { readonly x: Vec2; readonly y: Vec2 };
  /** the slider range of the level c in the sweep, and its default; the default s */
  readonly cRange: Vec2;
  readonly c0: number;
  readonly s0: number;
  readonly points: readonly LPoint[];
  readonly max: LExtreme | null;
  readonly min: LExtreme;
}

const sOfEllipse = (b: number) => (p: Vec2): number => {
  const a = Math.atan2(p[1] / b, p[0]);
  return a < 0 ? a + TAU : a;
};

function lp(p: Vec2, ptex: string, ptext: string, lambda: number, lambdaTex: string, lambdaText: string, value: number, valueTex: string, valueText: string, s: number): LPoint {
  return { p, ptex, ptext: mn(ptext), lambda, lambdaTex, lambdaText: mn(lambdaText), value, valueTex, valueText: mn(valueText), s };
}

const S13 = Math.sqrt(13);
const S101 = Math.sqrt(101);

/** the four Lagrange points of x² + y² + xy on x² + 4y² = 1: x = ty, y = ±1/√(t² + 4), t = 3 ± √13, λ = (5 ± √13)/8 */
function quadPoints(): LPoint[] {
  const out: LPoint[] = [];
  const sOf = sOfEllipse(0.5);
  for (const sg of [1, -1] as const) {
    const t = 3 + sg * S13;
    const lam = (5 + sg * S13) / 8;
    const root = sg === 1 ? '26+6\\sqrt{13}' : '26-6\\sqrt{13}';
    const tt = sg === 1 ? '3+\\sqrt{13}' : '3-\\sqrt{13}';
    const lt = sg === 1 ? '\\frac{5+\\sqrt{13}}{8}' : '\\frac{5-\\sqrt{13}}{8}';
    const lx = sg === 1 ? '(5 + √13)/8' : '(5 − √13)/8';
    for (const sy of [1, -1] as const) {
      const y = sy / Math.sqrt(t * t + 4);
      const p: Vec2 = [t * y, y];
      const sgn = sy === 1 ? '' : '-';
      out.push(lp(p, `\\left(${sgn}\\frac{${tt}}{\\sqrt{${root}}},\\,${sgn}\\frac{1}{\\sqrt{${root}}}\\right)`, `≈ ${ptx(p)}`, lam, lt, lx, lam, lt, lx, sOf(p)));
    }
  }
  return out;
}

function linPoints(): LPoint[] {
  const out: LPoint[] = [];
  const sOf = sOfEllipse(0.5);
  for (const sg of [1, -1] as const) {
    const p: Vec2 = [(sg * 10) / S101, (sg * 1) / (2 * S101)];
    const sgn = sg === 1 ? '' : '-';
    out.push(
      lp(
        p,
        `\\left(${sgn}\\frac{10}{\\sqrt{101}},\\,${sgn}\\frac{1}{2\\sqrt{101}}\\right)`,
        `${sg === 1 ? '' : '−'}(10/√101, 1/(2√101)) ≈ ${ptx(p)}`,
        (sg * S101) / 4,
        `${sgn}\\frac{\\sqrt{101}}{4}`,
        `${sg === 1 ? '' : '−'}√101/4`,
        (sg * S101) / 2,
        `${sgn}\\frac{\\sqrt{101}}{2}`,
        `${sg === 1 ? '' : '−'}√101/2`,
        sOf(p),
      ),
    );
  }
  return out;
}

export const LG = {
  'notes-quad': {
    tex: 'x^2+y^2+xy',
    gTex: 'x^2+4y^2-1',
    text: 'x² + y² + xy',
    gText: 'x² + 4y² = 1',
    f: (x, y) => x * x + y * y + x * y,
    fx: (x, y) => 2 * x + y,
    fy: (x, y) => 2 * y + x,
    g: (x, y) => x * x + 4 * y * y - 1,
    gx: (x) => 2 * x,
    gy: (_x, y) => 8 * y,
    r: (s) => [Math.cos(s), Math.sin(s) / 2],
    range: [0, TAU],
    closed: true,
    window: { x: [-1.6, 1.6], y: [-1.2, 1.2] },
    cRange: [0, 1.3],
    c0: 0.6,
    s0: 0,
    points: quadPoints(),
    max: { value: (5 + S13) / 8, valueTex: '\\frac{5+\\sqrt{13}}{8}', valueText: '(5 + √13)/8' },
    min: { value: (5 - S13) / 8, valueTex: '\\frac{5-\\sqrt{13}}{8}', valueText: '(5 − √13)/8' },
  },
  'notes-lin': {
    tex: '5x+y',
    gTex: 'x^2+4y^2-1',
    text: '5x + y',
    gText: 'x² + 4y² = 1',
    f: (x, y) => 5 * x + y,
    fx: () => 5,
    fy: () => 1,
    g: (x, y) => x * x + 4 * y * y - 1,
    gx: (x) => 2 * x,
    gy: (_x, y) => 8 * y,
    r: (s) => [Math.cos(s), Math.sin(s) / 2],
    range: [0, TAU],
    closed: true,
    window: { x: [-1.6, 1.6], y: [-1.2, 1.2] },
    cRange: [-6, 6],
    c0: 2,
    s0: 0,
    points: linPoints(),
    max: { value: S101 / 2, valueTex: '\\frac{\\sqrt{101}}{2}', valueText: '√101/2' },
    min: { value: -S101 / 2, valueTex: '-\\frac{\\sqrt{101}}{2}', valueText: '−√101/2' },
  },
  'xy-circle': {
    tex: 'xy',
    gTex: 'x^2+y^2-2',
    text: 'xy',
    gText: 'x² + y² = 2',
    f: (x, y) => x * y,
    fx: (_x, y) => y,
    fy: (x) => x,
    g: (x, y) => x * x + y * y - 2,
    gx: (x) => 2 * x,
    gy: (_x, y) => 2 * y,
    r: (s) => [S2 * Math.cos(s), S2 * Math.sin(s)],
    range: [0, TAU],
    closed: true,
    window: { x: [-2.2, 2.2], y: [-2.2, 2.2] },
    cRange: [-1.5, 1.5],
    c0: 0.5,
    s0: 0.3,
    points: [
      lp([1, 1], '(1,\\,1)', '(1, 1)', 0.5, '\\frac12', '½', 1, '1', '1', Math.PI / 4),
      lp([-1, -1], '(-1,\\,-1)', '(−1, −1)', 0.5, '\\frac12', '½', 1, '1', '1', (5 * Math.PI) / 4),
      lp([1, -1], '(1,\\,-1)', '(1, −1)', -0.5, '-\\frac12', '−½', -1, '-1', '−1', (7 * Math.PI) / 4),
      lp([-1, 1], '(-1,\\,1)', '(−1, 1)', -0.5, '-\\frac12', '−½', -1, '-1', '−1', (3 * Math.PI) / 4),
    ],
    max: { value: 1, valueTex: '1', valueText: '1' },
    min: { value: -1, valueTex: '-1', valueText: '−1' },
  },
  ring: {
    tex: 'x^2+2y^2-x',
    gTex: 'x^2+y^2-1',
    text: 'x² + 2y² − x',
    gText: 'x² + y² = 1',
    f: (x, y) => x * x + 2 * y * y - x,
    fx: (x) => 2 * x - 1,
    fy: (_x, y) => 4 * y,
    g: (x, y) => x * x + y * y - 1,
    gx: (x) => 2 * x,
    gy: (_x, y) => 2 * y,
    r: (s) => [Math.cos(s), Math.sin(s)],
    range: [0, TAU],
    closed: true,
    window: { x: [-1.8, 1.8], y: [-1.4, 1.4] },
    cRange: [-0.5, 2.75],
    c0: 1,
    s0: 0.5,
    points: [
      lp([1, 0], '(1,\\,0)', '(1, 0)', 0.5, '\\frac12', '½', 0, '0', '0', 0),
      lp([-1, 0], '(-1,\\,0)', '(−1, 0)', 1.5, '\\frac32', '3/2', 2, '2', '2', Math.PI),
      lp([-0.5, Math.sqrt(3) / 2], '(-\\frac12,\\,\\frac{\\sqrt3}{2})', '(−½, √3/2)', 2, '2', '2', 2.25, '\\frac94', '9/4', (2 * Math.PI) / 3),
      lp([-0.5, -Math.sqrt(3) / 2], '(-\\frac12,\\,-\\frac{\\sqrt3}{2})', '(−½, −√3/2)', 2, '2', '2', 2.25, '\\frac94', '9/4', (4 * Math.PI) / 3),
    ],
    max: { value: 2.25, valueTex: '\\frac94', valueText: '9/4' },
    min: { value: 0, valueTex: '0', valueText: '0' },
  },
  'line-dist': {
    tex: 'x^2+y^2',
    gTex: 'x+2y-5',
    text: 'x² + y²',
    gText: 'x + 2y = 5',
    f: (x, y) => x * x + y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => 2 * y,
    g: (x, y) => x + 2 * y - 5,
    gx: () => 1,
    gy: () => 2,
    r: (s) => [1 + 2 * s, 2 - s],
    range: [-2, 2],
    closed: false,
    window: { x: [-3.6, 5.6], y: [-1.2, 4.6] },
    cRange: [3, 15],
    c0: 8,
    s0: -1,
    points: [lp([1, 2], '(1,\\,2)', '(1, 2)', 2, '2', '2', 5, '5', '5', 0)],
    max: null,
    min: { value: 5, valueTex: '5', valueText: '5' },
  },
} as const satisfies Record<string, LagrangeProblem>;

export type LgId = keyof typeof LG;
export const LG_IDS = Object.keys(LG) as LgId[];
export const isLgId = (x: unknown): x is LgId => typeof x === 'string' && x in LG;

/** f along the constraint: f(r(s)) */
export function fAlong(id: LgId, s: number): number {
  const q: LagrangeProblem = LG[id];
  const p = q.r(s);
  return q.f(p[0], p[1]);
}

/** the point of the constraint at s */
export const constraintPoint = (id: LgId, s: number): Vec2 => (LG[id] as LagrangeProblem).r(s);

/** the angle in degrees between ∇f and ∇g at the point of parameter s, or null where one of them is 0 */
export function gradAngle(id: LgId, s: number): number | null {
  const q: LagrangeProblem = LG[id];
  const [x, y] = q.r(s);
  const a: Vec2 = [q.fx(x, y), q.fy(x, y)];
  const b: Vec2 = [q.gx(x, y), q.gy(x, y)];
  const la = Math.hypot(a[0], a[1]);
  const lb = Math.hypot(b[0], b[1]);
  if (la < 1e-9 || lb < 1e-9) return null;
  // atan2 of |cross| and dot is exact near 0° and 180°, where acos of a rounded cosine is not
  return (Math.atan2(Math.abs(a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1]) * 180) / Math.PI;
}

/** the points where the level curve f = c meets the constraint (a probe: sign changes of f(r(s)) − c, bisected) */
export function meetPoints(id: LgId, c: number, samples = 1440): Vec2[] {
  const q: LagrangeProblem = LG[id];
  const [a, b] = q.range;
  const h = (s: number) => fAlong(id, s) - c;
  const out: Vec2[] = [];
  let prevS = a;
  let prev = h(a);
  // an exact 0 at the first sample has no step arriving at it (notes-quad at c = 1: the vertex (1, 0) at s = 0, where the
  // closed curve's last sample, s = 2π, rounds to the negative side and shows no sign change)
  if (prev === 0) out.push(q.r(a));
  for (let i = 1; i <= samples; i++) {
    const s = a + ((b - a) * i) / samples;
    const v = h(s);
    // a sign change; a value that is exactly 0 belongs to the step that arrives at it
    if ((prev < 0 && v >= 0) || (prev > 0 && v <= 0)) {
      const root = bisect(h, prevS, s, 1e-13);
      const p = q.r(root);
      // a closed curve's last sample is its first point: do not report it twice
      if (!out.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 1e-7)) out.push(p);
    }
    prevS = s;
    prev = v;
  }
  return out;
}

/** 'max' / 'min' when c is within 0.01 of the exact extreme value of f on the constraint, else null */
export function touching(id: LgId, c: number): 'max' | 'min' | null {
  const q: LagrangeProblem = LG[id];
  if (q.max && Math.abs(c - q.max.value) <= 0.01) return 'max';
  if (Math.abs(c - q.min.value) <= 0.01) return 'min';
  return null;
}

/** the number of Lagrange points at which f takes the extreme value ('max' / 'min') */
export function touchCount(id: LgId, which: 'max' | 'min'): number {
  const q: LagrangeProblem = LG[id];
  const v = which === 'max' ? q.max?.value : q.min.value;
  if (v === undefined) return 0;
  return q.points.filter((p) => Math.abs(p.value - v) < 1e-9).length;
}

/** the derivative of f along the constraint, by central differences (tests, and the stationarity check) */
export const alongSlope = (id: LgId, s: number): number => centralDiff((u) => fAlong(id, u), s);
