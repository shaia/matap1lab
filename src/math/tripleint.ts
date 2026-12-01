/**
 * MODEL SPECIFICATION: triple integrals as iterated integrals over columns (lesson 12.4) and in cylindrical and spherical
 * coordinates (lesson 12.5).
 *
 * Models:        TS, a registry of solids E described by COLUMNS. For each available innermost variable w ∈ {z, y, x}
 *                (the order: "columns in the direction w") the solid is
 *                    E = {(s, t) ∈ D, lo(s, t) ≤ w ≤ hi(s, t)},
 *                where (s, t) are the two other variables in alphabetical order (w = z: (x, y); w = y: (x, z); w = x: (y, z)),
 *                s is the OUTER variable and t the MIDDLE one, and the shadow D (the projection of E on the coordinate plane
 *                w = 0) is a union of pieces a ≤ s ≤ b, g₁(s) ≤ t ≤ g₂(s) (the "by s" description of 12.2). Every limit is
 *                an EXACT closed form with its TeX and plain text; the full iterated integral of 1 in each order is
 *                composed from them (∫_a^b ∫_{g₁}^{g₂} ∫_{lo}^{hi} dw dt ds). Each solid stores its volume (exact TeX,
 *                text, number), its bounding surfaces as implicit equations F(q) = 0 (for the tests), a wireframe (faint
 *                lines on its faces: isolines on the planar faces, parallels and meridians on the paraboloids) and its
 *                edges (where two bounding surfaces meet), and a bounding box:
 *                    box          [0, 3] × [0, 5] × [0, 2] (the notes)                     orders z, y, x   V = 30
 *                    tetra        x, y, z ≥ 0, x + y + z ≤ 1                              orders z, y, x   V = 1/6
 *                    wedge        over the triangle (0,0), (4,0), (0,5) under the plane through (4,0,3), (0,0,8),
 *                                 (0,5,0): 25x + 32y + 20z = 160 (the notes), 0 ≤ z ≤ 8 − 5x/4 − 8y/5     order z   V = 110/3
 *                    paraboloids  x² + y² ≤ z ≤ 2 − x² − y² over the disk x² + y² ≤ 1         order z         V = π
 *                    bowl         x² + y² ≤ z ≤ 4 over the disk x² + y² ≤ 4                    order z         V = 8π
 *                CS, a registry of axially symmetric solids in cylindrical (r, θ, z) or spherical (r, θ, φ) coordinates
 *                (θ from the positive z-axis, 0 ≤ θ ≤ π, φ the azimuth), each with its limits from the outer to the inner
 *                variable (cyl: θ, r, z; sph: φ, θ, r; each limit a function of the outer variables, exact, with TeX),
 *                the iterated integral of the volume WITH its factor (r, resp. r² sin θ), the volume (exact), and its
 *                profile: the cross-section in a half-plane through the z-axis, in (distance from the z-axis, z):
 *                    cylinder     cyl  0 ≤ θ ≤ 2π, 0 ≤ r ≤ 3, 0 ≤ z ≤ 2                     V = 18π
 *                    bowl         cyl  0 ≤ θ ≤ 2π, 0 ≤ r ≤ 2, r² ≤ z ≤ 4                    V = 8π
 *                    paraboloids  cyl  0 ≤ θ ≤ 2π, 0 ≤ r ≤ 1, r² ≤ z ≤ 2 − r²               V = π
 *                    ball-cyl     cyl  0 ≤ θ ≤ 2π, 0 ≤ r ≤ 1, −√(4 − r²) ≤ z ≤ √(4 − r²)   V = (4π/3)(8 − 3√3)
 *                    ball         sph  0 ≤ φ ≤ 2π, 0 ≤ θ ≤ π, 0 ≤ r ≤ 2                     V = 32π/3
 *                    hemisphere   sph  0 ≤ φ ≤ 2π, 0 ≤ θ ≤ π/2, 0 ≤ r ≤ 2                   V = 16π/3
 *                    cone-ice     sph  0 ≤ φ ≤ 2π, 0 ≤ θ ≤ π/4, 0 ≤ r ≤ 1                   V = (2π/3)(1 − √2/2)
 *                    shell        sph  0 ≤ φ ≤ 2π, 0 ≤ θ ≤ π, 1 ≤ r ≤ 2                     V = 28π/3
 * Equations:     Fubini (stated in the course without proof): ∭_E 1 dV = ∬_D (hi − lo) dA = ∫_a^b ∫_{g₁}^{g₂} (hi − lo) dt ds,
 *                the same in every order. The coordinate cells with one side d (angles in radians):
 *                    cyl  r ∈ [r₀, r₀ + d], θ ∈ [θ₀, θ₀ + d], z ∈ [z₀, z₀ + d]: edges Δr = d, r₀Δθ = r₀d, Δz = d;
 *                         exact volume ½((r₀ + d)² − r₀²)·d·d
 *                    sph  r ∈ [r₀, r₀ + d], θ ∈ [θ₀, θ₀ + d], φ ∈ [φ₀, φ₀ + d]: edges Δr = d, r₀Δθ = r₀d,
 *                         r₀ sin θ₀ Δφ = r₀ sin θ₀ d; exact volume ((r₀ + d)³ − r₀³)/3 · (cos θ₀ − cos(θ₀ + d)) · d
 *                and the product of the edges / the exact volume → 1 as d → 0 (it is r₀/(r₀ + d/2) for cyl). The cell the
 *                figure draws (cellCorner) is centred on the column's middle point and shifted inward where needed, so
 *                that it lies inside the solid (the tests sweep every preset).
 *                Every closed form above was recomputed with sympy (screens/tools/tripleint_check.py, 2026-12-01; the
 *                volumes also in screens/tools/ch12_presets.py).
 * Probes:        volumeSum (Σ column length × ΔA over the midpoints of an n × n grid of the shadow's bounding rectangle,
 *                0 outside the shadow) is a numerical probe of the volume, never a proof; it converges to the stored
 *                volume (the tests).
 * Ignored:       integrands other than 1 (the figure shows the limits and the volume); a solid whose columns cross its
 *                boundary more than twice (none of the presets); non-axially-symmetric solids in CS (the profile is the
 *                section at azimuth 0, the limits do not depend on the outer angle).
 * Valid when:    a point (s, t) asked for lies in the shadow (columnAt returns null outside); d ∈ [D_MIN, D_MAX].
 *
 * Drives the figure TripleLab (src/sims/TripleLab.tsx).
 */

import type { Vec3 } from './vec';

export type Axis = 'x' | 'y' | 'z';
export type Pt = readonly [number, number];

