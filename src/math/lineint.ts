/**
 * MODEL SPECIFICATION: line integrals in the plane: the scalar line integral ∫_C f ds and the work ∫_C F·dr, their
 * independence of the parametrisation, the sign change under reversal, and path independence for a gradient field
 * (lessons 11.4 and 11.5).
 *
 * Models:        LC, a registry of plane curves r(t), t ∈ [a, b], with EXACT closed forms of r and r′ and their tex (a
 *                piecewise curve, `corner`, stores its smooth pieces); LS, scalar functions f(x, y); LF, plane fields
 *                F = (P, Q) with exact P, Q, P_y, Q_x and, where one exists, the potential φ (∇φ = F). The shared fields
 *                rotation, shear, vortex, source and saddle are the closed forms of src/math/vfields.ts (VF); `notes`
 *                (x², xy) and `cons` (2xy, x² + 1) = ∇(x²y + y) are stored here. SCALAR_PAIRS and WORK_PAIRS hold, for
 *                every preset pair and every smooth piece of the curve, the substituted integrands f(r(t)), |r′(t)|,
 *                P(r(t)), Q(r(t)), x′(t), y′(t) and the simplified integrand as tex with its closed form g(t), generated
 *                with sympy (screens/tools/ch11_lineint_gen.py, 2026-11-30). EX is the table of exact values (sympy).
 * Equations:     ∫_C f ds = ∫_a^b f(r(t)) |r′(t)| dt, the limit of the sums Σ f(P_i) Δs_i over finer cuts of C (Δs_i the
 *                length of the i-th piece); ∫_C F·dr = ∫_C P dx + Q dy = ∫_a^b F(r(t))·r′(t) dt with dx = x′(t) dt,
 *                dy = y′(t) dt. The reversed curve −C is r(a + b − t), t ∈ [a, b]: ∫_{−C} F·dr = −∫_C F·dr while
 *                ∫_{−C} f ds = ∫_C f ds (ds = |r′| dt is a length, it has no direction). A reparametrisation t = g(u) with
 *                g increasing changes neither. When F = ∇φ, ∫_C F·dr = φ(B) − φ(A) on every path from A to B (the
 *                fundamental theorem for line integrals, lesson 11.5); `cons` has φ = x²y + y. The vortex
 *                (−y, x)/(x² + y²) has P_y = Q_x off the origin, yet its work once around a counter-clockwise circle is
 *                2π when the circle encloses the origin and 0 when it does not (the hole).
 * Probes:        scalarIntegral, work and runningWork are composite Simpson sums in the parameter (n = 2000 panels by
 *                default, split at the pieces of a piecewise curve: Simpson needs a smooth integrand on each panel run);
 *                riemannSum is Σ f(P_i)Δs_i with P_i at the parameter midpoint of the piece and Δs_i its chord, the
 *                figure's picture of the definition (error ∝ 1/n²). All are numerical probes, never proofs; the figure
 *                labels them "חישוב נומרי" and prints the exact value only when the pair is in EX.
 * Ignored:       the field at a singular point (vortex, source: the origin): a curve through it has no line integral
 *                (`throughSingular`), and a path within NEAR_SING of it is not integrated by the figure.
 * Valid when:    the curve is piecewise smooth and avoids the singular points; `reparametrise` is for a smooth curve (one
 *                piece) and an increasing g.
 *
 * Drives the figure LineIntLab (src/sims/LineIntLab.tsx).
 */

import { simpson } from './multivar';
import { VF, type Closed2, type VfId } from './vfields';

export type Pt = readonly [number, number];
export type Field = (x: number, y: number) => Pt;
export type Scalar = (x: number, y: number) => number;
export type Window = { readonly x: readonly [number, number]; readonly y: readonly [number, number] };

/* ---------------------------------------------------------------- curves */

export interface CurvePiece {
  readonly r: (t: number) => Pt;
  readonly dr: (t: number) => Pt;
  readonly range: readonly [number, number];
  /** \vec r(t) on this piece, tex */
  readonly tex: string;
  /** \vec r\,'(t) on this piece, tex */
  readonly drTex: string;
}

/** a piecewise smooth parametrised curve; `pieces` are its smooth pieces in order (one for a smooth curve) */
export interface Curve {
  readonly r: (t: number) => Pt;
  readonly dr: (t: number) => Pt;
  readonly range: readonly [number, number];
  readonly closed: boolean;
  readonly pieces: readonly CurvePiece[];
}

export type LcId = 'segment' | 'parab' | 'semicircle' | 'circle' | 'quarter-ellipse' | 'diagonal' | 'corner';
export const LC_IDS: readonly LcId[] = ['segment', 'parab', 'semicircle', 'circle', 'quarter-ellipse', 'diagonal', 'corner'];
export const isLcId = (x: unknown): x is LcId => typeof x === 'string' && (LC_IDS as readonly string[]).includes(x);

export interface LcPreset extends Curve {
  readonly id: LcId;
  /** \vec r(t)=… as tex (a piecewise curve: its pieces in `pieces`) */
  readonly tex: string;
  /** the curve as plain text for selects and labels */
  readonly formula: string;
  /** a Hebrew description */
  readonly text: string;
  /** the range as tex, "0\le t\le 1" */
  readonly rangeTex: string;
  /** the plot window (equal scales are applied by the figure) */
  readonly window: Window;
}

/** a curve from its smooth pieces: r and r′ dispatch to the piece containing t (the earlier piece at a break) */
function joined(pieces: readonly CurvePiece[], closed: boolean): Curve {
  const at = (t: number) => pieces.find((p) => t <= p.range[1]) ?? pieces[pieces.length - 1];
  return {
    r: (t) => at(t).r(t),
    dr: (t) => at(t).dr(t),
    range: [pieces[0].range[0], pieces[pieces.length - 1].range[1]],
    closed,
    pieces,
  };
}
const piece = (r: (t: number) => Pt, dr: (t: number) => Pt, range: readonly [number, number], tex: string, drTex: string): CurvePiece => ({ r, dr, range, tex, drTex });
const smooth = (p: CurvePiece, closed = false): Curve => joined([p], closed);

