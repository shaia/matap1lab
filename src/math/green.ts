/**
 * MODEL SPECIFICATION: Green's theorem in the plane, ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA, made visible by cutting D
 * into small cells whose circulations add up to the boundary's (the interior edges cancel), and the area formulas
 * A = ∮_C x dy = −∮_C y dx = ½∮_C (x dy − y dx) (lesson 12.8, enrichment).
 *
 * Models:        GR, four regions D with their boundary C positively oriented (counter-clockwise: D on the left), stored as
 *                piecewise smooth curves with EXACT closed forms of r(t) and r′(t) on consecutive parameter ranges (disk
 *                and ellipse one piece on [0, 2π]; the square four sides on [0, 1], [1, 2], [2, 3], [3, 4] from (0, 0); the
 *                triangle three sides on [0, 1], [1, 2], [2, 3] from (0, 0)); a cell map m(s, t) from [0, 1]² onto D whose
 *                n × n grid cells tile D (square: the identity; disk: (s cos 2πt, s sin 2πt); ellipse: (2s cos 2πt,
 *                s sin 2πt); triangle: (2s(1 − t), 2st)), with its exact partials m_s, m_t and its Jacobian
 *                J(s) = ∂(x, y)/∂(s, t) > 0 (disk 2πs, ellipse 4πs, square 1, triangle 4s: orientation preserving, so
 *                the image of a counter-clockwise cell edge loop is counter-clockwise), the exact area of the image of a
 *                cell [s₀, s₁] × [t₀, t₁] (∫∫ J ds dt), and the exact area of D (tex + number). GF, four fields
 *                F = (P, Q) with exact P, Q, P_y, Q_x and curl = Q_x − P_y (closed form + tex; rotation and shear are the
 *                closed forms of src/math/vfields.ts). GX, the exact table of ∮_C P dx + Q dy = ∬_D curl dA for every
 *                field and region (tex + number). ELLIPSE_RUNNING, the exact running area integrals on the ellipse
 *                (a cos τ, b sin τ), 0 ≤ τ ≤ t. Every closed form and every exact value was computed with sympy
 *                (screens/tools/green_check.py, 2026-12-01; the table also by screens/tools/ch12_presets.py).
 * Equations:     ∮_C P dx + Q dy = Σ over the pieces of ∫ (P(r(t)) x′(t) + Q(r(t)) y′(t)) dt. A cell's circulation is
 *                the same integral along the image of its four edges (s₀→s₁ at t₀, t₀→t₁ at s₁, s₁→s₀ at t₁, t₁→t₀ at s₀),
 *                with d/dτ m(σ(τ)) = m_s σ_s′ + m_t σ_t′. An edge shared by two cells is run once in each direction, so
 *                the sum of all the cells' circulations is the integral along the image of ∂[0, 1]², which is C: on the
 *                disk and ellipse the edges t = 0 and t = 1 are the same ray run both ways and s = 0 is the centre (no
 *                length); on the triangle s = 0 is the origin; on the square all four sides are C. A small cell's
 *                circulation ≈ curl × its area (11.6), so the sum is also ≈ Σ curl(cell centre) × cell area, a Riemann
 *                sum of ∬_D curl dA. Area: with F = (0, x), (−y, 0) or ½(−y, x) the curl is 1, so the line integral is
 *                the area.
 * Probes:        boundaryIntegral (composite Simpson on the pieces, lineint's `work`), cellCirculations (Simpson on each
 *                image edge), curlSum (Σ curl(m(cell centre)) × cell area: error O(1/n²)), curlDouble (a 2D Simpson of
 *                curl(m(s, t)) J(s) on [0, 1]²), areaRunning (Simpson of the area form along C up to t). All numerical
 *                probes, never proofs: the figure labels them "חישוב נומרי" and prints GX and the areas as the exact
 *                values. A probe that agrees with GX is evidence, the sympy computation is the check.
 * Ignored:       fields with singular points (the vortex of 11.5 is the lesson's counterexample, not a preset here).
 * Valid when:    P, Q have continuous partials on D and C (all four fields are polynomials); a, b > 0 for the ellipse of the
 *                area mode.
 *
 * Drives the figure GreenLab (src/sims/GreenLab.tsx).
 */