/** an exact value: TeX, plain text (U+2212 for minus) and its number */
export interface Exact {
  readonly tex: string;
  readonly text: string;
  readonly value: number;
}
/** a function of one variable, exact, with TeX and plain text of its right-hand side */
export interface Fn1 {
  readonly f: (s: number) => number;
  readonly tex: string;
  readonly text: string;
}
/** a function of two variables (s, t), exact, with TeX and plain text of its right-hand side */
export interface Fn2 {
  readonly f: (s: number, t: number) => number;
  readonly tex: string;
  readonly text: string;
  /** true when it does not depend on its variables */
  readonly constant: boolean;
}
/** a piece of the shadow: a ≤ s ≤ b, lo(s) ≤ t ≤ hi(s) */
export interface ShadowPiece {
  readonly a: Exact;
  readonly b: Exact;
  readonly lo: Fn1;
  readonly hi: Fn1;
}
export interface OrderSpec {
  /** the innermost variable w: the columns run along its axis */
  readonly inner: Axis;
  /** the shadow's variables (s, t): s the outer, t the middle */
  readonly vars: readonly [Axis, Axis];
  /** the column's ends: lo(s, t) ≤ w ≤ hi(s, t) */
  readonly lo: Fn2;
  readonly hi: Fn2;
  readonly shadow: readonly ShadowPiece[];
  /** the full iterated integral of 1 in this order */
  readonly iteratedTex: string;
  readonly iteratedText: string;
  /** the preset's default point p = (s, t), inside the shadow */
  readonly p0: Pt;
  /** the shadow's bounding rectangle [s0, s1, t0, t1] */
  readonly box: readonly [number, number, number, number];
}
export interface Box3 {
  readonly x: Pt;
  readonly y: Pt;
  readonly z: Pt;
}

export type TsId = 'box' | 'tetra' | 'wedge' | 'paraboloids' | 'bowl';
export const TS_IDS: readonly TsId[] = ['box', 'tetra', 'wedge', 'paraboloids', 'bowl'];
export const isTsId = (x: unknown): x is TsId => typeof x === 'string' && (TS_IDS as readonly string[]).includes(x);

export interface TSolid {
  /** a short Hebrew name (the select's option) */
  readonly name: string;
  /** a Hebrew description; math runs between $…$ (plain text, rendered as LTR isolates) */
  readonly text: string;
  /** the available orders, the first one the default */
  readonly orderList: readonly Axis[];
  readonly orders: Partial<Record<Axis, OrderSpec>>;
  readonly volume: Exact;
  /** the bounding surfaces as F(q) = 0 (a point of the boundary makes one of them vanish) */
  readonly faces: readonly ((q: Vec3) => number)[];
  /** faint lines on the bounding surfaces */
  readonly wire: readonly Vec3[][];
  /** the edges, where two bounding surfaces meet (bold) */
  readonly edges: readonly Vec3[][];
  readonly window: Box3;
}

const TAU = 2 * Math.PI;
const minus = (s: string) => s.replace(/-/g, '−');

const ex = (value: number, tex = String(value), text = minus(tex)): Exact => ({ tex, text, value });
const c1 = (v: number, tex = String(v)): Fn1 => ({ f: () => v, tex, text: minus(tex) });
const c2 = (v: number, tex = String(v), text = minus(tex)): Fn2 => ({ f: () => v, tex, text, constant: true });
const f1 = (f: (s: number) => number, tex: string, text: string): Fn1 => ({ f, tex, text });
const f2 = (f: (s: number, t: number) => number, tex: string, text: string): Fn2 => ({ f, tex, text, constant: false });
const sqrt0 = (x: number) => Math.sqrt(Math.max(0, x));

const DIFF: Record<Axis, string> = { x: 'dx', y: 'dy', z: 'dz' };

/** the iterated integral ∫_a^b ∫_{g₁}^{g₂} ∫_{lo}^{hi} dw dt ds (a sum over the shadow's pieces), TeX and plain text */
function iterated(inner: Axis, vars: readonly [Axis, Axis], lo: Fn2, hi: Fn2, shadow: readonly ShadowPiece[]): { tex: string; text: string } {
  const tex = shadow
    .map((q) => `\\int_{${q.a.tex}}^{${q.b.tex}}\\!\\int_{${q.lo.tex}}^{${q.hi.tex}}\\!\\int_{${lo.tex}}^{${hi.tex}}${DIFF[inner]}\\,${DIFF[vars[1]]}\\,${DIFF[vars[0]]}`)
    .join('+');
  const text = shadow
    .map((q) => `∫[${q.a.text}, ${q.b.text}] ∫[${q.lo.text}, ${q.hi.text}] ∫[${lo.text}, ${hi.text}] ${DIFF[inner]} ${DIFF[vars[1]]} ${DIFF[vars[0]]}`)
    .join(' + ');
  return { tex, text };
}

function shadowBox(shadow: readonly ShadowPiece[]): [number, number, number, number] {
  let s0 = Infinity;
  let s1 = -Infinity;
  let t0 = Infinity;
  let t1 = -Infinity;
  for (const q of shadow) {
    s0 = Math.min(s0, q.a.value);
    s1 = Math.max(s1, q.b.value);
    for (let i = 0; i <= 400; i++) {
      const s = q.a.value + ((q.b.value - q.a.value) * i) / 400;
      t0 = Math.min(t0, q.lo.f(s));
      t1 = Math.max(t1, q.hi.f(s));
    }
  }
  return [s0, s1, t0, t1];
}

const OTHERS: Record<Axis, readonly [Axis, Axis]> = { z: ['x', 'y'], y: ['x', 'z'], x: ['y', 'z'] };

function order(inner: Axis, lo: Fn2, hi: Fn2, shadow: readonly ShadowPiece[], p0: Pt): OrderSpec {
  const vars = OTHERS[inner];
  const it = iterated(inner, vars, lo, hi, shadow);
  return { inner, vars, lo, hi, shadow, iteratedTex: it.tex, iteratedText: it.text, p0, box: shadowBox(shadow) };
}

/** The point of space with shadow coordinates (s, t) and inner coordinate w, for the order whose inner variable is `inner`. */
export function embed(inner: Axis, s: number, t: number, w: number): Vec3 {
  if (inner === 'z') return [s, t, w];
  if (inner === 'y') return [s, w, t];
  return [w, s, t];
}

/* ---- the wireframe */

/** isolines of the two widest coordinates on a planar convex polygon face (faint lines), `levels` of each */
function planeFace(verts: readonly Vec3[], levels = 4): Vec3[][] {
  const out: Vec3[][] = [];
  const ext = [0, 1, 2].map((k) => {
    const vs = verts.map((v) => v[k]);
    return { k, lo: Math.min(...vs), hi: Math.max(...vs) };
  });
  const axes = [...ext].sort((a, b) => b.hi - b.lo - (a.hi - a.lo)).slice(0, 2);
  for (const { k, lo, hi } of axes) {
    if (hi - lo < 1e-12) continue;
    for (let i = 1; i <= levels; i++) {
      const c = lo + ((hi - lo) * i) / (levels + 1);
      const hits: Vec3[] = [];
      for (let j = 0; j < verts.length; j++) {
        const A = verts[j];
        const B = verts[(j + 1) % verts.length];
        if ((A[k] - c) * (B[k] - c) > 0 || A[k] === B[k]) continue;
        const u = (c - A[k]) / (B[k] - A[k]);
        const q: Vec3 = [A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1]), A[2] + u * (B[2] - A[2])];
        if (!hits.some((h) => Math.hypot(h[0] - q[0], h[1] - q[1], h[2] - q[2]) < 1e-9)) hits.push(q);
      }
      if (hits.length >= 2) out.push([hits[0], hits[1]]);
    }
  }
  return out;
}