const PI = Math.PI;
export const LC: Record<LcId, LcPreset> = {
  segment: {
    id: 'segment',
    ...smooth(piece((t) => [2 * t, t], () => [2, 1], [0, 1], '(2t,\\,t)', '(2,\\,1)')),
    tex: '\\vec r(t)=(2t,\\,t)',
    formula: '(2t, t), 0 ≤ t ≤ 1',
    text: 'הקטע מ-(0, 0) אל (2, 1)',
    rangeTex: '0\\le t\\le 1',
    window: { x: [-0.6, 2.6], y: [-1.1, 2.1] },
  },
  parab: {
    id: 'parab',
    ...smooth(piece((t) => [t, t * t], (t) => [1, 2 * t], [0, 1], '(t,\\,t^2)', '(1,\\,2t)')),
    tex: '\\vec r(t)=(t,\\,t^2)',
    formula: '(t, t²), 0 ≤ t ≤ 1',
    text: 'קשת הפרבולה y = x² מ-(0, 0) אל (1, 1)',
    rangeTex: '0\\le t\\le 1',
    window: { x: [-0.7, 1.7], y: [-0.7, 1.7] },
  },
  semicircle: {
    id: 'semicircle',
    ...smooth(piece((t) => [Math.cos(t), Math.sin(t)], (t) => [-Math.sin(t), Math.cos(t)], [0, PI], '(\\cos t,\\,\\sin t)', '(-\\sin t,\\,\\cos t)')),
    tex: '\\vec r(t)=(\\cos t,\\,\\sin t)',
    formula: '(cos t, sin t), 0 ≤ t ≤ π',
    text: 'חצי מעגל היחידה העליון מ-(1, 0) אל (−1, 0)',
    rangeTex: '0\\le t\\le \\pi',
    window: { x: [-1.6, 1.6], y: [-1.1, 2.1] },
  },
  circle: {
    id: 'circle',
    ...smooth(piece((t) => [Math.cos(t), Math.sin(t)], (t) => [-Math.sin(t), Math.cos(t)], [0, 2 * PI], '(\\cos t,\\,\\sin t)', '(-\\sin t,\\,\\cos t)'), true),
    tex: '\\vec r(t)=(\\cos t,\\,\\sin t)',
    formula: '(cos t, sin t), 0 ≤ t ≤ 2π',
    text: 'מעגל היחידה, פעם אחת נגד כיוון השעון',
    rangeTex: '0\\le t\\le 2\\pi',
    window: { x: [-1.6, 1.6], y: [-1.6, 1.6] },
  },
  'quarter-ellipse': {
    id: 'quarter-ellipse',
    ...smooth(piece((t) => [Math.cos(t), 2 * Math.sin(t)], (t) => [-Math.sin(t), 2 * Math.cos(t)], [0, PI / 2], '(\\cos t,\\,2\\sin t)', '(-\\sin t,\\,2\\cos t)')),
    tex: '\\vec r(t)=(\\cos t,\\,2\\sin t)',
    formula: '(cos t, 2 sin t), 0 ≤ t ≤ π/2',
    text: 'רבע האליפסה x² + y²/4 = 1 מ-(1, 0) אל (0, 2)',
    rangeTex: '0\\le t\\le \\tfrac{\\pi}{2}',
    window: { x: [-0.9, 1.9], y: [-0.4, 2.4] },
  },
  diagonal: {
    id: 'diagonal',
    ...smooth(piece((t) => [t, t], () => [1, 1], [0, 1], '(t,\\,t)', '(1,\\,1)')),
    tex: '\\vec r(t)=(t,\\,t)',
    formula: '(t, t), 0 ≤ t ≤ 1',
    text: 'האלכסון מ-(0, 0) אל (1, 1)',
    rangeTex: '0\\le t\\le 1',
    window: { x: [-0.7, 1.7], y: [-0.7, 1.7] },
  },
  corner: {
    id: 'corner',
    ...joined(
      [piece((t) => [t, 0], () => [1, 0], [0, 1], '(t,\\,0)', '(1,\\,0)'), piece((t) => [1, t - 1], () => [0, 1], [1, 2], '(1,\\,t-1)', '(0,\\,1)')],
      false,
    ),
    tex: '\\vec r(t)=\\begin{cases}(t,\\,0) & 0\\le t\\le 1\\\\ (1,\\,t-1) & 1\\le t\\le 2\\end{cases}',
    formula: '(0, 0) → (1, 0) → (1, 1)',
    text: 'הפינה: מ-(0, 0) אל (1, 0) ומשם אל (1, 1)',
    rangeTex: '0\\le t\\le 2',
    window: { x: [-0.7, 1.7], y: [-0.7, 1.7] },
  },
};

const curveOf = (c: LcId | Curve): Curve => (typeof c === 'string' ? LC[c] : c);

/** −C: r(a + b − t), t ∈ [a, b]; r′ changes sign, the pieces run in the opposite order */
export function reversedCurve(c: LcId | Curve): Curve {
  const C = curveOf(c);
  const [a, b] = C.range;
  const flip = (p: CurvePiece): CurvePiece => ({
    r: (t) => p.r(a + b - t),
    dr: (t) => {
      const d = p.dr(a + b - t);
      return [-d[0], -d[1]];
    },
    range: [a + b - p.range[1], a + b - p.range[0]],
    tex: p.tex,
    drTex: p.drTex,
  });
  return joined([...C.pieces].reverse().map(flip), C.closed);
}

/** the curve run with the new parameter u, t = g(u) (g increasing, g(u0) = a, g(u1) = b): one smooth piece */
export function reparametrise(c: LcId | Curve, g: (u: number) => number, dg: (u: number) => number, range: readonly [number, number]): Curve {
  const C = curveOf(c);
  return smooth(
    piece(
      (u) => C.r(g(u)),
      (u) => {
        const d = C.dr(g(u));
        const k = dg(u);
        return [d[0] * k, d[1] * k];
      },
      range,
      '',
      '',
    ),
    C.closed,
  );
}

/**
 * The quadratic Bézier from A to B whose control point is the chord's midpoint moved by bulge·|AB| along the chord's left
 * normal (counter-clockwise from A→B); bulge = 0 is the segment AB. r(s) = (1 − s)²A + 2s(1 − s)C + s²B, s ∈ [0, 1].
 */
export function bezierPath(A: Pt, B: Pt, bulge: number): Curve {
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  // the left normal times |AB| is (−dy, dx): bulge·|AB| along the unit normal
  const C: Pt = [(A[0] + B[0]) / 2 - bulge * dy, (A[1] + B[1]) / 2 + bulge * dx];
  return smooth(
    piece(
      (s) => {
        const u = 1 - s;
        return [u * u * A[0] + 2 * s * u * C[0] + s * s * B[0], u * u * A[1] + 2 * s * u * C[1] + s * s * B[1]];
      },
      (s) => [2 * (1 - s) * (C[0] - A[0]) + 2 * s * (B[0] - C[0]), 2 * (1 - s) * (C[1] - A[1]) + 2 * s * (B[1] - C[1])],
      [0, 1],
      '',
      '',
    ),
  );
}

/** the segment from A to B, s ∈ [0, 1] (bezierPath with bulge 0) */
export const segmentPath = (A: Pt, B: Pt): Curve => bezierPath(A, B, 0);

export interface Loop extends Curve {
  readonly centre: Pt;
  readonly R: number;
}

/** the circle of radius R about `centre`, once counter-clockwise from its rightmost point, t ∈ [0, 2π] */
export function loop(centre: Pt, R: number): Loop {
  const c = smooth(
    piece(
      (t) => [centre[0] + R * Math.cos(t), centre[1] + R * Math.sin(t)],
      (t) => [-R * Math.sin(t), R * Math.cos(t)],
      [0, 2 * PI],
      '',
      '',
    ),
    true,
  );
  return { ...c, centre, R };
}

/** the loop (a circle) encloses the point strictly: |point − centre| < R */
export const encloses = (l: { readonly centre: Pt; readonly R: number }, point: Pt): boolean => Math.hypot(point[0] - l.centre[0], point[1] - l.centre[1]) < l.R;