import { simpson } from './multivar';
import { niceFloor, work, type Curve, type CurvePiece, type Pt, type Window } from './lineint';
import { VF, type Closed2 } from './vfields';

export type { Pt, Window, Curve };

const PI = Math.PI;
const TAU = 2 * PI;

/* ---------------------------------------------------------------- regions */

export type GrId = 'disk' | 'ellipse' | 'square' | 'triangle';
export const GR_IDS: readonly GrId[] = ['disk', 'ellipse', 'square', 'triangle'];
export const isGrId = (x: unknown): x is GrId => typeof x === 'string' && (GR_IDS as readonly string[]).includes(x);

/** an exact value: tex, a plain-text spelling for readouts (U+2212 for minus), its number */
export interface Exact {
  readonly tex: string;
  readonly text: string;
  readonly value: number;
}

/** what the image of an edge of ∂[0, 1]² is: part of C, a single point, or a seam run twice in opposite directions */
export type EdgeKind = 'boundary' | 'point' | 'seam';

export interface GrPreset {
  readonly id: GrId;
  /** a Hebrew name ("עיגול היחידה") */
  readonly text: string;
  /** the region as plain text for selects and readouts */
  readonly formula: string;
  /** the region as tex */
  readonly tex: string;
  /** C as plain text (a sentence fragment in Hebrew with LTR formulas is the figure's business) */
  readonly boundaryText: string;
  /** C, positively oriented, as consecutive smooth pieces */
  readonly curve: Curve;
  /** the cell map [0, 1]² → D, its partials and its Jacobian J(s) = ∂(x, y)/∂(s, t) */
  readonly cellMap: (s: number, t: number) => Pt;
  readonly cellDs: (s: number, t: number) => Pt;
  readonly cellDt: (s: number, t: number) => Pt;
  readonly jac: (s: number) => number;
  readonly cellMapTex: string;
  readonly jacTex: string;
  /** the exact area of the image of [s0, s1] × [t0, t1] */
  readonly cellArea: (s0: number, s1: number, t0: number, t1: number) => number;
  /** the images of the edges s = 0, t = 0, t = 1 of [0, 1]² (s = 1 is always part of C) */
  readonly edges: { readonly s0: EdgeKind; readonly t0: EdgeKind; readonly t1: EdgeKind };
  readonly area: Exact;
  /** the plot window (equal scales are applied by the figure) */
  readonly window: Window;
  /** the bounding box of D (the field's arrows are drawn and scaled near it) */
  readonly box: Window;
}

const piece = (r: (t: number) => Pt, dr: (t: number) => Pt, range: readonly [number, number], tex: string, drTex: string): CurvePiece => ({ r, dr, range, tex, drTex });

function curveOf(pieces: readonly CurvePiece[]): Curve {
  const find = (t: number) => pieces.find((p) => t <= p.range[1]) ?? pieces[pieces.length - 1];
  return {
    r: (t) => find(t).r(t),
    dr: (t) => find(t).dr(t),
    range: [pieces[0].range[0], pieces[pieces.length - 1].range[1]],
    closed: true,
    pieces,
  };
}

/** the ellipse x²/a² + y²/b² ≤ 1's boundary (a cos t, b sin t), 0 ≤ t ≤ 2π, counter-clockwise */
export function ellipseCurve(a: number, b: number): Curve {
  return curveOf([
    piece(
      (t) => [a * Math.cos(t), b * Math.sin(t)],
      (t) => [-a * Math.sin(t), b * Math.cos(t)],
      [0, TAU],
      `\\vec r(t)=(${a}\\cos t,\\,${b}\\sin t)`,
      `\\vec r\\,'(t)=(-${a}\\sin t,\\,${b}\\cos t)`,
    ),
  ]);
}