/** a surface of revolution z = g(ρ) for ρ ∈ [0, R]: `np` parallels (circles) and `nm` meridians */
function revolvedGraph(g: (rho: number) => number, R: number, np = 5, nm = 12, n = 48): Vec3[][] {
  const out: Vec3[][] = [];
  for (let i = 1; i <= np; i++) {
    const rho = (R * i) / (np + 1);
    out.push(Array.from({ length: 97 }, (_, k) => [rho * Math.cos((TAU * k) / 96), rho * Math.sin((TAU * k) / 96), g(rho)] as Vec3));
  }
  for (let j = 0; j < nm; j++) {
    const a = (TAU * j) / nm;
    out.push(Array.from({ length: n + 1 }, (_, k) => {
      const rho = (R * k) / n;
      return [rho * Math.cos(a), rho * Math.sin(a), g(rho)] as Vec3;
    }));
  }
  return out;
}
const circle = (R: number, z: number, n = 96): Vec3[] => Array.from({ length: n + 1 }, (_, k) => [R * Math.cos((TAU * k) / n), R * Math.sin((TAU * k) / n), z] as Vec3);

function boxSolid(): TSolid {
  const [X, Y, Z] = [3, 5, 2];
  const V = (a: number, b: number, c: number): Vec3 => [a * X, b * Y, c * Z];
  const faces: Vec3[][] = [
    [V(0, 0, 0), V(0, 1, 0), V(0, 1, 1), V(0, 0, 1)],
    [V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), V(1, 0, 1)],
    [V(0, 0, 0), V(1, 0, 0), V(1, 0, 1), V(0, 0, 1)],
    [V(0, 1, 0), V(1, 1, 0), V(1, 1, 1), V(0, 1, 1)],
    [V(0, 0, 0), V(1, 0, 0), V(1, 1, 0), V(0, 1, 0)],
    [V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1)],
  ];
  const edges: Vec3[][] = [];
  for (const [a, b] of [
    [V(0, 0, 0), V(1, 0, 0)], [V(0, 1, 0), V(1, 1, 0)], [V(0, 0, 1), V(1, 0, 1)], [V(0, 1, 1), V(1, 1, 1)],
    [V(0, 0, 0), V(0, 1, 0)], [V(1, 0, 0), V(1, 1, 0)], [V(0, 0, 1), V(0, 1, 1)], [V(1, 0, 1), V(1, 1, 1)],
    [V(0, 0, 0), V(0, 0, 1)], [V(1, 0, 0), V(1, 0, 1)], [V(0, 1, 0), V(0, 1, 1)], [V(1, 1, 0), V(1, 1, 1)],
  ] as [Vec3, Vec3][])
    edges.push([a, b]);
  return {
    name: 'תיבה',
    text: 'התיבה $[0, 3] × [0, 5] × [0, 2]$',
    orderList: ['z', 'y', 'x'],
    orders: {
      z: order('z', c2(0), c2(2), [{ a: ex(0), b: ex(3), lo: c1(0), hi: c1(5) }], [1, 2]),
      y: order('y', c2(0), c2(5), [{ a: ex(0), b: ex(3), lo: c1(0), hi: c1(2) }], [1, 1]),
      x: order('x', c2(0), c2(3), [{ a: ex(0), b: ex(5), lo: c1(0), hi: c1(2) }], [2, 1]),
    },
    volume: ex(30),
    faces: [(q) => q[0], (q) => q[0] - X, (q) => q[1], (q) => q[1] - Y, (q) => q[2], (q) => q[2] - Z],
    wire: faces.flatMap((f) => planeFace(f, 3)),
    edges,
    window: { x: [0, X], y: [0, Y], z: [0, Z] },
  };
}

function tetraSolid(): TSolid {
  const O: Vec3 = [0, 0, 0];
  const A: Vec3 = [1, 0, 0];
  const B: Vec3 = [0, 1, 0];
  const C: Vec3 = [0, 0, 1];
  const faces = [
    [O, A, B],
    [O, A, C],
    [O, B, C],
    [A, B, C],
  ];
  return {
    name: 'ארבעון',
    text: 'הארבעון $x, y, z ≥ 0$, $x + y + z ≤ 1$',
    orderList: ['z', 'y', 'x'],
    orders: {
      z: order('z', c2(0), f2((x, y) => 1 - x - y, '1-x-y', '1 − x − y'), [{ a: ex(0), b: ex(1), lo: c1(0), hi: f1((x) => 1 - x, '1-x', '1 − x') }], [0.3, 0.2]),
      y: order('y', c2(0), f2((x, z) => 1 - x - z, '1-x-z', '1 − x − z'), [{ a: ex(0), b: ex(1), lo: c1(0), hi: f1((x) => 1 - x, '1-x', '1 − x') }], [0.3, 0.2]),
      x: order('x', c2(0), f2((y, z) => 1 - y - z, '1-y-z', '1 − y − z'), [{ a: ex(0), b: ex(1), lo: c1(0), hi: f1((y) => 1 - y, '1-y', '1 − y') }], [0.3, 0.2]),
    },
    volume: ex(1 / 6, '\\frac{1}{6}', '1/6'),
    faces: [(q) => q[0], (q) => q[1], (q) => q[2], (q) => q[0] + q[1] + q[2] - 1],
    wire: faces.flatMap((f) => planeFace(f, 3)),
    edges: [
      [O, A],
      [O, B],
      [O, C],
      [A, B],
      [B, C],
      [C, A],
    ],
    window: { x: [0, 1], y: [0, 1], z: [0, 1] },
  };
}

function wedgeSolid(): TSolid {
  const top = (x: number, y: number) => 8 - (5 * x) / 4 - (8 * y) / 5;
  const O: Vec3 = [0, 0, 0];
  const A: Vec3 = [4, 0, 0];
  const B: Vec3 = [0, 5, 0];
  const Ot: Vec3 = [0, 0, 8];
  const At: Vec3 = [4, 0, 3];
  const faces = [
    [O, A, B],
    [O, A, At, Ot],
    [O, B, Ot],
    [A, B, At],
    [Ot, At, B],
  ];
  return {
    name: 'טריז מעל משולש',
    text: 'הגוף מעל המשולש $(0, 0), (4, 0), (0, 5)$ ומתחת למישור $25x + 32y + 20z = 160$',
    orderList: ['z'],
    orders: {
      z: order(
        'z',
        c2(0),
        f2(top, '8-\\frac{5x}{4}-\\frac{8y}{5}', '8 − 5x/4 − 8y/5'),
        [{ a: ex(0), b: ex(4), lo: c1(0), hi: f1((x) => 5 - (5 * x) / 4, '5-\\frac{5x}{4}', '5 − 5x/4') }],
        [1.5, 1],
      ),
    },
    volume: ex(110 / 3, '\\frac{110}{3}', '110/3'),
    faces: [(q) => q[0], (q) => q[1], (q) => q[2], (q) => 25 * q[0] + 32 * q[1] + 20 * q[2] - 160, (q) => 5 * q[0] + 4 * q[1] - 20],
    wire: faces.flatMap((f) => planeFace(f, 3)),
    edges: [
      [O, A],
      [O, B],
      [A, B],
      [O, Ot],
      [A, At],
      [Ot, At],
      [At, B],
      [B, Ot],
    ],
    window: { x: [0, 4], y: [0, 5], z: [0, 8] },
  };
}