/** the smallest distance from p to the points of the curve, sampled at n + 1 parameters per piece */
export function minDistance(c: LcId | Curve, p: Pt, n = 400): number {
  const C = curveOf(c);
  let d = Infinity;
  for (const pc of C.pieces) {
    for (let i = 0; i <= n; i++) {
      const q = pc.r(pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / n);
      d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1]));
    }
  }
  return d;
}

/* ---------------------------------------------------------------- scalar functions */

export type LsId = 'one' | 'xy' | 'x' | 'y' | 'x2';
export const LS_IDS: readonly LsId[] = ['one', 'xy', 'x', 'y', 'x2'];
export const isLsId = (x: unknown): x is LsId => typeof x === 'string' && (LS_IDS as readonly string[]).includes(x);

export interface LsPreset {
  readonly id: LsId;
  /** f(x,y)=… as tex */
  readonly tex: string;
  /** the formula as plain text */
  readonly formula: string;
  readonly f: Scalar;
}

export const LS: Record<LsId, LsPreset> = {
  one: { id: 'one', tex: 'f(x,y)=1', formula: '1', f: () => 1 },
  xy: { id: 'xy', tex: 'f(x,y)=xy', formula: 'xy', f: (x, y) => x * y },
  x: { id: 'x', tex: 'f(x,y)=x', formula: 'x', f: (x) => x },
  y: { id: 'y', tex: 'f(x,y)=y', formula: 'y', f: (_x, y) => y },
  x2: { id: 'x2', tex: 'f(x,y)=x^2', formula: 'x²', f: (x) => x * x },
};

const scalarOf = (f: LsId | Scalar): Scalar => (typeof f === 'string' ? LS[f].f : f);

/* ---------------------------------------------------------------- fields */

export type LfId = 'rotation' | 'shear' | 'vortex' | 'source' | 'saddle' | 'notes' | 'cons';
export const LF_IDS: readonly LfId[] = ['rotation', 'shear', 'vortex', 'source', 'saddle', 'notes', 'cons'];
/** the fields of the `paths` mode select */
export const PATH_IDS: readonly LfId[] = ['cons', 'rotation', 'shear', 'vortex', 'source', 'saddle'];
export const isLfId = (x: unknown): x is LfId => typeof x === 'string' && (LF_IDS as readonly string[]).includes(x);

export interface LfPreset {
  readonly id: LfId;
  /** \vec F(x,y)=… as tex */
  readonly tex: string;
  /** the field as plain text, "(−y, x)" */
  readonly formula: string;
  /** a Hebrew name */
  readonly text: string;
  readonly P: Closed2;
  readonly Q: Closed2;
  readonly Py: Closed2;
  readonly Qx: Closed2;
  /** P_y = Q_x holds identically (off the singular points) */
  readonly curlFree: boolean;
  /** φ with ∇φ = F off the singular points, or null */
  readonly potential: Closed2 | null;
  /** the spacing of the potential's drawn level curves φ = k·levelStep */
  readonly levelStep?: number;
  /** points where F is not defined */
  readonly singular: readonly Pt[];
}

const cf = (f: Scalar, tex: string, text: string): Closed2 => ({ f, tex, text });

function shared(id: VfId & LfId, curlFree: boolean): LfPreset {
  const v = VF[id];
  return {
    id,
    tex: v.tex,
    formula: v.formula,
    text: v.text,
    P: v.P,
    Q: v.Q,
    Py: v.Py,
    Qx: v.Qx,
    curlFree,
    potential: v.potential,
    levelStep: v.levelStep,
    singular: v.singular,
  };
}

export const LF: Record<LfId, LfPreset> = {
  rotation: shared('rotation', false),
  shear: shared('shear', false),
  vortex: shared('vortex', true),
  source: shared('source', true),
  saddle: shared('saddle', true),
  notes: {
    id: 'notes',
    tex: '\\vec F(x,y)=(x^2,\\,xy)',
    formula: '(x², xy)',
    text: 'השדה מהסיכומים',
    P: cf((x) => x * x, 'x^2', 'x²'),
    Q: cf((x, y) => x * y, 'xy', 'xy'),
    Py: cf(() => 0, '0', '0'),
    Qx: cf((_x, y) => y, 'y', 'y'),
    curlFree: false,
    potential: null,
    singular: [],
  },
  cons: {
    id: 'cons',
    tex: '\\vec F(x,y)=(2xy,\\,x^2+1)',
    formula: '(2xy, x² + 1)',
    text: 'שדה גרדיאנט',
    P: cf((x, y) => 2 * x * y, '2xy', '2xy'),
    Q: cf((x) => x * x + 1, 'x^2+1', 'x² + 1'),
    Py: cf((x) => 2 * x, '2x', '2x'),
    Qx: cf((x) => 2 * x, '2x', '2x'),
    curlFree: true,
    potential: cf((x, y) => x * x * y + y, 'x^2y+y', 'x²y + y'),
    levelStep: 2,
    singular: [],
  },
};

export const fieldAt = (id: LfId, x: number, y: number): Pt => [LF[id].P.f(x, y), LF[id].Q.f(x, y)];
const fieldOf = (F: LfId | Field): Field => (typeof F === 'string' ? (x, y) => fieldAt(F, x, y) : F);

/** φ(B) − φ(A) from the stored potential, or null when the preset has none */
export function potentialDiff(id: LfId, A: Pt, B: Pt): number | null {
  const phi = LF[id].potential;
  return phi ? phi.f(B[0], B[1]) - phi.f(A[0], A[1]) : null;
}

/** the curve passes through a singular point of the field (its line integral is not defined) */
export const throughSingular = (id: LfId, c: LcId | Curve, tol = 1e-9): boolean => LF[id].singular.some((s) => minDistance(c, s) < tol);

/** the figure does not integrate along a path within this distance of a singular point (Simpson would be inaccurate) */
export const NEAR_SING = 0.05;
export const nearSingularPath = (id: LfId, c: LcId | Curve, margin = NEAR_SING): boolean => LF[id].singular.some((s) => minDistance(c, s) < margin);

/* ---------------------------------------------------------------- integrands and integrals */

/** f(r(t)) |r′(t)| */
export const scalarIntegrand = (f: LsId | Scalar, c: LcId | Curve) => {
  const fn = scalarOf(f);
  const C = curveOf(c);
  return (t: number): number => {
    const [x, y] = C.r(t);
    const [dx, dy] = C.dr(t);
    return fn(x, y) * Math.hypot(dx, dy);
  };
};

/** F(r(t))·r′(t) on C (reversed: on −C) */
export const workIntegrand = (F: LfId | Field, c: LcId | Curve, reversed = false) => {
  const Fn = fieldOf(F);
  const C = reversed ? reversedCurve(c) : curveOf(c);
  return (t: number): number => {
    const [x, y] = C.r(t);
    const [dx, dy] = C.dr(t);
    const [P, Q] = Fn(x, y);
    return P * dx + Q * dy;
  };
};