export const GR: Record<GrId, GrPreset> = {
  disk: {
    id: 'disk',
    text: 'עיגול היחידה',
    formula: 'x² + y² ≤ 1',
    tex: 'x^2+y^2\\le 1',
    boundaryText: '(cos t, sin t), 0 ≤ t ≤ 2π',
    curve: curveOf([piece((t) => [Math.cos(t), Math.sin(t)], (t) => [-Math.sin(t), Math.cos(t)], [0, TAU], '\\vec r(t)=(\\cos t,\\,\\sin t)', "\\vec r\\,'(t)=(-\\sin t,\\,\\cos t)")]),
    cellMap: (s, t) => [s * Math.cos(TAU * t), s * Math.sin(TAU * t)],
    cellDs: (_s, t) => [Math.cos(TAU * t), Math.sin(TAU * t)],
    cellDt: (s, t) => [-TAU * s * Math.sin(TAU * t), TAU * s * Math.cos(TAU * t)],
    jac: (s) => TAU * s,
    cellMapTex: '(s\\cos 2\\pi t,\\,s\\sin 2\\pi t)',
    jacTex: '2\\pi s',
    cellArea: (s0, s1, t0, t1) => PI * (s1 * s1 - s0 * s0) * (t1 - t0),
    edges: { s0: 'point', t0: 'seam', t1: 'seam' },
    area: { tex: '\\pi', text: 'π', value: PI },
    window: { x: [-1.35, 1.35], y: [-1.35, 1.35] },
    box: { x: [-1, 1], y: [-1, 1] },
  },
  ellipse: {
    id: 'ellipse',
    text: 'האליפסה',
    formula: 'x²/4 + y² ≤ 1',
    tex: '\\tfrac{x^2}{4}+y^2\\le 1',
    boundaryText: '(2cos t, sin t), 0 ≤ t ≤ 2π',
    curve: ellipseCurve(2, 1),
    cellMap: (s, t) => [2 * s * Math.cos(TAU * t), s * Math.sin(TAU * t)],
    cellDs: (_s, t) => [2 * Math.cos(TAU * t), Math.sin(TAU * t)],
    cellDt: (s, t) => [-2 * TAU * s * Math.sin(TAU * t), TAU * s * Math.cos(TAU * t)],
    jac: (s) => 2 * TAU * s,
    cellMapTex: '(2s\\cos 2\\pi t,\\,s\\sin 2\\pi t)',
    jacTex: '4\\pi s',
    cellArea: (s0, s1, t0, t1) => 2 * PI * (s1 * s1 - s0 * s0) * (t1 - t0),
    edges: { s0: 'point', t0: 'seam', t1: 'seam' },
    area: { tex: '2\\pi', text: '2π', value: TAU },
    window: { x: [-2.4, 2.4], y: [-1.4, 1.4] },
    box: { x: [-2, 2], y: [-1, 1] },
  },
  square: {
    id: 'square',
    text: 'הריבוע',
    formula: '0 ≤ x ≤ 1, 0 ≤ y ≤ 1',
    tex: '0\\le x\\le 1,\\ 0\\le y\\le 1',
    boundaryText: '(0, 0) → (1, 0) → (1, 1) → (0, 1) → (0, 0)',
    curve: curveOf([
      piece((t) => [t, 0], () => [1, 0], [0, 1], '\\vec r(t)=(t,\\,0)', "\\vec r\\,'(t)=(1,\\,0)"),
      piece((t) => [1, t - 1], () => [0, 1], [1, 2], '\\vec r(t)=(1,\\,t-1)', "\\vec r\\,'(t)=(0,\\,1)"),
      piece((t) => [3 - t, 1], () => [-1, 0], [2, 3], '\\vec r(t)=(3-t,\\,1)', "\\vec r\\,'(t)=(-1,\\,0)"),
      piece((t) => [0, 4 - t], () => [0, -1], [3, 4], '\\vec r(t)=(0,\\,4-t)', "\\vec r\\,'(t)=(0,\\,-1)"),
    ]),
    cellMap: (s, t) => [s, t],
    cellDs: () => [1, 0],
    cellDt: () => [0, 1],
    jac: () => 1,
    cellMapTex: '(s,\\,t)',
    jacTex: '1',
    cellArea: (s0, s1, t0, t1) => (s1 - s0) * (t1 - t0),
    edges: { s0: 'boundary', t0: 'boundary', t1: 'boundary' },
    area: { tex: '1', text: '1', value: 1 },
    window: { x: [-0.3, 1.3], y: [-0.3, 1.3] },
    box: { x: [0, 1], y: [0, 1] },
  },
  triangle: {
    id: 'triangle',
    text: 'המשולש',
    formula: '(0, 0), (2, 0), (0, 2)',
    tex: '(0,0),\\,(2,0),\\,(0,2)',
    boundaryText: '(0, 0) → (2, 0) → (0, 2) → (0, 0)',
    curve: curveOf([
      piece((t) => [2 * t, 0], () => [2, 0], [0, 1], '\\vec r(t)=(2t,\\,0)', "\\vec r\\,'(t)=(2,\\,0)"),
      piece((t) => [4 - 2 * t, 2 * t - 2], () => [-2, 2], [1, 2], '\\vec r(t)=(4-2t,\\,2t-2)', "\\vec r\\,'(t)=(-2,\\,2)"),
      piece((t) => [0, 6 - 2 * t], () => [0, -2], [2, 3], '\\vec r(t)=(0,\\,6-2t)', "\\vec r\\,'(t)=(0,\\,-2)"),
    ]),
    cellMap: (s, t) => [2 * s * (1 - t), 2 * s * t],
    cellDs: (_s, t) => [2 * (1 - t), 2 * t],
    cellDt: (s) => [-2 * s, 2 * s],
    jac: (s) => 4 * s,
    cellMapTex: '(2s(1-t),\\,2st)',
    jacTex: '4s',
    cellArea: (s0, s1, t0, t1) => 2 * (s1 * s1 - s0 * s0) * (t1 - t0),
    edges: { s0: 'point', t0: 'boundary', t1: 'boundary' },
    area: { tex: '2', text: '2', value: 2 },
    window: { x: [-0.4, 2.4], y: [-0.4, 2.4] },
    box: { x: [0, 2], y: [0, 2] },
  },
};