function paraboloidsSolid(): TSolid {
  return {
    name: 'בין שני פרבולואידים',
    text: 'הגוף בין הפרבולואידים $z = x² + y²$ ו-$z = 2 − x² − y²$',
    orderList: ['z'],
    orders: {
      z: order(
        'z',
        f2((x, y) => x * x + y * y, 'x^2+y^2', 'x² + y²'),
        f2((x, y) => 2 - x * x - y * y, '2-x^2-y^2', '2 − x² − y²'),
        [{ a: ex(-1), b: ex(1), lo: f1((x) => -sqrt0(1 - x * x), '-\\sqrt{1-x^2}', '−√(1 − x²)'), hi: f1((x) => sqrt0(1 - x * x), '\\sqrt{1-x^2}', '√(1 − x²)') }],
        [0.3, 0.2],
      ),
    },
    volume: ex(Math.PI, '\\pi', 'π'),
    faces: [(q) => q[2] - q[0] * q[0] - q[1] * q[1], (q) => 2 - q[0] * q[0] - q[1] * q[1] - q[2]],
    wire: [...revolvedGraph((r) => r * r, 1, 4), ...revolvedGraph((r) => 2 - r * r, 1, 4)],
    edges: [circle(1, 1)],
    window: { x: [-1, 1], y: [-1, 1], z: [0, 2] },
  };
}

function bowlSolid(): TSolid {
  return {
    name: 'קערה: פרבולואיד ומישור',
    text: 'הגוף בין הפרבולואיד $z = x² + y²$ למישור $z = 4$',
    orderList: ['z'],
    orders: {
      z: order(
        'z',
        f2((x, y) => x * x + y * y, 'x^2+y^2', 'x² + y²'),
        c2(4),
        [{ a: ex(-2), b: ex(2), lo: f1((x) => -sqrt0(4 - x * x), '-\\sqrt{4-x^2}', '−√(4 − x²)'), hi: f1((x) => sqrt0(4 - x * x), '\\sqrt{4-x^2}', '√(4 − x²)') }],
        [0.8, 0.5],
      ),
    },
    volume: ex(8 * Math.PI, '8\\pi', '8π'),
    faces: [(q) => q[2] - q[0] * q[0] - q[1] * q[1], (q) => q[2] - 4],
    wire: [...revolvedGraph((r) => r * r, 2, 5), ...revolvedGraph(() => 4, 2, 4, 12, 2)],
    edges: [circle(2, 4)],
    window: { x: [-2, 2], y: [-2, 2], z: [0, 4] },
  };
}

export const TS: Record<TsId, TSolid> = {
  box: boxSolid(),
  tetra: tetraSolid(),
  wedge: wedgeSolid(),
  paraboloids: paraboloidsSolid(),
  bowl: bowlSolid(),
};

/** the order spec of a solid, or its first order when it has no columns in that direction */
export const orderOf = (id: TsId, o: Axis): OrderSpec => TS[id].orders[o] ?? (TS[id].orders[TS[id].orderList[0]] as OrderSpec);
export const hasOrder = (id: TsId, o: unknown): o is Axis => typeof o === 'string' && (TS[id].orderList as readonly string[]).includes(o);

const EPS = 1e-12;

export interface Strip {
  /** the index of the shadow's piece */
  readonly piece: number;
  readonly lo: number;
  readonly hi: number;
  readonly loF: Fn1;
  readonly hiF: Fn1;
}

/** The strip of the shadow at s (the middle variable's range there), or null outside. */
export function shadowStrip(id: TsId, o: Axis, s: number): Strip | null {
  const sh = orderOf(id, o).shadow;
  for (let i = 0; i < sh.length; i++) {
    const q = sh[i];
    if (s < q.a.value - EPS || s > q.b.value + EPS) continue;
    const lo = q.lo.f(s);
    const hi = q.hi.f(s);
    if (hi < lo - EPS) continue;
    return { piece: i, lo, hi, loF: q.lo, hiF: q.hi };
  }
  return null;
}

export interface Column {
  readonly lo: number;
  readonly hi: number;
  readonly length: number;
}

/** The column through the shadow point (p, q): its ends lo(p, q), hi(p, q) and its length, or null outside the shadow. */
export function columnAt(id: TsId, o: Axis, p: number, q: number): Column | null {
  const st = shadowStrip(id, o, p);
  if (!st || q < st.lo - EPS || q > st.hi + EPS) return null;
  const spec = orderOf(id, o);
  const lo = spec.lo.f(p, q);
  const hi = spec.hi.f(p, q);
  return { lo, hi, length: hi - lo };
}

/** The nearest point of the shadow in the s-then-t sense: s clamped to the shadow's s-range, then t into the strip. */
export function clampToShadow(id: TsId, o: Axis, p: Pt): Pt {
  const [s0, s1] = orderOf(id, o).box;
  const s = Math.min(s1, Math.max(s0, p[0]));
  const st = shadowStrip(id, o, s);
  if (!st) return orderOf(id, o).p0;
  return [s, Math.min(st.hi, Math.max(st.lo, p[1]))];
}

/** The shadow's boundary as a closed polygon in (s, t): along every piece's lower curve, then back along the upper ones. */
export function shadowBoundary(id: TsId, o: Axis, n = 64): Pt[] {
  const sh = orderOf(id, o).shadow;
  const lower: Pt[] = [];
  const upper: Pt[] = [];
  for (const q of sh) {
    for (let i = 0; i <= n; i++) {
      const s = q.a.value + ((q.b.value - q.a.value) * i) / n;
      lower.push([s, q.lo.f(s)]);
      upper.push([s, q.hi.f(s)]);
    }
  }
  return [...lower, ...upper.reverse()];
}

/**
 * Σ (column length) × ΔA over the midpoints of an n × n grid of the shadow's bounding rectangle (0 outside the shadow): a
 * numerical probe of the volume.
 */
