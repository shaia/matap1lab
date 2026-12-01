/**
 * MODEL SPECIFICATION: thin plates (laminae) in the plane with a surface density ρ(x, y): their mass, centre of mass and
 * moments of inertia about the coordinate axes as double integrals (lesson 12.7).
 *
 * Models:        LM, a registry of plates. Each plate D is described by vertical strips ("לפי x", as DoubleLab's DG):
 *                pieces {a, b, g1, g2} with a ≤ x ≤ b, g1(x) ≤ y ≤ g2(x) (every boundary function with fn, TeX and plain
 *                text); its density ρ = r₀ + r_x x + r_y y is LINEAR (constant on four plates) and stored by its three
 *                coefficients, with TeX and text. Every value a readout calls exact is STORED as a closed form (TeX, plain
 *                text and its number), checked with sympy (screens/tools/lamina_check.py and screens/tools/ch12_presets.py,
 *                2026-12-01):
 *                    id        plate, density                           M            x̄                 ȳ                  I_x     I_y    I_z
 *                    semidisk  x² + y² ≤ 4, y ≥ 0; ρ = 1                2π           0                 8/(3π)             2π      2π     4π
 *                    notes79   1 ≤ x ≤ 2, 1/x ≤ y ≤ x²; ρ = 1           7/3 − ln 2   33/(4(7 − 3 ln 2)) 171/(20(7 − 3 ln 2)) 995/168 47/10 8923/840
 *                    tri-x     triangle (0,0), (2,0), (0,2); ρ = x      4/3          1                 1/2                8/15    8/5    32/15
 *                    disk-1x   x² + y² ≤ 1; ρ = 1 + x                   π            1/4               0                  π/4     π/4    π/2
 *                    plate-y   [0, 3] × [0, 1]; ρ = 1 + y               9/2          3/2               5/9                7/4     27/2   61/4
 *                    square    [−1, 1]²; ρ = 1                          4            0                 0                  4/3     4/3    8/3
 *                    disk      x² + y² ≤ 4; ρ = 1                       4π           0                 0                  4π      4π     8π
 *                and the geometric centroid (ρ = 1) of each plate: tri-x (2/3, 2/3), disk-1x (0, 0), plate-y (3/2, 1/2); the
 *                others equal their centre of mass (constant ρ).
 * Equations:     M = ∬_D ρ dA,  x̄ = (1/M) ∬_D x ρ dA,  ȳ = (1/M) ∬_D y ρ dA;
 *                I_x = ∬_D y² ρ dA (about the x-axis), I_y = ∬_D x² ρ dA (about the y-axis), I_z = ∬_D (x² + y²) ρ dA
 *                (about the axis through the origin perpendicular to the plate) = I_x + I_y.
 *                The net moment about the vertical line x = c is ∬_D (x − c) ρ dA = M(x̄ − c) EXACTLY (momentAbout), so the
 *                plate balances on that line iff c = x̄ (likewise y = c and ȳ): the sense of the tipping is exact.
 * Probes:        laminaCells cuts the bounding box into n × n cells and clips each cell to D: its clipped area and the
 *                centroid of the clipped part come from SUB sub-columns per cell with the EXACT y-overlap of each
 *                sub-column; riemannMass / riemannCentre / riemannInertia sum q(sample) × clipped area with the sample at
 *                that centroid (a midpoint rule on full cells). They converge to the stored values (tests), never prove
 *                them. sideMoments (the moment of the part on each side of a line) and plateIntegral are nested Simpson
 *                sums: the outer integral in x after the substitution x = m − h cos t, which removes the square-root
 *                endpoint behaviour of the round plates; the inner integrand is a polynomial of degree ≤ 3 in y, which
 *                Simpson's rule integrates exactly.
 * Ignored:       the thickness of the plate (a surface density); units (a mathematics figure: no kg, no metres).
 * Valid when:    ρ ≥ 0 on D and M > 0 (every preset); a line x = c or y = c inside the plate's bounding box (fixC).
 *
 * Drives the figure MassLab (src/sims/MassLab.tsx).
 */

import { simpson } from './multivar';

export type LaminaId = 'semidisk' | 'notes79' | 'tri-x' | 'disk-1x' | 'plate-y' | 'square' | 'disk';
export const LAMINA_IDS: readonly LaminaId[] = ['plate-y', 'tri-x', 'disk-1x', 'semidisk', 'notes79', 'square', 'disk'];
export type Pt = readonly [number, number];
/** a balance line: 'x' = the vertical line x = c, 'y' = the horizontal line y = c */
export type LineAxis = 'x' | 'y';
/** an axis of rotation: the x-axis, the y-axis, or z (perpendicular to the plate through the origin) */
export type SpinAxis = 'x' | 'y' | 'z';