/** the window of the area mode for the ellipse with a, b up to 3 */
export const AREA_ELLIPSE_WINDOW: Window = { x: [-3.3, 3.3], y: [-3.3, 3.3] };
export const AB_MIN = 0.5;
export const AB_MAX = 3;

/** C of the region; the ellipse of the area mode takes its own a, b */
export const regionCurve = (r: GrId, ab?: readonly [number, number]): Curve => (r === 'ellipse' && ab ? ellipseCurve(ab[0], ab[1]) : GR[r].curve);

/* ---------------------------------------------------------------- fields */

export type GfId = 'rotation' | 'notes' | 'shear' | 'cubic';
export const GF_IDS: readonly GfId[] = ['rotation', 'notes', 'shear', 'cubic'];
export const isGfId = (x: unknown): x is GfId => typeof x === 'string' && (GF_IDS as readonly string[]).includes(x);

export interface GfPreset {
  readonly id: GfId;
  /** \vec F(x,y)=(P,Q) as tex */
  readonly tex: string;
  /** the field as plain text, "(−y, x)" */
  readonly formula: string;
  /** a Hebrew name */
  readonly text: string;
  readonly P: Closed2;
  readonly Q: Closed2;
  readonly Py: Closed2;
  readonly Qx: Closed2;
  /** ∂Q/∂x − ∂P/∂y */
  readonly curl: Closed2;
}

const cf = (f: (x: number, y: number) => number, tex: string, text: string): Closed2 => ({ f, tex, text });

export const GF: Record<GfId, GfPreset> = {
  rotation: { id: 'rotation', tex: VF.rotation.tex, formula: VF.rotation.formula, text: VF.rotation.text, P: VF.rotation.P, Q: VF.rotation.Q, Py: VF.rotation.Py, Qx: VF.rotation.Qx, curl: VF.rotation.curl },
  notes: {
    id: 'notes',
    tex: '\\vec F(x,y)=(xy,\\,y^2)',
    formula: '(xy, y²)',
    text: 'השדה מהסיכומים',
    P: cf((x, y) => x * y, 'xy', 'xy'),
    Q: cf((_x, y) => y * y, 'y^2', 'y²'),
    Py: cf((x) => x, 'x', 'x'),
    Qx: cf(() => 0, '0', '0'),
    curl: cf((x) => -x, '-x', '−x'),
  },
  shear: { id: 'shear', tex: VF.shear.tex, formula: VF.shear.formula, text: VF.shear.text, P: VF.shear.P, Q: VF.shear.Q, Py: VF.shear.Py, Qx: VF.shear.Qx, curl: VF.shear.curl },
  cubic: {
    id: 'cubic',
    tex: '\\vec F(x,y)=(-y^3,\\,x^3)',
    formula: '(−y³, x³)',
    text: 'שדה סיבובי מעוקב',
    P: cf((_x, y) => -(y ** 3), '-y^3', '−y³'),
    Q: cf((x) => x ** 3, 'x^3', 'x³'),
    Py: cf((_x, y) => -3 * y * y, '-3y^2', '−3y²'),
    Qx: cf((x) => 3 * x * x, '3x^2', '3x²'),
    curl: cf((x, y) => 3 * (x * x + y * y), '3(x^2+y^2)', '3(x² + y²)'),
  },
};