export function volumeSum(id: TsId, n: number, o: Axis = 'z'): number {
  const [s0, s1, t0, t1] = orderOf(id, o).box;
  const ds = (s1 - s0) / n;
  const dt = (t1 - t0) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const s = s0 + (i + 0.5) * ds;
    const st = shadowStrip(id, o, s);
    if (!st) continue;
    const spec = orderOf(id, o);
    for (let j = 0; j < n; j++) {
      const t = t0 + (j + 0.5) * dt;
      if (t < st.lo || t > st.hi) continue;
      sum += spec.hi.f(s, t) - spec.lo.f(s, t);
    }
  }
  return sum * ds * dt;
}

/* ================================================================ cylindrical and spherical */

export type System = 'cyl' | 'sph';
export type CsId = 'cylinder' | 'bowl' | 'paraboloids' | 'ball-cyl' | 'ball' | 'hemisphere' | 'cone-ice' | 'shell';
export const CS_IDS: readonly CsId[] = ['cylinder', 'bowl', 'paraboloids', 'ball-cyl', 'ball', 'hemisphere', 'cone-ice', 'shell'];
export const isCsId = (x: unknown): x is CsId => typeof x === 'string' && (CS_IDS as readonly string[]).includes(x);

/** a limit of one variable: lo ≤ v ≤ hi, each a function of the two outer variables (outer, middle) */
export interface CLimit {
  /** the variable's TeX and plain text */
  readonly v: string;
  readonly vText: string;
  readonly lo: Fn2;
  readonly hi: Fn2;
}

export interface CSolid {
  readonly system: System;
  readonly name: string;
  /** a Hebrew description; math runs between $…$ */
  readonly text: string;
  /** from the outer variable to the inner one: cyl θ, r, z; sph φ, θ, r */
  readonly limits: readonly [CLimit, CLimit, CLimit];
  /** the iterated integral of the volume with its factor */
  readonly iteratedTex: string;
  readonly iteratedText: string;
  readonly volume: Exact;
  /** the cross-section in a half-plane through the z-axis, in (distance from the z-axis, z): a closed polygon */
  readonly profile: readonly Pt[];
  /** the profile's boundary pieces (polylines); a piece on the z-axis has every ρ = 0 */
  readonly pieces: readonly (readonly Pt[])[];
  /** the default column position: cyl [r₀, θ₀°], sph [θ₀°, φ₀°] */
  readonly pt0: Pt;
  /** the range of pt[0]: cyl r₀ (within the solid's r range), sph θ₀ in degrees */
  readonly range0: Pt;
  /** the profile window: distance from the z-axis and z */
  readonly window: { readonly rho: Pt; readonly z: Pt };
}

export const FACTOR_TEX: Record<System, string> = { cyl: 'r', sph: 'r^2\\sin\\theta' };
export const FACTOR_TEXT: Record<System, string> = { cyl: 'r', sph: 'r² sin θ' };
export const DV_TEX: Record<System, string> = { cyl: 'dV=r\\,dr\\,d\\theta\\,dz', sph: 'dV=r^2\\sin\\theta\\,dr\\,d\\theta\\,d\\varphi' };
export const DV_TEXT: Record<System, string> = { cyl: 'dV = r dr dθ dz', sph: 'dV = r² sin θ dr dθ dφ' };
/** the exact volume of the coordinate cell */
export const CELL_TEX: Record<System, string> = {
  cyl: '\\tfrac12\\left(r_1^2-r_0^2\\right)\\Delta\\theta\\,\\Delta z',
  sph: '\\tfrac13\\left(r_1^3-r_0^3\\right)\\left(\\cos\\theta_0-\\cos\\theta_1\\right)\\Delta\\varphi',
};
export const CELL_TEXT: Record<System, string> = { cyl: '½(r₁² − r₀²) Δθ Δz', sph: '⅓(r₁³ − r₀³)(cos θ₀ − cos θ₁) Δφ' };
/** the names of the cell's three edges at its corner */
export const EDGE_NAMES: Record<System, readonly [string, string, string]> = { cyl: ['Δr', 'rΔθ', 'Δz'], sph: ['Δr', 'rΔθ', 'r sin θ Δφ'] };

const VAR: Record<System, readonly [[string, string], [string, string], [string, string]]> = {
  cyl: [['\\theta', 'θ'], ['r', 'r'], ['z', 'z']],
  sph: [['\\varphi', 'φ'], ['\\theta', 'θ'], ['r', 'r']],
};

function csIterated(system: System, L: readonly [CLimit, CLimit, CLimit]): { tex: string; text: string } {
  const [o, m, i] = L;
  const tex = `\\int_{${o.lo.tex}}^{${o.hi.tex}}\\!\\int_{${m.lo.tex}}^{${m.hi.tex}}\\!\\int_{${i.lo.tex}}^{${i.hi.tex}}${FACTOR_TEX[system]}\\,d${i.v}\\,d${m.v}\\,d${o.v}`;
  const text = `∫[${o.lo.text}, ${o.hi.text}] ∫[${m.lo.text}, ${m.hi.text}] ∫[${i.lo.text}, ${i.hi.text}] ${FACTOR_TEXT[system]} d${i.vText} d${m.vText} d${o.vText}`;
  return { tex, text };
}

const N_PROF = 48;
const lin = (a: number, b: number, k: number, n = N_PROF) => a + ((b - a) * k) / n;

/** the profile of a cylindrical solid 0 ≤ r ≤ R, lo(r) ≤ z ≤ hi(r): bottom, side, top, axis */
function cylProfile(R: number, lo: (r: number) => number, hi: (r: number) => number): Pt[][] {
  const bottom: Pt[] = Array.from({ length: N_PROF + 1 }, (_, k) => [lin(0, R, k), lo(lin(0, R, k))]);
  const side: Pt[] = hi(R) - lo(R) > 1e-9 ? [[R, lo(R)], [R, hi(R)]] : [];
  const top: Pt[] = Array.from({ length: N_PROF + 1 }, (_, k) => [lin(R, 0, k), hi(lin(R, 0, k))]);
  const axis: Pt[] = [[0, hi(0)], [0, lo(0)]];
  return [bottom, side, top, axis].filter((p) => p.length > 0);
}

/** the profile of a spherical solid 0 ≤ θ ≤ Θ, lo ≤ r ≤ hi (constants): outer arc, the cone θ = Θ, inner arc, axis */
function sphProfile(Th: number, lo: number, hi: number): Pt[][] {
  const P = (r: number, t: number): Pt => [r * Math.sin(t), r * Math.cos(t)];
  const outer: Pt[] = Array.from({ length: N_PROF + 1 }, (_, k) => P(hi, lin(0, Th, k)));
  const cone: Pt[] = [P(hi, Th), P(lo, Th)];
  const inner: Pt[] = lo > 0 ? Array.from({ length: N_PROF + 1 }, (_, k) => P(lo, lin(Th, 0, k))) : [];
  const axis: Pt[] = [P(lo, 0), P(hi, 0)];
  return [outer, cone, inner, axis].filter((p) => p.length > 0);
}