/**
 * Composite Simpson over the parameter up to t1, split at the pieces (n panels for the whole range, shared by length); each
 * piece is integrated with its own closed forms, so a break point takes that piece's one-sided value.
 */
function integratePieces(C: Curve, make: (p: CurvePiece) => (t: number) => number, n: number, t1 = C.range[1]): number {
  const [a, b] = C.range;
  let s = 0;
  for (const p of C.pieces) {
    const lo = p.range[0];
    const hi = Math.min(p.range[1], t1);
    if (hi <= lo) continue;
    const m = Math.max(2, 2 * Math.ceil((n * (hi - lo)) / (b - a) / 2));
    s += simpson(make(p), lo, hi, m);
  }
  return s;
}

/** ∫_C f ds = ∫ f(r(t))|r′(t)| dt by composite Simpson with n panels, split at the pieces (a probe) */
export function scalarIntegral(f: LsId | Scalar, c: LcId | Curve, n = 2000): number {
  const fn = scalarOf(f);
  return integratePieces(
    curveOf(c),
    (p) => (t) => {
      const [x, y] = p.r(t);
      const [dx, dy] = p.dr(t);
      return fn(x, y) * Math.hypot(dx, dy);
    },
    n,
  );
}

function workPiece(Fn: Field) {
  return (p: CurvePiece) => (t: number) => {
    const [x, y] = p.r(t);
    const [dx, dy] = p.dr(t);
    const [P, Q] = Fn(x, y);
    return P * dx + Q * dy;
  };
}

/** ∫_C F·dr = ∫ F(r(t))·r′(t) dt by composite Simpson with n panels, split at the pieces (reversed: along −C) (a probe) */
export function work(F: LfId | Field, c: LcId | Curve, reversed = false, n = 2000): number {
  const C = reversed ? reversedCurve(c) : curveOf(c);
  return integratePieces(C, workPiece(fieldOf(F)), n);
}

/** W(t) = ∫_a^t F(r(τ))·r′(τ) dτ (reversed: along −C, whose parameter also runs from a to b) (a probe) */
export function runningWork(F: LfId | Field, c: LcId | Curve, t: number, reversed = false, n = 2000): number {
  const C = reversed ? reversedCurve(c) : curveOf(c);
  const tt = Math.min(Math.max(t, C.range[0]), C.range[1]);
  return integratePieces(C, workPiece(fieldOf(F)), n, tt);
}

/**
 * The cumulative integral of a per-piece integrand at m + 1 equally spaced parameters (the breaks of the pieces must be
 * among them: m a multiple of the number of pieces for `corner`). Each step [t_i, t_{i+1}] is one Simpson panel pair
 * (error O(h⁴) on a smooth piece). For drawing a running work W(t).
 */
export function cumulative(c: LcId | Curve, make: (p: CurvePiece) => (t: number) => number, m: number): { t: number[]; v: number[] } {
  const C = curveOf(c);
  const [a, b] = C.range;
  const h = (b - a) / m;
  const ts: number[] = [a];
  const vs: number[] = [0];
  let acc = 0;
  for (let i = 0; i < m; i++) {
    const t0 = a + i * h;
    const t1 = a + (i + 1) * h;
    const mid = (t0 + t1) / 2;
    const p = C.pieces.find((q) => mid <= q.range[1]) ?? C.pieces[C.pieces.length - 1];
    const g = make(p);
    acc += (h / 6) * (g(t0) + 4 * g(mid) + g(t1));
    ts.push(t1);
    vs.push(acc);
  }
  return { t: ts, v: vs };
}
export const workPieceIntegrand = (F: LfId | Field) => workPiece(fieldOf(F));

/* ---------------------------------------------------------------- the Riemann sum of the definition */

export interface RiemannPiece {
  /** the parameters of the piece's ends and of P_i (the parameter midpoint) */
  readonly t0: number;
  readonly t1: number;
  readonly tm: number;
  /** the piece's end points on the curve and P_i */
  readonly a: Pt;
  readonly b: Pt;
  readonly P: Pt;
  /** Δs_i: the chord length |b − a| */
  readonly ds: number;
  /** f(P_i) */
  readonly fP: number;
}

/**
 * The curve cut into n pieces: each smooth piece of the curve gets a share of n proportional to its parameter length (at
 * least one), cut at equal parameter steps; P_i is the parameter midpoint and Δs_i the chord.
 */
export function riemannPieces(f: LsId | Scalar, c: LcId | Curve, n: number): RiemannPiece[] {
  const fn = scalarOf(f);
  const C = curveOf(c);
  const [a, b] = C.range;
  const K = C.pieces.length;
  const N = Math.max(K, Math.round(n));
  const share: number[] = [];
  let left = N;
  C.pieces.forEach((p, k) => {
    const want = k === K - 1 ? left : Math.max(1, Math.min(left - (K - 1 - k), Math.round((N * (p.range[1] - p.range[0])) / (b - a))));
    share.push(want);
    left -= want;
  });
  const out: RiemannPiece[] = [];
  C.pieces.forEach((p, k) => {
    const [lo, hi] = p.range;
    const m = share[k];
    for (let i = 0; i < m; i++) {
      const t0 = lo + ((hi - lo) * i) / m;
      const t1 = lo + ((hi - lo) * (i + 1)) / m;
      const tm = (t0 + t1) / 2;
      const A = p.r(t0);
      const B = p.r(t1);
      const P = p.r(tm);
      out.push({ t0, t1, tm, a: A, b: B, P, ds: Math.hypot(B[0] - A[0], B[1] - A[1]), fP: fn(P[0], P[1]) });
    }
  });
  return out;
}

/** Σ f(P_i) Δs_i over n pieces (riemannPieces): the sum of the definition, → ∫_C f ds with error ∝ 1/n² */
export const riemannSum = (f: LsId | Scalar, c: LcId | Curve, n: number): number => riemannPieces(f, c, n).reduce((s, q) => s + q.fP * q.ds, 0);

/* ---------------------------------------------------------------- the angle between F and r′ */

/** the angle (degrees, 0…180) between F(r(t)) and r′(t) on C (reversed: −C), or null when |F| or |r′| < 1e-9 */
export function angleFr(F: LfId | Field, c: LcId | Curve, t: number, reversed = false): number | null {
  const C = reversed ? reversedCurve(c) : curveOf(c);
  const [x, y] = C.r(t);
  const [dx, dy] = C.dr(t);
  const [P, Q] = fieldOf(F)(x, y);
  const m = Math.hypot(P, Q) * Math.hypot(dx, dy);
  if (!(m > 1e-9)) return null;
  return (Math.acos(Math.max(-1, Math.min(1, (P * dx + Q * dy) / m))) * 180) / PI;
}

/* ---------------------------------------------------------------- drawing scales (fixed per preset, printed) */

const NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
/** the largest 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 × 10ᵏ not above x */
export function niceFloor(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  let best = 1;
  for (const k of NICE) if (k <= m + 1e-12) best = k;
  return Number((best * 10 ** e).toPrecision(6));
}