export const fieldAt = (f: GfId, x: number, y: number): Pt => [GF[f].P.f(x, y), GF[f].Q.f(x, y)];

/* ---------------------------------------------------------------- the exact table (sympy, both sides) */

const ex = (tex: string, text: string, value: number): Exact => ({ tex, text, value });

/** ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA, exact */
export const GX: Record<GfId, Record<GrId, Exact>> = {
  rotation: { disk: ex('2\\pi', '2π', TAU), ellipse: ex('4\\pi', '4π', 2 * TAU), square: ex('2', '2', 2), triangle: ex('4', '4', 4) },
  notes: { disk: ex('0', '0', 0), ellipse: ex('0', '0', 0), square: ex('-\\tfrac12', '−½', -0.5), triangle: ex('-\\tfrac43', '−4/3', -4 / 3) },
  shear: { disk: ex('-\\pi', '−π', -PI), ellipse: ex('-2\\pi', '−2π', -TAU), square: ex('-1', '−1', -1), triangle: ex('-2', '−2', -2) },
  cubic: { disk: ex('\\tfrac{3\\pi}{2}', '3π/2', (3 * PI) / 2), ellipse: ex('\\tfrac{15\\pi}{2}', '15π/2', (15 * PI) / 2), square: ex('2', '2', 2), triangle: ex('8', '8', 8) },
};

/* ---------------------------------------------------------------- probes */

const fieldFn = (f: GfId) => (x: number, y: number): Pt => fieldAt(f, x, y);

/** ∮_C P dx + Q dy by composite Simpson on the pieces of C (a probe) */
export const boundaryIntegral = (f: GfId, r: GrId, n = 2000): number => work(fieldFn(f), GR[r].curve, false, n);

/** the four edges of the cell [s0, s1] × [t0, t1], counter-clockwise in the (s, t) square */
export function cellEdges(s0: number, s1: number, t0: number, t1: number): [readonly [number, number], readonly [number, number]][] {
  return [
    [[s0, t0], [s1, t0]],
    [[s1, t0], [s1, t1]],
    [[s1, t1], [s0, t1]],
    [[s0, t1], [s0, t0]],
  ];
}

/** ∫ P dx + Q dy along the image under m of the segment from A to B in the (s, t) square (Simpson, m panels) */
export function edgeIntegral(f: GfId, r: GrId, A: readonly [number, number], B: readonly [number, number], panels = 16): number {
  const g = GR[r];
  const ds = B[0] - A[0];
  const dt = B[1] - A[1];
  return simpson(
    (u) => {
      const s = A[0] + u * ds;
      const t = A[1] + u * dt;
      const [x, y] = g.cellMap(s, t);
      const ms = g.cellDs(s, t);
      const mt = g.cellDt(s, t);
      const [P, Q] = fieldAt(f, x, y);
      return P * (ms[0] * ds + mt[0] * dt) + Q * (ms[1] * ds + mt[1] * dt);
    },
    0,
    1,
    panels,
  );
}

export interface Cell {
  readonly i: number;
  readonly j: number;
  /** [s0, s1] × [t0, t1] */
  readonly s: readonly [number, number];
  readonly t: readonly [number, number];
  /** the image of the cell's (s, t) midpoint */
  readonly centre: Pt;
  /** the exact area of the cell's image */
  readonly area: number;
  /** ∮ P dx + Q dy around the image of the cell, counter-clockwise (Simpson on each edge) */
  readonly circulation: number;
}