function closePolygon(pieces: readonly (readonly Pt[])[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pieces) for (const q of p) if (!out.length || Math.hypot(out[out.length - 1][0] - q[0], out[out.length - 1][1] - q[1]) > 1e-12) out.push(q);
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-12) out.pop();
  return out;
}

const twoPi = (): Fn2 => c2(TAU, '2\\pi', '2π');

function cyl(name: string, text: string, R: Exact, lo: Fn2, hi: Fn2, volume: Exact, pt0: Pt): CSolid {
  const [vo, vm, vi] = VAR.cyl;
  const limits: [CLimit, CLimit, CLimit] = [
    { v: vo[0], vText: vo[1], lo: c2(0), hi: twoPi() },
    { v: vm[0], vText: vm[1], lo: c2(0), hi: c2(R.value, R.tex) },
    { v: vi[0], vText: vi[1], lo, hi },
  ];
  const it = csIterated('cyl', limits);
  const pieces = cylProfile(R.value, (r) => lo.f(0, r), (r) => hi.f(0, r));
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of pieces) for (const q of p) {
    z0 = Math.min(z0, q[1]);
    z1 = Math.max(z1, q[1]);
  }
  return {
    system: 'cyl',
    name,
    text,
    limits,
    iteratedTex: it.tex,
    iteratedText: it.text,
    volume,
    profile: closePolygon(pieces),
    pieces,
    pt0,
    range0: [CYL_R_MIN, R.value],
    window: { rho: [0, R.value], z: [z0, z1] },
  };
}

function sphS(name: string, text: string, Th: Exact, lo: Exact, hi: Exact, volume: Exact, pt0: Pt): CSolid {
  const [vo, vm, vi] = VAR.sph;
  const limits: [CLimit, CLimit, CLimit] = [
    { v: vo[0], vText: vo[1], lo: c2(0), hi: twoPi() },
    { v: vm[0], vText: vm[1], lo: c2(0), hi: c2(Th.value, Th.tex, Th.text) },
    { v: vi[0], vText: vi[1], lo: c2(lo.value, lo.tex), hi: c2(hi.value, hi.tex) },
  ];
  const it = csIterated('sph', limits);
  const pieces = sphProfile(Th.value, lo.value, hi.value);
  let z0 = Infinity;
  let z1 = -Infinity;
  let r1 = 0;
  for (const p of pieces) for (const q of p) {
    z0 = Math.min(z0, q[1]);
    z1 = Math.max(z1, q[1]);
    r1 = Math.max(r1, q[0]);
  }
  return {
    system: 'sph',
    name,
    text,
    limits,
    iteratedTex: it.tex,
    iteratedText: it.text,
    volume,
    profile: closePolygon(pieces),
    pieces,
    pt0,
    range0: [0, 180],
    window: { rho: [0, r1], z: [z0, z1] },
  };
}

/** the smallest r₀ of the cylindrical slider (r₀ = 0 would give a cell whose rΔθ edge vanishes) */
export const CYL_R_MIN = 0.1;

export const CS: Record<CsId, CSolid> = {
  cylinder: cyl('גליל', 'הגליל $r ≤ 3$, $0 ≤ z ≤ 2$', ex(3), c2(0), c2(2), ex(18 * Math.PI, '18\\pi', '18π'), [1.5, 120]),
  bowl: cyl('קערה: פרבולואיד ומישור', 'הגוף בין הפרבולואיד $z = r²$ למישור $z = 4$', ex(2), f2((_t, r) => r * r, 'r^2', 'r²'), c2(4), ex(8 * Math.PI, '8\\pi', '8π'), [1, 120]),
  paraboloids: cyl(
    'בין שני פרבולואידים',
    'הגוף בין הפרבולואידים $z = r²$ ו-$z = 2 − r²$',
    ex(1),
    f2((_t, r) => r * r, 'r^2', 'r²'),
    f2((_t, r) => 2 - r * r, '2-r^2', '2 − r²'),
    ex(Math.PI, '\\pi', 'π'),
    [0.5, 120],
  ),
  'ball-cyl': cyl(
    'כדור בתוך גליל',
    'החלק של הכדור $x² + y² + z² ≤ 4$ שבתוך הגליל $x² + y² ≤ 1$',
    ex(1),
    f2((_t, r) => -sqrt0(4 - r * r), '-\\sqrt{4-r^2}', '−√(4 − r²)'),
    f2((_t, r) => sqrt0(4 - r * r), '\\sqrt{4-r^2}', '√(4 − r²)'),
    ex(((4 * Math.PI) / 3) * (8 - 3 * Math.sqrt(3)), '\\frac{4\\pi}{3}\\left(8-3\\sqrt{3}\\right)', '(4π/3)(8 − 3√3)'),
    [0.5, 120],
  ),
  ball: sphS('כדור', 'הכדור $r ≤ 2$', ex(Math.PI, '\\pi', 'π'), ex(0), ex(2), ex((32 * Math.PI) / 3, '\\frac{32\\pi}{3}', '32π/3'), [60, 120]),
  hemisphere: sphS('חצי כדור', 'חצי הכדור העליון $r ≤ 2$, $θ ≤ π/2$', ex(Math.PI / 2, '\\frac{\\pi}{2}', 'π/2'), ex(0), ex(2), ex((16 * Math.PI) / 3, '\\frac{16\\pi}{3}', '16π/3'), [50, 120]),
  'cone-ice': sphS(
    'גביע גלידה',
    'גביע הגלידה: $r ≤ 1$, $θ ≤ π/4$ (בתוך הכדור ומעל החרוט)',
    ex(Math.PI / 4, '\\frac{\\pi}{4}', 'π/4'),
    ex(0),
    ex(1),
    ex(((2 * Math.PI) / 3) * (1 - Math.SQRT2 / 2), '\\frac{2\\pi}{3}\\left(1-\\frac{\\sqrt{2}}{2}\\right)', '(2π/3)(1 − √2/2)'),
    [30, 120],
  ),
  shell: sphS('קליפה כדורית', 'הקליפה הכדורית $1 ≤ r ≤ 2$', ex(Math.PI, '\\pi', 'π'), ex(1), ex(2), ex((28 * Math.PI) / 3, '\\frac{28\\pi}{3}', '28π/3'), [60, 120]),
};

/* ---- the column and the cell in CS */

export const D_MIN = 0.05;
export const D_MAX = 0.5;
export const D0 = 0.3;
const DEG = Math.PI / 180;

export const cylPt = (r: number, t: number, z: number): Vec3 => [r * Math.cos(t), r * Math.sin(t), z];
export const sphPt = (r: number, th: number, ph: number): Vec3 => [r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th)];

export interface CColumn {
  /** the inner variable's limits at the column: cyl z, sph r */
  readonly lo: number;
  readonly hi: number;
  readonly length: number;
  /** false when the column misses the solid (sph: θ₀ outside the solid's θ range) */
  readonly inside: boolean;
}