/** the arrow grid: cells × cells cell centres of the window, minus the points within `exclude` of a singular point */
export function arrowGrid(id: LfId, win: Window, cells: number, exclude = 0.25): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const q: Pt = [win.x[0] + ((i + 0.5) * (win.x[1] - win.x[0])) / cells, win.y[0] + ((j + 0.5) * (win.y[1] - win.y[0])) / cells];
      if (LF[id].singular.some((s) => Math.hypot(q[0] - s[0], q[1] - s[1]) < exclude)) continue;
      out.push(q);
    }
  }
  return out;
}

/**
 * The arrow factor (plane units of arrow per unit of |F|) of a field on a window with an arrow grid of `cells` cells: a
 * round number at most 0.9 × the cell size over the largest |F| among the drawn grid arrows (those within 0.25 of a
 * singular point are not drawn), so no grid arrow is longer than 0.9 of a cell (as FieldLab's arrows). Fixed by the preset
 * and the window, printed by the figure; never changed by the learner's point or path. (The vectors at the moving point of
 * `work` have their own factor, pointScale, so they stay legible where the grid arrows are short.)
 */
export function arrowScale(id: LfId, win: Window, cells = 9): number {
  const max = Math.max(0, ...arrowGrid(id, win, cells).map((q) => Math.hypot(...fieldAt(id, q[0], q[1]))));
  if (!(max > 1e-12)) return 1;
  return niceFloor((0.9 * arrowCell(win, cells)) / max);
}

/** the size of a cell of the arrow grid (the shorter side of the window over the number of cells) */
export const arrowCell = (win: Window, cells = 9): number => Math.min(win.x[1] - win.x[0], win.y[1] - win.y[0]) / cells;

/**
 * The factor of the two vectors drawn at the moving point of `work`, F(r(t)) and r′(t) (one factor for both, so their angle
 * and the projection of F on the tangent are drawn true): a round number with max(|F|, |r′|)·k ≤ 0.3·window along the curve
 * (points within 0.2 of a singular point left out). Fixed by the pair, printed by the figure.
 */
export function pointScale(f: LfId, c: LcId): number {
  const C = LC[c];
  let m = 0;
  for (const p of C.pieces) {
    for (let i = 0; i <= 200; i++) {
      const t = p.range[0] + ((p.range[1] - p.range[0]) * i) / 200;
      const q = p.r(t);
      m = Math.max(m, Math.hypot(...p.dr(t)));
      if (LF[f].singular.some((s) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 0.2)) continue;
      m = Math.max(m, Math.hypot(...fieldAt(f, q[0], q[1])));
    }
  }
  const w = Math.min(C.window.x[1] - C.window.x[0], C.window.y[1] - C.window.y[0]);
  return m < 1e-12 ? 1 : niceFloor((0.3 * w) / m);
}

/** the fence factor of the scalar picture: plane units of height per unit of f, a round number with max|f|·k ≤ 0.22·window */
export function fenceScale(f: LsId, c: LcId): number {
  const C = LC[c];
  let m = 0;
  for (const p of C.pieces) {
    for (let i = 0; i <= 200; i++) {
      const q = p.r(p.range[0] + ((p.range[1] - p.range[0]) * i) / 200);
      m = Math.max(m, Math.abs(LS[f].f(q[0], q[1])));
    }
  }
  const w = Math.min(C.window.x[1] - C.window.x[0], C.window.y[1] - C.window.y[0]);
  return m < 1e-12 ? 1 : niceFloor((0.22 * w) / m);
}

/** the window of the `paths` mode */
export const PATHS_WINDOW: Window = { x: [-2.5, 2.5], y: [-2.5, 2.5] };

/* ---------------------------------------------------------------- the exact table */

export interface ExactValue {
  readonly id: string;
  readonly kind: 'ds' | 'work';
  /** an LS id (ds) or an LF id (work) */
  readonly integrand: LsId | LfId;
  readonly curve: LcId;
  /** the exact value along C as tex */
  readonly tex: string;
  /** the same as plain text for readouts */
  readonly text: string;
  readonly value: number;
}

const SQ5 = Math.sqrt(5);
export const EX: readonly ExactValue[] = [
  { id: 'ds-seg-xy', kind: 'ds', integrand: 'xy', curve: 'segment', tex: '\\tfrac{2\\sqrt5}{3}', text: '2√5/3', value: (2 * SQ5) / 3 },
  { id: 'ds-parab-x', kind: 'ds', integrand: 'x', curve: 'parab', tex: '\\tfrac{5\\sqrt5-1}{12}', text: '(5√5 − 1)/12', value: (5 * SQ5 - 1) / 12 },
  {
    id: 'ds-parab-len',
    kind: 'ds',
    integrand: 'one',
    curve: 'parab',
    tex: '\\tfrac{\\sqrt5}{2}+\\tfrac14\\ln\\left(2+\\sqrt5\\right)',
    text: '√5/2 + ¼ ln(2 + √5)',
    value: SQ5 / 2 + Math.log(2 + SQ5) / 4,
  },
  { id: 'ds-semi-y', kind: 'ds', integrand: 'y', curve: 'semicircle', tex: '2', text: '2', value: 2 },
  { id: 'ds-circle-x2', kind: 'ds', integrand: 'x2', curve: 'circle', tex: '\\pi', text: 'π', value: PI },
  { id: 'w-rot-semi', kind: 'work', integrand: 'rotation', curve: 'semicircle', tex: '\\pi', text: 'π', value: PI },
  { id: 'w-notes', kind: 'work', integrand: 'notes', curve: 'quarter-ellipse', tex: '1', text: '1', value: 1 },
  { id: 'w-shear-diag', kind: 'work', integrand: 'shear', curve: 'diagonal', tex: '\\tfrac12', text: '½', value: 0.5 },
  { id: 'w-shear-corner', kind: 'work', integrand: 'shear', curve: 'corner', tex: '0', text: '0', value: 0 },
  { id: 'w-cons-parab', kind: 'work', integrand: 'cons', curve: 'parab', tex: '2', text: '2', value: 2 },
  { id: 'w-vortex-circle', kind: 'work', integrand: 'vortex', curve: 'circle', tex: '2\\pi', text: '2π', value: 2 * PI },
  { id: 'w-rot-circle', kind: 'work', integrand: 'rotation', curve: 'circle', tex: '2\\pi', text: '2π', value: 2 * PI },
  { id: 'w-source-circle', kind: 'work', integrand: 'source', curve: 'circle', tex: '0', text: '0', value: 0 },
];

/**
 * The exact value of the pair along C, or along −C when `reversed` (work: −value, the tex and text negated; ds: unchanged),
 * or null when the pair is not in EX.
 */
export function exactFor(kind: 'ds' | 'work', integrand: string, curve: LcId, reversed = false): { id: string; tex: string; text: string; value: number } | null {
  const e = EX.find((q) => q.kind === kind && q.integrand === integrand && q.curve === curve);
  if (!e) return null;
  if (kind === 'ds' || !reversed || e.value === 0) return { id: e.id, tex: e.tex, text: e.text, value: e.value };
  const paren = /[+−-]/.test(e.text) ? `(${e.text})` : e.text;
  return { id: e.id, tex: `-${e.tex}`, text: `−${paren}`, value: -e.value };
}