/** the n × n cells of the cell map with their circulations (cell (i, j) is [i/n, (i+1)/n] × [j/n, (j+1)/n]) */
export function cellCirculations(f: GfId, r: GrId, n: number, panels = 16): Cell[] {
  const g = GR[r];
  const out: Cell[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const s0 = i / n;
      const s1 = (i + 1) / n;
      const t0 = j / n;
      const t1 = (j + 1) / n;
      let c = 0;
      for (const [A, B] of cellEdges(s0, s1, t0, t1)) c += edgeIntegral(f, r, A, B, panels);
      out.push({ i, j, s: [s0, s1], t: [t0, t1], centre: g.cellMap((s0 + s1) / 2, (t0 + t1) / 2), area: g.cellArea(s0, s1, t0, t1), circulation: c });
    }
  }
  return out;
}

/** Σ over the cells of the circulation: equal to the boundary integral (the interior edges cancel) */
export const cellSum = (cells: readonly Cell[]): number => cells.reduce((a, c) => a + c.circulation, 0);

/** Σ curl(m(cell centre)) × cell area: a Riemann sum of ∬_D curl dA (a probe, error O(1/n²)) */
export function curlSum(f: GfId, r: GrId, n: number): number {
  const g = GR[r];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const [x, y] = g.cellMap((i + 0.5) / n, (j + 0.5) / n);
      sum += GF[f].curl.f(x, y) * g.cellArea(i / n, (i + 1) / n, j / n, (j + 1) / n);
    }
  }
  return sum;
}

/** ∬_D curl dA = ∫₀¹∫₀¹ curl(m(s, t)) J(s) ds dt by a 2D composite Simpson with `panels` panels each way (a probe) */
export function curlDouble(f: GfId, r: GrId, panels = 64): number {
  const g = GR[r];
  return simpson(
    (t) =>
      simpson(
        (s) => {
          const [x, y] = g.cellMap(s, t);
          return GF[f].curl.f(x, y) * g.jac(s);
        },
        0,
        1,
        panels,
      ),
    0,
    1,
    panels,
  );
}

/* ---------------------------------------------------------------- area */

export type AreaForm = 'xdy' | 'ydx' | 'half';
export const AREA_FORMS: readonly AreaForm[] = ['xdy', 'ydx', 'half'];
export const isAreaForm = (x: unknown): x is AreaForm => typeof x === 'string' && (AREA_FORMS as readonly string[]).includes(x);

export interface AreaFormInfo {
  readonly id: AreaForm;
  /** A = ∮ … as tex */
  readonly tex: string;
  /** the same as plain text */
  readonly text: string;
  /** the integrand form as plain text ("x dy") */
  readonly integrand: string;
}

export const AREA_FORM: Record<AreaForm, AreaFormInfo> = {
  xdy: { id: 'xdy', tex: 'A=\\oint_C x\\,dy', text: 'A = ∮ x dy', integrand: 'x dy' },
  ydx: { id: 'ydx', tex: 'A=-\\oint_C y\\,dx', text: 'A = −∮ y dx', integrand: '−y dx' },
  half: { id: 'half', tex: 'A=\\tfrac12\\oint_C (x\\,dy-y\\,dx)', text: 'A = ½∮ (x dy − y dx)', integrand: '½(x dy − y dx)' },
};

/** the area form's integrand along a piece: x y′, −y x′ or ½(x y′ − y x′) */
const formIntegrand = (form: AreaForm, p: CurvePiece) => (t: number): number => {
  const [x, y] = p.r(t);
  const [dx, dy] = p.dr(t);
  return form === 'xdy' ? x * dy : form === 'ydx' ? -y * dx : 0.5 * (x * dy - y * dx);
};

/** the contribution of the step from point A to point B of C to the form (exact on a straight step) */
export function stepContribution(form: AreaForm, A: Pt, B: Pt): number {
  if (form === 'xdy') return 0.5 * (A[0] + B[0]) * (B[1] - A[1]);
  if (form === 'ydx') return -0.5 * (A[1] + B[1]) * (B[0] - A[0]);
  return 0.5 * (A[0] * B[1] - B[0] * A[1]);
}