/**
 * The coordinate column of a CS solid at pt (cyl [r₀, θ₀°]: the vertical segment z_lo(r₀) ≤ z ≤ z_hi(r₀); sph [θ₀°, φ₀°]: the
 * segment of the ray at (θ₀, φ₀) from r_lo to r_hi). Its ends come from the inner limits; `inside` says whether the middle
 * variable's value lies within the solid's range.
 */
export function cColumn(id: CsId, pt: Pt): CColumn {
  const s = CS[id];
  const [, m, i] = s.limits;
  // the outer variable is the azimuth (cyl θ₀, sph φ₀), the middle one cyl r₀ or sph θ₀
  const outer = pt[1] * DEG;
  const mid = s.system === 'cyl' ? pt[0] : pt[0] * DEG;
  const lo = i.lo.f(outer, mid);
  const hi = i.hi.f(outer, mid);
  const mlo = m.lo.f(outer, 0);
  const mhi = m.hi.f(outer, 0);
  const inside = mid >= mlo - 1e-9 && mid <= mhi + 1e-9 && hi >= lo - 1e-12;
  return { lo, hi, length: hi - lo, inside };
}

/** the range of the inner variable over a whole interval [a, a + d] of the middle one: [max lo, min hi] (sampled) */
function innerRange(L: CLimit, outer: number, a: number, d: number): [number, number] {
  let lo = -Infinity;
  let hi = Infinity;
  for (let k = 0; k <= 32; k++) {
    const m = a + (d * k) / 32;
    lo = Math.max(lo, L.lo.f(outer, m));
    hi = Math.min(hi, L.hi.f(outer, m));
  }
  return [lo, hi];
}

/**
 * The corner (cyl (r₀, θ₀, z₀), sph (r₀, θ₀, φ₀), angles in radians) of the coordinate cell with side d drawn on the
 * column: CENTRED on the column's middle point (cyl (r₀, θ₀, z_mid), sph (r_mid, θ₀, φ₀)) where it fits, else shifted
 * inward so that the whole cell lies in the solid: cyl r within [0, R], and z within [max z_lo, min z_hi] over the cell's
 * r-interval (when that z-range is shorter than d, the r-interval moves toward the axis until it is not: bisection,
 * the presets' gap hi − lo shrinks outward); sph θ within the solid's θ range (so the cell never crosses a pole) and r
 * within [max r_lo, min r_hi] over the cell's θ-interval. The azimuth (cyl θ, sph φ) is never clamped: every preset is
 * a full turn.
 */
export function cellCorner(id: CsId, pt: Pt, d: number): Vec3 {
  const s = CS[id];
  const [, m, i] = s.limits;
  const outer = pt[1] * DEG;
  const c = cColumn(id, pt);
  const mid = (c.lo + c.hi) / 2;
  const m0 = m.lo.f(outer, 0);
  const m1 = m.hi.f(outer, 0);
  const place = (centre: number, lo: number, hi: number) => Math.max(lo, Math.min(centre - d / 2, hi - d));
  if (s.system === 'cyl') {
    let ra = place(pt[0], m0, m1);
    const fits = (a: number) => {
      const [zl, zh] = innerRange(i, outer, a, d);
      return zh - zl >= d - 1e-12;
    };
    if (!fits(ra)) {
      let lo = m0;
      let hi = ra;
      for (let k = 0; k < 60; k++) {
        const t = (lo + hi) / 2;
        if (fits(t)) lo = t;
        else hi = t;
      }
      ra = lo;
    }
    const [zl, zh] = innerRange(i, outer, ra, d);
    return [ra, outer - d / 2, place(mid, zl, zh)];
  }
  const tha = place(pt[0] * DEG, m0, m1);
  const [rl, rh] = innerRange(i, outer, tha, d);
  return [place(mid, rl, rh), tha, outer - d / 2];
}

/** The lengths of the coordinate cell's three edges at its corner `point`: cyl Δr, rΔθ, Δz; sph Δr, rΔθ, r sin θ Δφ. */
export function cellDims(system: System, point: Vec3, d: number): [number, number, number] {
  const [r, th] = point;
  return system === 'cyl' ? [d, r * d, d] : [d, r * d, r * Math.sin(th) * d];
}

/** The exact volume of the coordinate cell with corner `point` and side d: cyl ½(r₁² − r₀²)Δθ Δz; sph (r₁³ − r₀³)/3 (cos θ₀ − cos θ₁) Δφ. */
export function cellVolume(system: System, point: Vec3, d: number): number {
  const [r, th] = point;
  if (system === 'cyl') return 0.5 * ((r + d) ** 2 - r * r) * d * d;
  return (((r + d) ** 3 - r ** 3) / 3) * (Math.cos(th) - Math.cos(th + d)) * d;
}

/** The 12 edges of the cylindrical cell: [0] the r-edge, [1] the θ-edge, [2] the z-edge at the corner, then the other nine. */
export function cylCellEdges(r0: number, t0: number, z0: number, d: number, n = 24): Vec3[][] {
  const r1 = r0 + d;
  const t1 = t0 + d;
  const z1 = z0 + d;
  const rEdge = (t: number, z: number): Vec3[] => [cylPt(r0, t, z), cylPt(r1, t, z)];
  const tEdge = (r: number, z: number): Vec3[] => Array.from({ length: n + 1 }, (_, k) => cylPt(r, t0 + (d * k) / n, z));
  const zEdge = (r: number, t: number): Vec3[] => [cylPt(r, t, z0), cylPt(r, t, z1)];
  return [rEdge(t0, z0), tEdge(r0, z0), zEdge(r0, t0), rEdge(t1, z0), rEdge(t0, z1), rEdge(t1, z1), tEdge(r1, z0), tEdge(r0, z1), tEdge(r1, z1), zEdge(r1, t0), zEdge(r0, t1), zEdge(r1, t1)];
}

/** The 6 faces of the cylindrical cell, each as the closed polygon of its boundary (for a translucent fill). */
export function cylCellFaces(r0: number, t0: number, z0: number, d: number, n = 16): Vec3[][] {
  const r1 = r0 + d;
  const t1 = t0 + d;
  const z1 = z0 + d;
  const arc = (r: number, z: number, rev = false): Vec3[] => Array.from({ length: n + 1 }, (_, k) => cylPt(r, rev ? t1 - (d * k) / n : t0 + (d * k) / n, z));
  return [
    [...arc(r0, z0), ...arc(r0, z1, true)],
    [...arc(r1, z0), ...arc(r1, z1, true)],
    [...arc(r0, z0), ...arc(r1, z0, true)],
    [...arc(r0, z1), ...arc(r1, z1, true)],
    [cylPt(r0, t0, z0), cylPt(r1, t0, z0), cylPt(r1, t0, z1), cylPt(r0, t0, z1)],
    [cylPt(r0, t1, z0), cylPt(r1, t1, z0), cylPt(r1, t1, z1), cylPt(r0, t1, z1)],
  ];
}