export interface Exact {
  readonly tex: string;
  /** plain text for readouts */
  readonly text: string;
  readonly value: number;
}

export interface Bound {
  readonly f: (x: number) => number;
  readonly tex: string;
  readonly text: string;
}

export interface Piece {
  readonly a: number;
  readonly b: number;
  readonly g1: Bound;
  readonly g2: Bound;
}

export interface Density {
  /** ρ = c[0] + c[1] x + c[2] y */
  readonly c: readonly [number, number, number];
  readonly tex: string;
  readonly text: string;
}

export interface Lamina {
  readonly id: LaminaId;
  /** the plate and its density as plain text (the select's option) */
  readonly text: string;
  /** the plate as TeX and as plain text, without the density */
  readonly regionTex: string;
  readonly regionText: string;
  readonly rho: Density;
  readonly pieces: readonly Piece[];
  /** the bounding box [x₀, x₁, y₀, y₁] */
  readonly box: readonly [number, number, number, number];
  /** the plane window drawn (equal scales: the figure pads it) */
  readonly window: { readonly x: Pt; readonly y: Pt };
  readonly M: Exact;
  readonly xbar: Exact;
  readonly ybar: Exact;
  readonly Ix: Exact;
  readonly Iy: Exact;
  readonly Iz: Exact;
  /** the geometric centroid (ρ = 1) */
  readonly centroid: { readonly x: Exact; readonly y: Exact };
  /** the default position c of the balance line for each direction: never at the centre of mass */
  readonly c0: { readonly x: number; readonly y: number };
}

const ex = (tex: string, text: string, value: number): Exact => ({ tex, text, value });
const bd = (f: (x: number) => number, tex: string, text: string): Bound => ({ f, tex, text });
const LN2 = Math.log(2);
const PI = Math.PI;
const K79 = 7 - 3 * LN2;

const ZERO = ex('0', '0', 0);
const sqrt4 = bd((x) => Math.sqrt(Math.max(0, 4 - x * x)), '\\sqrt{4-x^2}', '√(4 − x²)');
const msqrt4 = bd((x) => -Math.sqrt(Math.max(0, 4 - x * x)), '-\\sqrt{4-x^2}', '−√(4 − x²)');
const sqrt1 = bd((x) => Math.sqrt(Math.max(0, 1 - x * x)), '\\sqrt{1-x^2}', '√(1 − x²)');
const msqrt1 = bd((x) => -Math.sqrt(Math.max(0, 1 - x * x)), '-\\sqrt{1-x^2}', '−√(1 − x²)');
const cst = (v: number) => bd(() => v, String(v), String(v).replace('-', '−'));

const RHO1: Density = { c: [1, 0, 0], tex: '1', text: '1' };