/* ---------------------------------------------------------------- tex → plain text for readouts */

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const CMD: Record<string, string> = { sin: 'sin', cos: 'cos', ln: 'ln', pi: 'π', cdot: '·', vec: '', le: '≤', varphi: 'φ' };

/**
 * The plain-text spelling of the small tex subset this module stores (\frac, \tfrac, \sqrt, ^, \left( \right), \sin, \cos,
 * \ln, \pi, \cdot, \,): a fraction becomes a/b with a bracketed numerator or denominator when it has more than one term or
 * factor, a power of digits a superscript, the minus sign U+2212. Used by the figure's readouts (plain text in a
 * <bdi dir="ltr">, the house style of the chapter-9 and chapter-10 figures).
 */
export function texText(tex: string): string {
  let i = 0;
  const s = tex;
  const group = (): string => {
    // a brace group, or a single character / command after \frac, \sqrt, ^
    while (s[i] === ' ') i++;
    if (s[i] === '{') {
      i++;
      const out = seq('}');
      i++;
      return out;
    }
    if (s[i] === '\\') return command();
    return s[i++] ?? '';
  };
  const wrap = (x: string) => (/[ +−]/.test(x.trim()) ? `(${x.trim()})` : x.trim());
  const command = (): string => {
    i++;
    if (s[i] === ',' || s[i] === ' ' || s[i] === ';') {
      i++;
      return ' ';
    }
    let name = '';
    while (i < s.length && /[a-zA-Z]/.test(s[i])) name += s[i++];
    if (name === 'frac' || name === 'tfrac' || name === 'dfrac') {
      const a = group();
      const b = group();
      if (name === 'tfrac' && a === '1' && b === '2') return '½';
      if (name === 'tfrac' && a === '1' && b === '4') return '¼';
      return `${wrap(a)}/${wrap(b)}`;
    }
    if (name === 'sqrt') {
      const a = group();
      return /^[0-9a-z]$/.test(a.trim()) ? `√${a.trim()}` : `√(${a.trim()})`;
    }
    if (name === 'left' || name === 'right') return s[i++] ?? '';
    if (name in CMD) return CMD[name];
    return name;
  };
  const seq = (end: string): string => {
    let out = '';
    while (i < s.length && s[i] !== end) {
      const ch = s[i];
      if (ch === '\\') out += command();
      else if (ch === '^') {
        i++;
        const g = group();
        out += /^[0-9-]+$/.test(g) ? [...g].map((d) => SUP[d]).join('') : `^(${g})`;
      } else if (ch === '{') {
        i++;
        out += seq('}');
        i++;
      } else {
        out += ch === '-' ? '−' : ch;
        i++;
      }
    }
    return out;
  };
  return (
    seq('')
      .replace(/\s+/g, ' ')
      // "2 t" → "2t", "5 (" → "5(", "2 √5" → "2√5": a number times a one-letter variable is written without a space
      // (not the 5 of √5: "√5 t" keeps its space)
      .replace(/(^|[^√\d])(\d+) (?=[a-z](?![a-z])|[(√])/g, '$1$2')
      // a unary minus (at the start, after "(" or "/") touches its operand
      .replace(/(^|[(/·]) *− /g, '$1−')
      .replace(/ +\)/g, ')')
      .replace(/\( +/g, '(')
      .trim()
  );
}

/* ---------------------------------------------------------------- the integrands written out (sympy) */

/** one smooth piece of a scalar pair: f(r(t)), |r′(t)| and their product as tex, the product as a closed form */
export interface ScalarPairTex {
  readonly fr: string;
  readonly speed: string;
  readonly tex: string;
  readonly g: (t: number) => number;
}
/** one smooth piece of a work pair: P(r(t)), Q(r(t)), x′(t), y′(t) and P x′ + Q y′ as tex, the last as a closed form */
export interface WorkPairTex {
  readonly P: string;
  readonly Q: string;
  readonly dx: string;
  readonly dy: string;
  readonly tex: string;
  readonly g: (t: number) => number;
}

const c1 = () => 1;
const c0 = () => 0;
const cos = Math.cos;
const sin = Math.sin;
const sqrt = Math.sqrt;
const sq = (u: number) => u * u;
/** √(sin²t + 4cos²t) = √(3cos²t + 1): the speed of the quarter-ellipse */
const qe = (t: number) => sqrt(3 * sq(cos(t)) + 1);
const QE = '\\sqrt{3 \\cos^{2} t + 1}';
const PB = '\\sqrt{4 t^{2} + 1}';
const pb = (t: number) => sqrt(4 * t * t + 1);

/** generated with sympy by screens/tools/ch11_lineint_gen.py (2026-11-30); one entry per smooth piece */
export const SCALAR_PAIRS: Record<LsId, Record<LcId, readonly ScalarPairTex[]>> = {
  one: {
    segment: [{ fr: '1', speed: '\\sqrt{5}', tex: '\\sqrt{5}', g: () => SQ5 }],
    parab: [{ fr: '1', speed: PB, tex: PB, g: pb }],
    semicircle: [{ fr: '1', speed: '1', tex: '1', g: c1 }],
    circle: [{ fr: '1', speed: '1', tex: '1', g: c1 }],
    'quarter-ellipse': [{ fr: '1', speed: QE, tex: QE, g: qe }],
    diagonal: [{ fr: '1', speed: '\\sqrt{2}', tex: '\\sqrt{2}', g: () => Math.SQRT2 }],
    corner: [
      { fr: '1', speed: '1', tex: '1', g: c1 },
      { fr: '1', speed: '1', tex: '1', g: c1 },
    ],
  },
  xy: {
    segment: [{ fr: '2 t^{2}', speed: '\\sqrt{5}', tex: '2 \\sqrt{5} t^{2}', g: (t) => 2 * SQ5 * t * t }],
    parab: [{ fr: 't^{3}', speed: PB, tex: `t^{3} ${PB}`, g: (t) => t ** 3 * pb(t) }],
    semicircle: [{ fr: '\\sin t \\cos t', speed: '1', tex: '\\sin t \\cos t', g: (t) => sin(t) * cos(t) }],
    circle: [{ fr: '\\sin t \\cos t', speed: '1', tex: '\\sin t \\cos t', g: (t) => sin(t) * cos(t) }],
    'quarter-ellipse': [{ fr: '2 \\sin t \\cos t', speed: QE, tex: `2 ${QE} \\sin t \\cos t`, g: (t) => 2 * qe(t) * sin(t) * cos(t) }],
    diagonal: [{ fr: 't^{2}', speed: '\\sqrt{2}', tex: '\\sqrt{2} t^{2}', g: (t) => Math.SQRT2 * t * t }],
    corner: [
      { fr: '0', speed: '1', tex: '0', g: c0 },
      { fr: 't - 1', speed: '1', tex: 't - 1', g: (t) => t - 1 },
    ],
  },
  x: {
    segment: [{ fr: '2 t', speed: '\\sqrt{5}', tex: '2 \\sqrt{5} t', g: (t) => 2 * SQ5 * t }],
    parab: [{ fr: 't', speed: PB, tex: `t ${PB}`, g: (t) => t * pb(t) }],
    semicircle: [{ fr: '\\cos t', speed: '1', tex: '\\cos t', g: cos }],
    circle: [{ fr: '\\cos t', speed: '1', tex: '\\cos t', g: cos }],
    'quarter-ellipse': [{ fr: '\\cos t', speed: QE, tex: `${QE} \\cos t`, g: (t) => qe(t) * cos(t) }],
    diagonal: [{ fr: 't', speed: '\\sqrt{2}', tex: '\\sqrt{2} t', g: (t) => Math.SQRT2 * t }],
    corner: [
      { fr: 't', speed: '1', tex: 't', g: (t) => t },
      { fr: '1', speed: '1', tex: '1', g: c1 },
    ],
  },
  y: {
    segment: [{ fr: 't', speed: '\\sqrt{5}', tex: '\\sqrt{5} t', g: (t) => SQ5 * t }],
    parab: [{ fr: 't^{2}', speed: PB, tex: `t^{2} ${PB}`, g: (t) => t * t * pb(t) }],
    semicircle: [{ fr: '\\sin t', speed: '1', tex: '\\sin t', g: sin }],
    circle: [{ fr: '\\sin t', speed: '1', tex: '\\sin t', g: sin }],
    'quarter-ellipse': [{ fr: '2 \\sin t', speed: QE, tex: `2 ${QE} \\sin t`, g: (t) => 2 * qe(t) * sin(t) }],
    diagonal: [{ fr: 't', speed: '\\sqrt{2}', tex: '\\sqrt{2} t', g: (t) => Math.SQRT2 * t }],
    corner: [
      { fr: '0', speed: '1', tex: '0', g: c0 },
      { fr: 't - 1', speed: '1', tex: 't - 1', g: (t) => t - 1 },
    ],
  },
  x2: {
    segment: [{ fr: '4 t^{2}', speed: '\\sqrt{5}', tex: '4 \\sqrt{5} t^{2}', g: (t) => 4 * SQ5 * t * t }],
    parab: [{ fr: 't^{2}', speed: PB, tex: `t^{2} ${PB}`, g: (t) => t * t * pb(t) }],
    semicircle: [{ fr: '\\cos^{2} t', speed: '1', tex: '\\cos^{2} t', g: (t) => sq(cos(t)) }],
    circle: [{ fr: '\\cos^{2} t', speed: '1', tex: '\\cos^{2} t', g: (t) => sq(cos(t)) }],
    'quarter-ellipse': [{ fr: '\\cos^{2} t', speed: QE, tex: `${QE} \\cos^{2} t`, g: (t) => qe(t) * sq(cos(t)) }],
    diagonal: [{ fr: 't^{2}', speed: '\\sqrt{2}', tex: '\\sqrt{2} t^{2}', g: (t) => Math.SQRT2 * t * t }],
    corner: [
      { fr: 't^{2}', speed: '1', tex: 't^{2}', g: (t) => t * t },
      { fr: '1', speed: '1', tex: '1', g: c1 },
    ],
  },
};

const CIRC_DR = { dx: '- \\sin t', dy: '\\cos t' };
const QE_DR = { dx: '- \\sin t', dy: '2 \\cos t' };

/** generated with sympy by screens/tools/ch11_lineint_gen.py (2026-11-30); one entry per smooth piece */
export const WORK_PAIRS: Record<LfId, Record<LcId, readonly WorkPairTex[]>> = {
  rotation: {
    segment: [{ P: '- t', Q: '2 t', dx: '2', dy: '1', tex: '0', g: c0 }],
    parab: [{ P: '- t^{2}', Q: 't', dx: '1', dy: '2 t', tex: 't^{2}', g: (t) => t * t }],
    semicircle: [{ P: '- \\sin t', Q: '\\cos t', ...CIRC_DR, tex: '1', g: c1 }],
    circle: [{ P: '- \\sin t', Q: '\\cos t', ...CIRC_DR, tex: '1', g: c1 }],
    'quarter-ellipse': [{ P: '- 2 \\sin t', Q: '\\cos t', ...QE_DR, tex: '2', g: () => 2 }],
    diagonal: [{ P: '- t', Q: 't', dx: '1', dy: '1', tex: '0', g: c0 }],
    corner: [
      { P: '0', Q: 't', dx: '1', dy: '0', tex: '0', g: c0 },
      { P: '1 - t', Q: '1', dx: '0', dy: '1', tex: '1', g: c1 },
    ],
  },
  shear: {
    segment: [{ P: 't', Q: '0', dx: '2', dy: '1', tex: '2 t', g: (t) => 2 * t }],
    parab: [{ P: 't^{2}', Q: '0', dx: '1', dy: '2 t', tex: 't^{2}', g: (t) => t * t }],
    semicircle: [{ P: '\\sin t', Q: '0', ...CIRC_DR, tex: '- \\sin^{2} t', g: (t) => -sq(sin(t)) }],
    circle: [{ P: '\\sin t', Q: '0', ...CIRC_DR, tex: '- \\sin^{2} t', g: (t) => -sq(sin(t)) }],
    'quarter-ellipse': [{ P: '2 \\sin t', Q: '0', ...QE_DR, tex: '- 2 \\sin^{2} t', g: (t) => -2 * sq(sin(t)) }],
    diagonal: [{ P: 't', Q: '0', dx: '1', dy: '1', tex: 't', g: (t) => t }],
    corner: [
      { P: '0', Q: '0', dx: '1', dy: '0', tex: '0', g: c0 },
      { P: 't - 1', Q: '0', dx: '0', dy: '1', tex: '0', g: c0 },
    ],
  },
  vortex: {
    segment: [{ P: '- \\frac{1}{5 t}', Q: '\\frac{2}{5 t}', dx: '2', dy: '1', tex: '0', g: c0 }],
    parab: [{ P: '- \\frac{1}{t^{2} + 1}', Q: '\\frac{1}{t \\left(t^{2} + 1\\right)}', dx: '1', dy: '2 t', tex: '\\frac{1}{t^{2} + 1}', g: (t) => 1 / (t * t + 1) }],
    semicircle: [{ P: '- \\sin t', Q: '\\cos t', ...CIRC_DR, tex: '1', g: c1 }],
    circle: [{ P: '- \\sin t', Q: '\\cos t', ...CIRC_DR, tex: '1', g: c1 }],
    'quarter-ellipse': [
      { P: '- \\frac{2 \\sin t}{3 \\sin^{2} t + 1}', Q: '\\frac{\\cos t}{3 \\sin^{2} t + 1}', ...QE_DR, tex: '\\frac{2}{3 \\sin^{2} t + 1}', g: (t) => 2 / (3 * sq(sin(t)) + 1) },
    ],
    diagonal: [{ P: '- \\frac{1}{2 t}', Q: '\\frac{1}{2 t}', dx: '1', dy: '1', tex: '0', g: c0 }],
    corner: [
      { P: '0', Q: '\\frac{1}{t}', dx: '1', dy: '0', tex: '0', g: c0 },
      { P: '- \\frac{t - 1}{t^{2} - 2 t + 2}', Q: '\\frac{1}{t^{2} - 2 t + 2}', dx: '0', dy: '1', tex: '\\frac{1}{t^{2} - 2 t + 2}', g: (t) => 1 / (t * t - 2 * t + 2) },
    ],
  },
  source: {
    segment: [{ P: '\\frac{2}{5 t}', Q: '\\frac{1}{5 t}', dx: '2', dy: '1', tex: '\\frac{1}{t}', g: (t) => 1 / t }],
    parab: [
      {
        P: '\\frac{1}{t \\left(t^{2} + 1\\right)}',
        Q: '\\frac{1}{t^{2} + 1}',
        dx: '1',
        dy: '2 t',
        tex: '\\frac{2 t^{2} + 1}{t \\left(t^{2} + 1\\right)}',
        g: (t) => (2 * t * t + 1) / (t * (t * t + 1)),
      },
    ],
    semicircle: [{ P: '\\cos t', Q: '\\sin t', ...CIRC_DR, tex: '0', g: c0 }],
    circle: [{ P: '\\cos t', Q: '\\sin t', ...CIRC_DR, tex: '0', g: c0 }],
    'quarter-ellipse': [
      {
        P: '\\frac{\\cos t}{3 \\sin^{2} t + 1}',
        Q: '\\frac{2 \\sin t}{3 \\sin^{2} t + 1}',
        ...QE_DR,
        tex: '\\frac{3 \\sin t \\cos t}{3 \\sin^{2} t + 1}',
        g: (t) => (3 * sin(t) * cos(t)) / (3 * sq(sin(t)) + 1),
      },
    ],
    diagonal: [{ P: '\\frac{1}{2 t}', Q: '\\frac{1}{2 t}', dx: '1', dy: '1', tex: '\\frac{1}{t}', g: (t) => 1 / t }],
    corner: [
      { P: '\\frac{1}{t}', Q: '0', dx: '1', dy: '0', tex: '\\frac{1}{t}', g: (t) => 1 / t },
      { P: '\\frac{1}{t^{2} - 2 t + 2}', Q: '\\frac{t - 1}{t^{2} - 2 t + 2}', dx: '0', dy: '1', tex: '\\frac{t - 1}{t^{2} - 2 t + 2}', g: (t) => (t - 1) / (t * t - 2 * t + 2) },
    ],
  },
  saddle: {
    segment: [{ P: '2 t', Q: '- t', dx: '2', dy: '1', tex: '3 t', g: (t) => 3 * t }],
    parab: [{ P: 't', Q: '- t^{2}', dx: '1', dy: '2 t', tex: '- 2 t^{3} + t', g: (t) => -2 * t ** 3 + t }],
    semicircle: [{ P: '\\cos t', Q: '- \\sin t', ...CIRC_DR, tex: '- 2 \\sin t \\cos t', g: (t) => -2 * sin(t) * cos(t) }],
    circle: [{ P: '\\cos t', Q: '- \\sin t', ...CIRC_DR, tex: '- 2 \\sin t \\cos t', g: (t) => -2 * sin(t) * cos(t) }],
    'quarter-ellipse': [{ P: '\\cos t', Q: '- 2 \\sin t', ...QE_DR, tex: '- 5 \\sin t \\cos t', g: (t) => -5 * sin(t) * cos(t) }],
    diagonal: [{ P: 't', Q: '- t', dx: '1', dy: '1', tex: '0', g: c0 }],
    corner: [
      { P: 't', Q: '0', dx: '1', dy: '0', tex: 't', g: (t) => t },
      { P: '1', Q: '1 - t', dx: '0', dy: '1', tex: '1 - t', g: (t) => 1 - t },
    ],
  },
  notes: {
    segment: [{ P: '4 t^{2}', Q: '2 t^{2}', dx: '2', dy: '1', tex: '10 t^{2}', g: (t) => 10 * t * t }],
    parab: [{ P: 't^{2}', Q: 't^{3}', dx: '1', dy: '2 t', tex: '2 t^{4} + t^{2}', g: (t) => 2 * t ** 4 + t * t }],
    semicircle: [{ P: '\\cos^{2} t', Q: '\\sin t \\cos t', ...CIRC_DR, tex: '0', g: c0 }],
    circle: [{ P: '\\cos^{2} t', Q: '\\sin t \\cos t', ...CIRC_DR, tex: '0', g: c0 }],
    'quarter-ellipse': [{ P: '\\cos^{2} t', Q: '2 \\sin t \\cos t', ...QE_DR, tex: '3 \\sin t \\cos^{2} t', g: (t) => 3 * sin(t) * sq(cos(t)) }],
    diagonal: [{ P: 't^{2}', Q: 't^{2}', dx: '1', dy: '1', tex: '2 t^{2}', g: (t) => 2 * t * t }],
    corner: [
      { P: 't^{2}', Q: '0', dx: '1', dy: '0', tex: 't^{2}', g: (t) => t * t },
      { P: '1', Q: 't - 1', dx: '0', dy: '1', tex: 't - 1', g: (t) => t - 1 },
    ],
  },
  cons: {
    segment: [{ P: '4 t^{2}', Q: '4 t^{2} + 1', dx: '2', dy: '1', tex: '12 t^{2} + 1', g: (t) => 12 * t * t + 1 }],
    parab: [{ P: '2 t^{3}', Q: 't^{2} + 1', dx: '1', dy: '2 t', tex: '4 t^{3} + 2 t', g: (t) => 4 * t ** 3 + 2 * t }],
    semicircle: [{ P: '2 \\sin t \\cos t', Q: '\\cos^{2} t + 1', ...CIRC_DR, tex: '\\left(3 \\cos^{2} t - 1\\right) \\cos t', g: (t) => (3 * sq(cos(t)) - 1) * cos(t) }],
    circle: [{ P: '2 \\sin t \\cos t', Q: '\\cos^{2} t + 1', ...CIRC_DR, tex: '\\left(3 \\cos^{2} t - 1\\right) \\cos t', g: (t) => (3 * sq(cos(t)) - 1) * cos(t) }],
    'quarter-ellipse': [
      { P: '4 \\sin t \\cos t', Q: '\\cos^{2} t + 1', ...QE_DR, tex: '2 \\left(3 \\cos^{2} t - 1\\right) \\cos t', g: (t) => 2 * (3 * sq(cos(t)) - 1) * cos(t) },
    ],
    diagonal: [{ P: '2 t^{2}', Q: 't^{2} + 1', dx: '1', dy: '1', tex: '3 t^{2} + 1', g: (t) => 3 * t * t + 1 }],
    corner: [
      { P: '0', Q: 't^{2} + 1', dx: '1', dy: '0', tex: '0', g: c0 },
      { P: '2 t - 2', Q: '2', dx: '0', dy: '1', tex: '2', g: () => 2 },
    ],
  },
};