/**
 * The running integral of the form along C from its start up to the parameter t (∫ x dy, −∫ y dx or ½∫(x dy − y dx)), by
 * composite Simpson split at the pieces (n panels for the whole range); `ab` is the ellipse's a, b (a probe). At the end
 * of C it is the area.
 */
export function areaRunning(r: GrId, form: AreaForm, t: number, ab?: readonly [number, number], n = 2000): number {
  const C = regionCurve(r, ab);
  const [a, b] = C.range;
  const t1 = Math.min(Math.max(t, a), b);
  let s = 0;
  for (const p of C.pieces) {
    const lo = p.range[0];
    const hi = Math.min(p.range[1], t1);
    if (hi <= lo) continue;
    const m = Math.max(2, 2 * Math.ceil((n * (hi - lo)) / (b - a) / 2));
    s += simpson(formIntegrand(form, p), lo, hi, m);
  }
  return s;
}

/** the exact running integrals on the ellipse (a cos τ, b sin τ), 0 ≤ τ ≤ t (sympy) */
export const ELLIPSE_RUNNING: Record<AreaForm, { readonly tex: string; readonly f: (a: number, b: number, t: number) => number }> = {
  xdy: { tex: '\\tfrac{ab}{2}\\left(t+\\tfrac12\\sin 2t\\right)', f: (a, b, t) => ((a * b) / 2) * (t + Math.sin(2 * t) / 2) },
  ydx: { tex: '\\tfrac{ab}{2}\\left(t-\\tfrac12\\sin 2t\\right)', f: (a, b, t) => ((a * b) / 2) * (t - Math.sin(2 * t) / 2) },
  half: { tex: '\\tfrac{ab}{2}\\,t', f: (a, b, t) => ((a * b) / 2) * t },
};

/** the exact area enclosed by C: πab for the ellipse with the given a, b, the stored area otherwise */
export function exactArea(r: GrId, ab?: readonly [number, number]): Exact {
  if (r !== 'ellipse' || !ab) return GR[r].area;
  const [a, b] = ab;
  const k = Number((a * b).toPrecision(10));
  const ks = String(k);
  const text = k === 1 ? 'π' : `${ks}π`;
  const tex = k === 1 ? '\\pi' : `${ks}\\pi`;
  return { tex, text, value: PI * a * b };
}

/* ---------------------------------------------------------------- drawing scale */

/**
 * The arrow factor of the faint field arrows (plane units of arrow per unit of |F|): a round number at most 0.9 × the grid
 * cell over the largest |F| at the drawn grid points (those of a cells × cells grid of the window within half a cell of the
 * box). Fixed by the field, the window and the box, printed by the figure; never changed by the learner.
 */
export function arrowFactor(f: GfId, win: Window, box: Window, cells = 9): number {
  const cell = Math.min(win.x[1] - win.x[0], win.y[1] - win.y[0]) / cells;
  let m = 0;
  for (const q of gridPoints(win, box, cells)) m = Math.max(m, Math.hypot(...fieldAt(f, q[0], q[1])));
  return m < 1e-12 ? 1 : niceFloor((0.9 * cell) / m);
}

/**
 * The centres of a cells × cells grid on the window's square cells (the longer side gets more cells), those within half a
 * cell of the box: the field's arrows are drawn near D only.
 */
export function gridPoints(win: Window, box: Window, cells = 9): Pt[] {
  const w = win.x[1] - win.x[0];
  const h = win.y[1] - win.y[0];
  const cell = Math.min(w, h) / cells;
  const nx = Math.max(1, Math.floor(w / cell + 1e-9));
  const ny = Math.max(1, Math.floor(h / cell + 1e-9));
  const ox = win.x[0] + (w - nx * cell) / 2;
  const oy = win.y[0] + (h - ny * cell) / 2;
  const out: Pt[] = [];
  const m = cell / 2 + 1e-9;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const q: Pt = [ox + (i + 0.5) * cell, oy + (j + 0.5) * cell];
      if (q[0] >= box.x[0] - m && q[0] <= box.x[1] + m && q[1] >= box.y[0] - m && q[1] <= box.y[1] + m) out.push(q);
    }
  }
  return out;
}