export const LM: Record<LaminaId, Lamina> = {
  semidisk: {
    id: 'semidisk',
    text: 'x² + y² ≤ 4, y ≥ 0; ρ = 1',
    regionTex: 'x^2+y^2\\le 4,\\ y\\ge 0',
    regionText: 'x² + y² ≤ 4, y ≥ 0',
    rho: RHO1,
    pieces: [{ a: -2, b: 2, g1: cst(0), g2: sqrt4 }],
    box: [-2, 2, 0, 2],
    window: { x: [-2.4, 2.4], y: [-0.5, 2.4] },
    M: ex('2\\pi', '2π', 2 * PI),
    xbar: ZERO,
    ybar: ex('\\frac{8}{3\\pi}', '8/(3π)', 8 / (3 * PI)),
    Ix: ex('2\\pi', '2π', 2 * PI),
    Iy: ex('2\\pi', '2π', 2 * PI),
    Iz: ex('4\\pi', '4π', 4 * PI),
    centroid: { x: ZERO, y: ex('\\frac{8}{3\\pi}', '8/(3π)', 8 / (3 * PI)) },
    c0: { x: -0.8, y: 0.3 },
  },
  notes79: {
    id: 'notes79',
    text: '1 ≤ x ≤ 2, 1/x ≤ y ≤ x²; ρ = 1',
    regionTex: '1\\le x\\le 2,\\ \\frac{1}{x}\\le y\\le x^2',
    regionText: '1 ≤ x ≤ 2, 1/x ≤ y ≤ x²',
    rho: RHO1,
    pieces: [{ a: 1, b: 2, g1: bd((x) => 1 / x, '\\frac{1}{x}', '1/x'), g2: bd((x) => x * x, 'x^2', 'x²') }],
    box: [1, 2, 0.5, 4],
    window: { x: [-0.4, 2.6], y: [-0.4, 4.3] },
    M: ex('\\frac{7}{3}-\\ln 2', '7/3 − ln 2', 7 / 3 - LN2),
    xbar: ex('\\frac{33}{4(7-3\\ln 2)}', '33/(4(7 − 3 ln 2))', 33 / (4 * K79)),
    ybar: ex('\\frac{171}{20(7-3\\ln 2)}', '171/(20(7 − 3 ln 2))', 171 / (20 * K79)),
    Ix: ex('\\frac{995}{168}', '995/168', 995 / 168),
    Iy: ex('\\frac{47}{10}', '47/10', 47 / 10),
    Iz: ex('\\frac{8923}{840}', '8923/840', 8923 / 840),
    centroid: {
      x: ex('\\frac{33}{4(7-3\\ln 2)}', '33/(4(7 − 3 ln 2))', 33 / (4 * K79)),
      y: ex('\\frac{171}{20(7-3\\ln 2)}', '171/(20(7 − 3 ln 2))', 171 / (20 * K79)),
    },
    c0: { x: 1.3, y: 3 },
  },
  'tri-x': {
    id: 'tri-x',
    text: 'x ≥ 0, y ≥ 0, x + y ≤ 2; ρ = x',
    regionTex: 'x\\ge 0,\\ y\\ge 0,\\ x+y\\le 2',
    regionText: 'x ≥ 0, y ≥ 0, x + y ≤ 2',
    rho: { c: [0, 1, 0], tex: 'x', text: 'x' },
    pieces: [{ a: 0, b: 2, g1: cst(0), g2: bd((x) => 2 - x, '2-x', '2 − x') }],
    box: [0, 2, 0, 2],
    window: { x: [-0.5, 2.4], y: [-0.5, 2.4] },
    M: ex('\\frac{4}{3}', '4/3', 4 / 3),
    xbar: ex('1', '1', 1),
    ybar: ex('\\frac{1}{2}', '1/2', 1 / 2),
    Ix: ex('\\frac{8}{15}', '8/15', 8 / 15),
    Iy: ex('\\frac{8}{5}', '8/5', 8 / 5),
    Iz: ex('\\frac{32}{15}', '32/15', 32 / 15),
    centroid: { x: ex('\\frac{2}{3}', '2/3', 2 / 3), y: ex('\\frac{2}{3}', '2/3', 2 / 3) },
    c0: { x: 1.5, y: 1.2 },
  },
  'disk-1x': {
    id: 'disk-1x',
    text: 'x² + y² ≤ 1; ρ = 1 + x',
    regionTex: 'x^2+y^2\\le 1',
    regionText: 'x² + y² ≤ 1',
    rho: { c: [1, 1, 0], tex: '1+x', text: '1 + x' },
    pieces: [{ a: -1, b: 1, g1: msqrt1, g2: sqrt1 }],
    box: [-1, 1, -1, 1],
    window: { x: [-1.3, 1.3], y: [-1.3, 1.3] },
    M: ex('\\pi', 'π', PI),
    xbar: ex('\\frac{1}{4}', '1/4', 1 / 4),
    ybar: ZERO,
    Ix: ex('\\frac{\\pi}{4}', 'π/4', PI / 4),
    Iy: ex('\\frac{\\pi}{4}', 'π/4', PI / 4),
    Iz: ex('\\frac{\\pi}{2}', 'π/2', PI / 2),
    centroid: { x: ZERO, y: ZERO },
    c0: { x: -0.4, y: 0.5 },
  },
  'plate-y': {
    id: 'plate-y',
    text: '0 ≤ x ≤ 3, 0 ≤ y ≤ 1; ρ = 1 + y',
    regionTex: '0\\le x\\le 3,\\ 0\\le y\\le 1',
    regionText: '0 ≤ x ≤ 3, 0 ≤ y ≤ 1',
    rho: { c: [1, 0, 1], tex: '1+y', text: '1 + y' },
    pieces: [{ a: 0, b: 3, g1: cst(0), g2: cst(1) }],
    box: [0, 3, 0, 1],
    window: { x: [-0.4, 3.4], y: [-0.5, 1.5] },
    M: ex('\\frac{9}{2}', '9/2', 9 / 2),
    xbar: ex('\\frac{3}{2}', '3/2', 3 / 2),
    ybar: ex('\\frac{5}{9}', '5/9', 5 / 9),
    Ix: ex('\\frac{7}{4}', '7/4', 7 / 4),
    Iy: ex('\\frac{27}{2}', '27/2', 27 / 2),
    Iz: ex('\\frac{61}{4}', '61/4', 61 / 4),
    centroid: { x: ex('\\frac{3}{2}', '3/2', 3 / 2), y: ex('\\frac{1}{2}', '1/2', 1 / 2) },
    c0: { x: 0.8, y: 0.2 },
  },
  square: {
    id: 'square',
    text: '−1 ≤ x ≤ 1, −1 ≤ y ≤ 1; ρ = 1',
    regionTex: '-1\\le x\\le 1,\\ -1\\le y\\le 1',
    regionText: '−1 ≤ x ≤ 1, −1 ≤ y ≤ 1',
    rho: RHO1,
    pieces: [{ a: -1, b: 1, g1: cst(-1), g2: cst(1) }],
    box: [-1, 1, -1, 1],
    window: { x: [-1.4, 1.4], y: [-1.4, 1.4] },
    M: ex('4', '4', 4),
    xbar: ZERO,
    ybar: ZERO,
    Ix: ex('\\frac{4}{3}', '4/3', 4 / 3),
    Iy: ex('\\frac{4}{3}', '4/3', 4 / 3),
    Iz: ex('\\frac{8}{3}', '8/3', 8 / 3),
    centroid: { x: ZERO, y: ZERO },
    c0: { x: 0.6, y: -0.5 },
  },
  disk: {
    id: 'disk',
    text: 'x² + y² ≤ 4; ρ = 1',
    regionTex: 'x^2+y^2\\le 4',
    regionText: 'x² + y² ≤ 4',
    rho: RHO1,
    pieces: [{ a: -2, b: 2, g1: msqrt4, g2: sqrt4 }],
    box: [-2, 2, -2, 2],
    window: { x: [-2.5, 2.5], y: [-2.5, 2.5] },
    M: ex('4\\pi', '4π', 4 * PI),
    xbar: ZERO,
    ybar: ZERO,
    Ix: ex('4\\pi', '4π', 4 * PI),
    Iy: ex('4\\pi', '4π', 4 * PI),
    Iz: ex('8\\pi', '8π', 8 * PI),
    centroid: { x: ZERO, y: ZERO },
    c0: { x: 0.9, y: -0.7 },
  },
};