/** The 12 edges of the spherical cell: [0] the r-edge, [1] the θ-edge, [2] the φ-edge at the corner, then the other nine. */
export function sphCellEdges(r0: number, th0: number, ph0: number, d: number, n = 24): Vec3[][] {
  const r1 = r0 + d;
  const t1 = th0 + d;
  const p1 = ph0 + d;
  const rEdge = (t: number, p: number): Vec3[] => [sphPt(r0, t, p), sphPt(r1, t, p)];
  const tEdge = (r: number, p: number): Vec3[] => Array.from({ length: n + 1 }, (_, k) => sphPt(r, th0 + (d * k) / n, p));
  const pEdge = (r: number, t: number): Vec3[] => Array.from({ length: n + 1 }, (_, k) => sphPt(r, t, ph0 + (d * k) / n));
  return [rEdge(th0, ph0), tEdge(r0, ph0), pEdge(r0, th0), rEdge(t1, ph0), rEdge(th0, p1), rEdge(t1, p1), tEdge(r1, ph0), tEdge(r0, p1), tEdge(r1, p1), pEdge(r1, th0), pEdge(r0, t1), pEdge(r1, t1)];
}

/** The 6 faces of the spherical cell, each as the closed polygon of its boundary. */
export function sphCellFaces(r0: number, th0: number, ph0: number, d: number, n = 16): Vec3[][] {
  const r1 = r0 + d;
  const t1 = th0 + d;
  const p1 = ph0 + d;
  const loop = (P: (a: number, b: number) => Vec3): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i < n; i++) out.push(P(i / n, 0));
    for (let i = 0; i < n; i++) out.push(P(1, i / n));
    for (let i = 0; i < n; i++) out.push(P(1 - i / n, 1));
    for (let i = 0; i < n; i++) out.push(P(0, 1 - i / n));
    return out;
  };
  const R = (a: number) => r0 + d * a;
  const T = (a: number) => th0 + d * a;
  const F = (a: number) => ph0 + d * a;
  return [
    loop((a, b) => sphPt(r0, T(a), F(b))),
    loop((a, b) => sphPt(r1, T(a), F(b))),
    loop((a, b) => sphPt(R(a), th0, F(b))),
    loop((a, b) => sphPt(R(a), t1, F(b))),
    loop((a, b) => sphPt(R(a), T(b), ph0)),
    loop((a, b) => sphPt(R(a), T(b), p1)),
  ];
}

/**
 * The wireframe of a CS solid as a surface of revolution of its profile: meridians (every boundary piece off the axis at
 * `nm` azimuths), parallels (circles through a few points of each piece) and its edges (bold: the circles through the
 * pieces' end points off the axis, where two bounding surfaces meet).
 */
export function revolveWire(id: CsId, nm = 12, np = 4): { wire: Vec3[][]; edges: Vec3[][] } {
  const s = CS[id];
  const wire: Vec3[][] = [];
  const edges: Vec3[][] = [];
  const seen: Pt[] = [];
  const circ = (rho: number, z: number) => Array.from({ length: 97 }, (_, k) => [rho * Math.cos((TAU * k) / 96), rho * Math.sin((TAU * k) / 96), z] as Vec3);
  for (const piece of s.pieces) {
    if (piece.every((q) => q[0] < 1e-9)) continue;
    for (let j = 0; j < nm; j++) {
      const a = (TAU * j) / nm;
      wire.push(piece.map((q) => [q[0] * Math.cos(a), q[0] * Math.sin(a), q[1]] as Vec3));
    }
    // parallels at np points evenly spaced in arc length along the piece
    const cum = [0];
    for (let k = 1; k < piece.length; k++) cum.push(cum[k - 1] + Math.hypot(piece[k][0] - piece[k - 1][0], piece[k][1] - piece[k - 1][1]));
    const L = cum[cum.length - 1];
    for (let i = 1; i <= np; i++) {
      const target = (L * i) / (np + 1);
      let k = 1;
      while (k < piece.length - 1 && cum[k] < target) k++;
      const u = (target - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
      const rho = piece[k - 1][0] + u * (piece[k][0] - piece[k - 1][0]);
      const z = piece[k - 1][1] + u * (piece[k][1] - piece[k - 1][1]);
      if (rho > 1e-6) wire.push(circ(rho, z));
    }
    for (const q of [piece[0], piece[piece.length - 1]]) {
      if (q[0] < 1e-6 || seen.some((v) => Math.hypot(v[0] - q[0], v[1] - q[1]) < 1e-9)) continue;
      seen.push(q);
      edges.push(circ(q[0], q[1]));
    }
  }
  return { wire, edges };
}

/** The 3D window of a CS solid: a box around the solid of revolution. */
export function csBox(id: CsId): Box3 {
  const w = CS[id].window;
  const R = w.rho[1];
  return { x: [-R, R], y: [-R, R], z: w.z };
}

/* ---- TeX for the figure's readouts (rendered at build time by TripleLab.astro) */

export interface TexEntry {
  readonly tex: string;
  /** a plain-text fallback */
  readonly text: string;
}

/**
 * Every formula a TripleLab readout shows, by key: `ts:<id>:<order>:iter|lo|hi`, `ts:<id>:vol`, `cs:<id>:iter|lo|hi|vol`,
 * `dv:<system>`, `cell:<system>`.
 */
export function texTable(): Record<string, TexEntry> {
  const out: Record<string, TexEntry> = {};
  for (const id of TS_IDS) {
    const s = TS[id];
    for (const o of s.orderList) {
      const sp = s.orders[o] as OrderSpec;
      out[`ts:${id}:${o}:iter`] = { tex: sp.iteratedTex, text: sp.iteratedText };
      out[`ts:${id}:${o}:lo`] = { tex: `${o}=${sp.lo.tex}`, text: `${o} = ${sp.lo.text}` };
      out[`ts:${id}:${o}:hi`] = { tex: `${o}=${sp.hi.tex}`, text: `${o} = ${sp.hi.text}` };
    }
    out[`ts:${id}:vol`] = { tex: `V=${s.volume.tex}`, text: `V = ${s.volume.text}` };
  }
  for (const id of CS_IDS) {
    const s = CS[id];
    const inner = s.limits[2];
    out[`cs:${id}:iter`] = { tex: s.iteratedTex, text: s.iteratedText };
    out[`cs:${id}:lo`] = { tex: `${inner.v}=${inner.lo.tex}`, text: `${inner.vText} = ${inner.lo.text}` };
    out[`cs:${id}:hi`] = { tex: `${inner.v}=${inner.hi.tex}`, text: `${inner.vText} = ${inner.hi.text}` };
    out[`cs:${id}:vol`] = { tex: `V=${s.volume.tex}`, text: `V = ${s.volume.text}` };
  }
  for (const sy of ['cyl', 'sph'] as const) {
    out[`dv:${sy}`] = { tex: DV_TEX[sy], text: DV_TEXT[sy] };
    out[`cell:${sy}`] = { tex: CELL_TEX[sy], text: CELL_TEXT[sy] };
  }
  return out;
}