export const isLaminaId = (v: unknown): v is LaminaId => typeof v === 'string' && (LAMINA_IDS as readonly string[]).includes(v);

/** ρ(x, y) */
export const rho = (id: LaminaId, x: number, y: number): number => {
  const c = LM[id].rho.c;
  return c[0] + c[1] * x + c[2] * y;
};
/** ρ is constant on the plate: its centre of mass is the geometric centroid */
export const constantRho = (id: LaminaId): boolean => LM[id].rho.c[1] === 0 && LM[id].rho.c[2] === 0;

/** the piece whose x-range holds x, or null outside the plate's x-range */
function pieceAt(l: Lamina, x: number): Piece | null {
  for (const p of l.pieces) if (x >= p.a && x <= p.b) return p;
  return null;
}
/** (x, y) lies in the closed plate */
export function inside(id: LaminaId, x: number, y: number): boolean {
  const p = pieceAt(LM[id], x);
  return !!p && y >= p.g1.f(x) && y <= p.g2.f(x);
}

/** the boundary of the plate as a closed polygon: the upper curves left to right, then the lower curves back */
export function outline(id: LaminaId, k = 96): Pt[] {
  const ps = [...LM[id].pieces].sort((p, q) => p.a - q.a);
  const out: Pt[] = [];
  for (const p of ps) for (let i = 0; i <= k; i++) {
    const x = p.a + ((p.b - p.a) * i) / k;
    out.push([x, p.g2.f(x)]);
  }
  for (const p of [...ps].reverse()) for (let i = k; i >= 0; i--) {
    const x = p.a + ((p.b - p.a) * i) / k;
    out.push([x, p.g1.f(x)]);
  }
  return out;
}

/* ---------------------------------------------------------------- exact values */

/** the balance point along a direction: x̄ for the vertical line x = c, ȳ for y = c */
export const balancePoint = (id: LaminaId, axis: LineAxis): number => (axis === 'x' ? LM[id].xbar.value : LM[id].ybar.value);

/** the net moment about the line x = c ('x') or y = c ('y'): ∬ (x − c) ρ dA = M(x̄ − c), EXACT from the stored values */
export const momentAbout = (id: LaminaId, axis: LineAxis, c: number): number => LM[id].M.value * (balancePoint(id, axis) - c);

/** the moment of inertia about an axis (stored, exact) */
export const inertia = (id: LaminaId, axis: SpinAxis): Exact => (axis === 'x' ? LM[id].Ix : axis === 'y' ? LM[id].Iy : LM[id].Iz);

/** the geometric centroid (ρ = 1), stored exact: the figure's hollow marker */
export const centroid = (id: LaminaId): { x: Exact; y: Exact } => LM[id].centroid;

/** the range of the balance line's position: the plate's extent in that direction */
export const cRange = (id: LaminaId, axis: LineAxis): Pt => {
  const b = LM[id].box;
  return axis === 'x' ? [b[0], b[1]] : [b[2], b[3]];
};
export const fixC = (id: LaminaId, axis: LineAxis, c: number): number => {
  const [lo, hi] = cRange(id, axis);
  return Math.max(lo, Math.min(hi, c));
};

/** d² for an axis through the point `centre` (default the origin): z → (x − x₀)² + (y − y₀)², x → (y − y₀)², y → (x − x₀)² */
export const dist2 = (axis: SpinAxis, x: number, y: number, centre: Pt = [0, 0]): number => {
  const dx = x - centre[0];
  const dy = y - centre[1];
  return axis === 'z' ? dx * dx + dy * dy : axis === 'x' ? dy * dy : dx * dx;
};

/** d² as TeX and text, and the integrand d²ρ of I for the axis */
export const DIST2: Record<SpinAxis, { tex: string; text: string }> = {
  z: { tex: 'x^2+y^2', text: 'x² + y²' },
  x: { tex: 'y^2', text: 'y²' },
  y: { tex: 'x^2', text: 'x²' },
};
export function integrand(id: LaminaId, axis: SpinAxis): { tex: string; text: string } {
  const r = LM[id].rho;
  const d = DIST2[axis];
  if (constantRho(id) && r.c[0] === 1) return { tex: d.tex, text: d.text };
  const wrap = (s: string, open: string, close: string) => (s.includes('+') ? `${open}${s}${close}` : s);
  return { tex: `${wrap(d.tex, '\\left(', '\\right)')}\\cdot ${wrap(r.tex, '(', ')')}`, text: `${wrap(d.text, '(', ')')}·${wrap(r.text, '(', ')')}` };
}

/* ---------------------------------------------------------------- nested Simpson (numerical) */

/** ∫_a^b F(x) dx after x = m − h cos t (t ∈ [0, π]): smooth at square-root endpoints */
function outer(F: (x: number) => number, a: number, b: number, n: number): number {
  if (!(b > a)) return 0;
  const m = (a + b) / 2;
  const h = (b - a) / 2;
  return simpson((t) => F(m - h * Math.cos(t)) * h * Math.sin(t), 0, Math.PI, n);
}

/** ∬_D g dA by nested Simpson (the inner integral in y, exact for polynomials of degree ≤ 3); a numerical probe */
export function plateIntegral(id: LaminaId, g: (x: number, y: number) => number, n = 400, inner = 8): number {
  let s = 0;
  for (const p of LM[id].pieces) s += outer((x) => simpson((y) => g(x, y), p.g1.f(x), p.g2.f(x), inner), p.a, p.b, n);
  return s;
}

/**
 * The moments of the two parts of the plate on either side of the line x = c ('x': left / right) or y = c ('y': below /
 * above), each about the line and positive: lower = ∬_{s<c} (c − s) ρ dA, upper = ∬_{s>c} (s − c) ρ dA, with s = x or y.
 * upper − lower = momentAbout(id, axis, c). Nested Simpson: a numerical probe.
 */
export function sideMoments(id: LaminaId, axis: LineAxis, c: number, n = 400): { lower: number; upper: number } {
  const l = LM[id];
  let lower = 0;
  let upper = 0;
  for (const p of l.pieces) {
    if (axis === 'x') {
      const col = (x: number) => simpson((y) => rho(id, x, y), p.g1.f(x), p.g2.f(x), 4);
      lower += outer((x) => (c - x) * col(x), p.a, Math.min(p.b, c), n);
      upper += outer((x) => (x - c) * col(x), Math.max(p.a, c), p.b, n);
    } else {
      lower += outer((x) => {
        const lo = p.g1.f(x);
        const hi = Math.min(p.g2.f(x), c);
        return hi > lo ? simpson((y) => (c - y) * rho(id, x, y), lo, hi, 4) : 0;
      }, p.a, p.b, n);
      upper += outer((x) => {
        const lo = Math.max(p.g1.f(x), c);
        const hi = p.g2.f(x);
        return hi > lo ? simpson((y) => (y - c) * rho(id, x, y), lo, hi, 4) : 0;
      }, p.a, p.b, n);
    }
  }
  return { lower, upper };
}

/** a scale for the two moment bars: the largest one-sided moment over every c in the range, M · max(c₁ − s̄, s̄ − c₀) */
export function momentScale(id: LaminaId, axis: LineAxis): number {
  const [lo, hi] = cRange(id, axis);
  const s = balancePoint(id, axis);
  return LM[id].M.value * Math.max(hi - s, s - lo);
}

/* ---------------------------------------------------------------- Riemann cells (probes) */

export interface Cell {
  /** column and row in the n × n grid of the bounding box */
  readonly i: number;
  readonly j: number;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  /** the area of the cell clipped to the plate (numerical) */
  readonly area: number;
  /** the sample point: the centroid of the clipped part (the centre of a full cell) */
  readonly sx: number;
  readonly sy: number;
}

const SUB = 8;

/** the n × n cells of the bounding box clipped to the plate (cells that miss it are left out) */
export function laminaCells(id: LaminaId, n: number): Cell[] {
  const l = LM[id];
  const [X0, X1, Y0, Y1] = l.box;
  const dx = (X1 - X0) / n;
  const dy = (Y1 - Y0) / n;
  const w = dx / SUB;
  const out: Cell[] = [];
  const A = new Float64Array(n);
  const MX = new Float64Array(n);
  const MY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    A.fill(0);
    MX.fill(0);
    MY.fill(0);
    const x0 = X0 + i * dx;
    for (let k = 0; k < SUB; k++) {
      const x = x0 + (k + 0.5) * w;
      const p = pieceAt(l, x);
      if (!p) continue;
      const lo = p.g1.f(x);
      const hi = p.g2.f(x);
      if (!(hi > lo)) continue;
      const j0 = Math.max(0, Math.floor((lo - Y0) / dy));
      const j1 = Math.min(n - 1, Math.floor((hi - Y0) / dy));
      for (let j = j0; j <= j1; j++) {
        const a = Math.max(lo, Y0 + j * dy);
        const b = Math.min(hi, Y0 + (j + 1) * dy);
        if (b <= a) continue;
        const len = (b - a) * w;
        A[j] += len;
        MX[j] += x * len;
        MY[j] += ((a + b) / 2) * len;
      }
    }
    for (let j = 0; j < n; j++) {
      if (A[j] <= 1e-12 * dx * dy) continue;
      out.push({ i, j, x0, x1: x0 + dx, y0: Y0 + j * dy, y1: Y0 + (j + 1) * dy, area: A[j], sx: MX[j] / A[j], sy: MY[j] / A[j] });
    }
  }
  return out;
}

/** Σ ρ(sample) × clipped area: a probe of M */
export const riemannMass = (id: LaminaId, n: number): number => laminaCells(id, n).reduce((s, c) => s + rho(id, c.sx, c.sy) * c.area, 0);

/** (Σ x ρ ΔA, Σ y ρ ΔA) / Σ ρ ΔA: a probe of (x̄, ȳ) */
export function riemannCentre(id: LaminaId, n: number): Pt {
  let m = 0;
  let mx = 0;
  let my = 0;
  for (const c of laminaCells(id, n)) {
    const q = rho(id, c.sx, c.sy) * c.area;
    m += q;
    mx += c.sx * q;
    my += c.sy * q;
  }
  return [mx / m, my / m];
}

/** Σ d² ρ ΔA for the axis (through `centre`, default the origin): a probe of I */
export const riemannInertia = (id: LaminaId, axis: SpinAxis, n: number, centre: Pt = [0, 0]): number =>
  laminaCells(id, n).reduce((s, c) => s + dist2(axis, c.sx, c.sy, centre) * rho(id, c.sx, c.sy) * c.area, 0);
