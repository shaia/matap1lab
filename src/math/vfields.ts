/**
 * MODEL SPECIFICATION: vector fields in the plane, their flow lines, divergence and curl (lessons 11.1 and 11.6).
 *
 * Models:        VF, a registry of plane fields F(x, y) = (P(x, y), Q(x, y)) with EXACT closed forms of P, Q, the four
 *                partials P_x, P_y, Q_x, Q_y, the divergence ∇·F = P_x + Q_y, the curl's z-component Q_x − P_y, the
 *                potential φ with ∇φ = F where one exists on the whole window minus the singular points, and the exact
 *                flow line through (x₀, y₀) with its velocity where one is known in closed form. Every closed form and its
 *                tex string was checked with sympy (screens/tools/ch11_presets.py, 2026-11-30; the flow-line velocities
 *                and the small-disc means in screens/tools/ch11_vfields_check.py).
 * Equations:     a flow line is a curve r(t) with r′(t) = F(r(t)), r(0) = (x₀, y₀). The exact ones:
 *                    const     (x₀ + t, y₀ + t/2)
 *                    radial    (x₀eᵗ, y₀eᵗ)                                   (rays)
 *                    rotation  (x₀ cos t − y₀ sin t, x₀ sin t + y₀ cos t)     (circles)
 *                    spiral    eᵗ(x₀ cos t − y₀ sin t, x₀ sin t + y₀ cos t)
 *                    shear     (x₀ + y₀t, y₀)
 *                    saddle    (x₀eᵗ, y₀e⁻ᵗ)                                  (hyperbolas xy = x₀y₀)
 *                    vortex    the circle of radius R₀ = √(x₀² + y₀²) at angular speed ω = 1/R₀²: rotation with t → ωt
 *                `source` and `wave` have no stored flow line: flowLine integrates them with RK4 (a probe).
 *                The outflow of F through the circle of radius ρ about p is ∮ F·n ds = ∫₀^{2π} F(p + ρu(a))·u(a) ρ da with
 *                u(a) = (cos a, sin a) the outward normal; the circulation is ∮ F·T ds = ∫₀^{2π} F(p + ρu(a))·u′(a) ρ da,
 *                counter-clockwise. Divided by the disc's area πρ² they tend to ∇·F(p) and to (Q_x − P_y)(p) as ρ → 0
 *                (the intuition of lesson 11.6, stated there without proof). For a field whose div / curl is constant on
 *                the disc (every preset's divergence, the curl of all but `wave`) the quotient equals it for every ρ; for
 *                `wave` the circulation quotient is (cos p₁ − cos p₂)·2J₁(ρ)/ρ = curl(p)(1 − ρ²/8 + …): error ∝ ρ².
 *                The vortex's circulation is 2π around every circle that encloses the origin and 0 around one that does
 *                not; the source's outflow is 2π around the origin and 0 elsewhere (both: the hole at the origin).
 * Probes:        outflow and circulation are composite Simpson sums with n = 256 panels (QUAD_N) over the angle; rk4Flow /
 *                flowLine for the fields without a stored flow line use classical RK4 with the step FLOW_STEP = 0.01. All
 *                three are numerical probes, never proofs, and the figure labels them "חישוב נומרי".
 * Ignored:       the field at its singular points (vortex, source: the origin, where it is not defined); the flow line
 *                stops at the window's edge (the first point outside is kept so the drawn curve reaches the edge) and
 *                before it comes within SING_R = 0.25 of a singular point.
 * Valid when:    the points are finite; a circle passing within NEAR_SING of a singular point makes the Simpson probe
 *                inaccurate, and circleNearSingular says so (the figure then prints "—").
 *
 * Drives the figure FieldLab (src/sims/FieldLab.tsx); the closed forms of rotation, shear, vortex, source and saddle are
 * shared with src/math/lineint.ts (LineIntLab).
 */

export type Pt = readonly [number, number];

export type VfId = 'const' | 'radial' | 'rotation' | 'spiral' | 'shear' | 'saddle' | 'vortex' | 'source' | 'wave';
export const VF_IDS: readonly VfId[] = ['const', 'radial', 'rotation', 'spiral', 'shear', 'saddle', 'vortex', 'source', 'wave'];
export const isVfId = (x: unknown): x is VfId => typeof x === 'string' && (VF_IDS as readonly string[]).includes(x);

/** a closed form with its TeX and a plain-text (Unicode) spelling for readouts */
export interface Closed2 {
  readonly f: (x: number, y: number) => number;
  readonly tex: string;
  readonly text: string;
}

export interface VfPreset {
  readonly id: VfId;
  /** \vec F(x,y)=(P,Q) as TeX */
  readonly tex: string;
  /** the field as plain text, "(−y, x)" */
  readonly formula: string;
  /** a Hebrew name */
  readonly text: string;
  readonly P: Closed2;
  readonly Q: Closed2;
  readonly Px: Closed2;
  readonly Py: Closed2;
  readonly Qx: Closed2;
  readonly Qy: Closed2;
  /** ∇·F = P_x + Q_y */
  readonly div: Closed2;
  /** the curl's z-component Q_x − P_y */
  readonly curl: Closed2;
  /** φ with ∇φ = F on the window minus the singular points, or null */
  readonly potential: Closed2 | null;
  /** what to say about a potential when there is none on the whole domain (the vortex: locally θ) */
  readonly potentialNote?: string;
  /** the spacing of the potential's drawn level curves φ = k·levelStep (presets with a potential) */
  readonly levelStep?: number;
  /** points where F is not defined */
  readonly singular: readonly Pt[];
  readonly window: { readonly x: readonly [number, number]; readonly y: readonly [number, number] };
  /** the arrow factor: plane units of arrow per unit of |F| (one per preset, printed by the figure) */
  readonly scale: number;
  /** the exact flow line through (x₀, y₀) at t = 0, or null (then RK4) */
  readonly flow: ((x0: number, y0: number, t: number) => Pt) | null;
  /** its velocity r′(t), the derivative of the stored closed form (null with flow) */
  readonly dflow: ((x0: number, y0: number, t: number) => Pt) | null;
  /** the half-span T of the flow line drawn through a seed: t ∈ [−T, T] */
  readonly span: (x0: number, y0: number) => number;
}

const W3 = { x: [-3, 3] as const, y: [-3, 3] as const };
const c = (f: (x: number, y: number) => number, tex: string, text: string): Closed2 => ({ f, tex, text });
const zero = c(() => 0, '0', '0');
const r2 = (x: number, y: number) => x * x + y * y;
const rot = (x0: number, y0: number, a: number): Pt => [x0 * Math.cos(a) - y0 * Math.sin(a), x0 * Math.sin(a) + y0 * Math.cos(a)];

export const VF: Record<VfId, VfPreset> = {
  const: {
    id: 'const',
    tex: '\\vec F(x,y)=\\left(1,\\,\\tfrac12\\right)',
    formula: '(1, ½)',
    text: 'שדה קבוע',
    P: c(() => 1, '1', '1'),
    Q: c(() => 0.5, '\\tfrac12', '½'),
    Px: zero,
    Py: zero,
    Qx: zero,
    Qy: zero,
    div: zero,
    curl: zero,
    potential: c((x, y) => x + y / 2, 'x+\\tfrac12 y', 'x + y/2'),
    levelStep: 0.5,
    singular: [],
    window: W3,
    scale: 0.4,
    flow: (x0, y0, t) => [x0 + t, y0 + t / 2],
    dflow: () => [1, 0.5],
    span: () => 8,
  },
  radial: {
    id: 'radial',
    tex: '\\vec F(x,y)=(x,\\,y)',
    formula: '(x, y)',
    text: 'שדה רדיאלי',
    P: c((x) => x, 'x', 'x'),
    Q: c((_x, y) => y, 'y', 'y'),
    Px: c(() => 1, '1', '1'),
    Py: zero,
    Qx: zero,
    Qy: c(() => 1, '1', '1'),
    div: c(() => 2, '2', '2'),
    curl: zero,
    potential: c((x, y) => r2(x, y) / 2, '\\tfrac12\\left(x^2+y^2\\right)', '(x² + y²)/2'),
    levelStep: 0.5,
    singular: [],
    window: W3,
    scale: 0.12,
    flow: (x0, y0, t) => [x0 * Math.exp(t), y0 * Math.exp(t)],
    dflow: (x0, y0, t) => [x0 * Math.exp(t), y0 * Math.exp(t)],
    span: () => 4,
  },
  rotation: {
    id: 'rotation',
    tex: '\\vec F(x,y)=(-y,\\,x)',
    formula: '(−y, x)',
    text: 'שדה סיבובי',
    P: c((_x, y) => -y, '-y', '−y'),
    Q: c((x) => x, 'x', 'x'),
    Px: zero,
    Py: c(() => -1, '-1', '−1'),
    Qx: c(() => 1, '1', '1'),
    Qy: zero,
    div: zero,
    curl: c(() => 2, '2', '2'),
    potential: null,
    singular: [],
    window: W3,
    scale: 0.12,
    flow: (x0, y0, t) => rot(x0, y0, t),
    dflow: (x0, y0, t) => {
      const [x, y] = rot(x0, y0, t);
      return [-y, x];
    },
    span: () => Math.PI,
  },
  spiral: {
    id: 'spiral',
    tex: '\\vec F(x,y)=(x-y,\\,x+y)',
    formula: '(x − y, x + y)',
    text: 'ספירלה',
    P: c((x, y) => x - y, 'x-y', 'x − y'),
    Q: c((x, y) => x + y, 'x+y', 'x + y'),
    Px: c(() => 1, '1', '1'),
    Py: c(() => -1, '-1', '−1'),
    Qx: c(() => 1, '1', '1'),
    Qy: c(() => 1, '1', '1'),
    div: c(() => 2, '2', '2'),
    curl: c(() => 2, '2', '2'),
    potential: null,
    singular: [],
    window: W3,
    scale: 0.08,
    flow: (x0, y0, t) => {
      const [x, y] = rot(x0, y0, t);
      return [Math.exp(t) * x, Math.exp(t) * y];
    },
    dflow: (x0, y0, t) => {
      const [x, y] = rot(x0, y0, t);
      const e = Math.exp(t);
      return [e * (x - y), e * (x + y)];
    },
    span: () => 4,
  },
  shear: {
    id: 'shear',
    tex: '\\vec F(x,y)=(y,\\,0)',
    formula: '(y, 0)',
    text: 'זרם גזירה',
    P: c((_x, y) => y, 'y', 'y'),
    Q: zero,
    Px: zero,
    Py: c(() => 1, '1', '1'),
    Qx: zero,
    Qy: zero,
    div: zero,
    curl: c(() => -1, '-1', '−1'),
    potential: null,
    singular: [],
    window: W3,
    scale: 0.18,
    flow: (x0, y0, t) => [x0 + y0 * t, y0],
    dflow: (_x0, y0) => [y0, 0],
    span: () => 8,
  },
  saddle: {
    id: 'saddle',
    tex: '\\vec F(x,y)=(x,\\,-y)',
    formula: '(x, −y)',
    text: 'אוכף',
    P: c((x) => x, 'x', 'x'),
    Q: c((_x, y) => -y, '-y', '−y'),
    Px: c(() => 1, '1', '1'),
    Py: zero,
    Qx: zero,
    Qy: c(() => -1, '-1', '−1'),
    div: zero,
    curl: zero,
    potential: c((x, y) => (x * x - y * y) / 2, '\\tfrac12\\left(x^2-y^2\\right)', '(x² − y²)/2'),
    levelStep: 1,
    singular: [],
    window: W3,
    scale: 0.12,
    flow: (x0, y0, t) => [x0 * Math.exp(t), y0 * Math.exp(-t)],
    dflow: (x0, y0, t) => [x0 * Math.exp(t), -y0 * Math.exp(-t)],
    span: () => 4,
  },
  vortex: {
    id: 'vortex',
    tex: '\\vec F(x,y)=\\dfrac{(-y,\\,x)}{x^2+y^2}',
    formula: '(−y, x)/(x² + y²)',
    text: 'מערבולת',
    P: c((x, y) => -y / r2(x, y), '\\dfrac{-y}{x^2+y^2}', '−y/(x² + y²)'),
    Q: c((x, y) => x / r2(x, y), '\\dfrac{x}{x^2+y^2}', 'x/(x² + y²)'),
    Px: c((x, y) => (2 * x * y) / r2(x, y) ** 2, '\\dfrac{2xy}{(x^2+y^2)^2}', '2xy/(x² + y²)²'),
    Py: c((x, y) => (y * y - x * x) / r2(x, y) ** 2, '\\dfrac{y^2-x^2}{(x^2+y^2)^2}', '(y² − x²)/(x² + y²)²'),
    Qx: c((x, y) => (y * y - x * x) / r2(x, y) ** 2, '\\dfrac{y^2-x^2}{(x^2+y^2)^2}', '(y² − x²)/(x² + y²)²'),
    Qy: c((x, y) => (-2 * x * y) / r2(x, y) ** 2, '\\dfrac{-2xy}{(x^2+y^2)^2}', '−2xy/(x² + y²)²'),
    div: zero,
    curl: zero,
    potential: null,
    potentialNote: 'אין פוטנציאל על כל המישור בלי הראשית; ליד כל נקודה (לא סביב הראשית) הפוטנציאל הוא הזווית הקוטבית θ',
    singular: [[0, 0]],
    window: W3,
    scale: 0.25,
    flow: (x0, y0, t) => rot(x0, y0, t / r2(x0, y0)),
    dflow: (x0, y0, t) => {
      const R2 = r2(x0, y0);
      const [x, y] = rot(x0, y0, t / R2);
      return [-y / R2, x / R2];
    },
    span: (x0, y0) => Math.PI * r2(x0, y0),
  },
  source: {
    id: 'source',
    tex: '\\vec F(x,y)=\\dfrac{(x,\\,y)}{x^2+y^2}',
    formula: '(x, y)/(x² + y²)',
    text: 'מקור בראשית',
    P: c((x, y) => x / r2(x, y), '\\dfrac{x}{x^2+y^2}', 'x/(x² + y²)'),
    Q: c((x, y) => y / r2(x, y), '\\dfrac{y}{x^2+y^2}', 'y/(x² + y²)'),
    Px: c((x, y) => (y * y - x * x) / r2(x, y) ** 2, '\\dfrac{y^2-x^2}{(x^2+y^2)^2}', '(y² − x²)/(x² + y²)²'),
    Py: c((x, y) => (-2 * x * y) / r2(x, y) ** 2, '\\dfrac{-2xy}{(x^2+y^2)^2}', '−2xy/(x² + y²)²'),
    Qx: c((x, y) => (-2 * x * y) / r2(x, y) ** 2, '\\dfrac{-2xy}{(x^2+y^2)^2}', '−2xy/(x² + y²)²'),
    Qy: c((x, y) => (x * x - y * y) / r2(x, y) ** 2, '\\dfrac{x^2-y^2}{(x^2+y^2)^2}', '(x² − y²)/(x² + y²)²'),
    div: zero,
    curl: zero,
    potential: c((x, y) => Math.log(r2(x, y)) / 2, '\\tfrac12\\ln\\left(x^2+y^2\\right)', '½ ln(x² + y²)'),
    levelStep: 0.5,
    singular: [[0, 0]],
    window: W3,
    scale: 0.25,
    flow: null,
    dflow: null,
    span: () => 6,
  },
  wave: {
    id: 'wave',
    tex: '\\vec F(x,y)=(\\sin y,\\,\\sin x)',
    formula: '(sin y, sin x)',
    text: 'גלים',
    P: c((_x, y) => Math.sin(y), '\\sin y', 'sin y'),
    Q: c((x) => Math.sin(x), '\\sin x', 'sin x'),
    Px: zero,
    Py: c((_x, y) => Math.cos(y), '\\cos y', 'cos y'),
    Qx: c((x) => Math.cos(x), '\\cos x', 'cos x'),
    Qy: zero,
    div: zero,
    curl: c((x, y) => Math.cos(x) - Math.cos(y), '\\cos x-\\cos y', 'cos x − cos y'),
    potential: null,
    singular: [],
    window: { x: [-3.2, 3.2], y: [-3.2, 3.2] },
    scale: 0.35,
    flow: null,
    dflow: null,
    span: () => 12,
  },
};

/** no arrow is drawn and no flow line enters within this distance of a singular point */
export const SING_R = 0.25;
/** a probe circle passing within this distance of a singular point is not integrated (Simpson would be inaccurate) */
export const NEAR_SING = 0.1;
/** RK4 step of the flow lines that have no closed form */
export const FLOW_STEP = 0.01;
/** Simpson panels of outflow and circulation */
export const QUAD_N = 256;
/** the drawn length of every arrow in `unit` mode, in plane units */
export const UNIT_LEN = 0.42;

/** F(x, y) = (P, Q) */
export const field = (id: VfId, x: number, y: number): Pt => [VF[id].P.f(x, y), VF[id].Q.f(x, y)];
export const fieldLen = (id: VfId, x: number, y: number): number => Math.hypot(VF[id].P.f(x, y), VF[id].Q.f(x, y));
export const divAt = (id: VfId, x: number, y: number): number => VF[id].div.f(x, y);
export const curlAt = (id: VfId, x: number, y: number): number => VF[id].curl.f(x, y);

/** the distance from q to the nearest singular point (Infinity when there is none) */
export function singDist(id: VfId, q: Pt): number {
  let d = Infinity;
  for (const s of VF[id].singular) d = Math.min(d, Math.hypot(q[0] - s[0], q[1] - s[1]));
  return d;
}
/** q is within SING_R of a singular point: no arrow, no seed */
export const nearSingular = (id: VfId, q: Pt, r = SING_R): boolean => singDist(id, q) < r;
/** the circle of radius ρ about p passes within `margin` of a singular point */
export function circleNearSingular(id: VfId, p: Pt, rho: number, margin = NEAR_SING): boolean {
  return VF[id].singular.some((s) => Math.abs(Math.hypot(p[0] - s[0], p[1] - s[1]) - rho) < margin);
}
/** the circle of radius ρ about p encloses the singular point s (strictly) */
export const encloses = (p: Pt, rho: number, s: Pt): boolean => Math.hypot(p[0] - s[0], p[1] - s[1]) < rho;

export const inWindow = (id: VfId, q: Pt): boolean => {
  const w = VF[id].window;
  return q[0] >= w.x[0] && q[0] <= w.x[1] && q[1] >= w.y[0] && q[1] <= w.y[1];
};

/** the arrow grid: n × n cell centres of the window (odd n puts one at the centre), minus the points near a singularity */
export function arrowGrid(id: VfId, n: number): Pt[] {
  const w = VF[id].window;
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const q: Pt = [w.x[0] + ((i + 0.5) * (w.x[1] - w.x[0])) / n, w.y[0] + ((j + 0.5) * (w.y[1] - w.y[0])) / n];
      if (!nearSingular(id, q)) out.push(q);
    }
  }
  return out;
}

/** the drawn arrow at q: the field times the preset's scale, or (unit) the direction of F at length UNIT_LEN */
export function drawnArrow(id: VfId, q: Pt, unit: boolean): Pt {
  const [P, Q] = field(id, q[0], q[1]);
  if (!unit) return [VF[id].scale * P, VF[id].scale * Q];
  const m = Math.hypot(P, Q);
  return m < 1e-12 ? [0, 0] : [(UNIT_LEN * P) / m, (UNIT_LEN * Q) / m];
}

/* ---------------------------------------------------------------- flow lines */

const rk4Step = (id: VfId, q: Pt, h: number): Pt => {
  const [k1x, k1y] = field(id, q[0], q[1]);
  const [k2x, k2y] = field(id, q[0] + (h / 2) * k1x, q[1] + (h / 2) * k1y);
  const [k3x, k3y] = field(id, q[0] + (h / 2) * k2x, q[1] + (h / 2) * k2y);
  const [k4x, k4y] = field(id, q[0] + h * k3x, q[1] + h * k3y);
  return [q[0] + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), q[1] + (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y)];
};

/** RK4 from p at t = 0 to time t (either sign) with step h (the last step shorter): a probe. No stopping rules. */
export function rk4Flow(id: VfId, p: Pt, t: number, h = FLOW_STEP): Pt {
  const n = Math.ceil(Math.abs(t) / h - 1e-9);
  let q = p;
  if (n === 0) return q;
  const dt = t / n;
  for (let i = 0; i < n; i++) q = rk4Step(id, q, dt);
  return q;
}

export interface FlowSample {
  readonly t: number;
  readonly x: number;
  readonly y: number;
}
export interface FlowLine {
  /** the samples in increasing t, the seed at t = 0 among them */
  readonly pts: FlowSample[];
  /** true when the samples are values of the stored closed form */
  readonly exact: boolean;
  /** the RK4 step (exact lines: the sampling step of the drawing) */
  readonly step: number;
  /** the t range actually covered (the line stops at the window's edge and near a singular point) */
  readonly tStart: number;
  readonly tEnd: number;
}

/**
 * The flow line through p from t = tMin to tMax (tMin ≤ 0 ≤ tMax): exact samples of the stored flow when it exists, else RK4
 * with the step FLOW_STEP (a probe). Each direction stops after the first point outside the window, or before a point within
 * SING_R of a singular point. A seed within SING_R of a singular point gives the seed alone.
 */
export function flowLine(id: VfId, p: Pt, tMin: number, tMax: number, samplesPerSide = 600): FlowLine {
  const v = VF[id];
  const exact = v.flow !== null;
  const seed: FlowSample = { t: 0, x: p[0], y: p[1] };
  if (nearSingular(id, p)) return { pts: [seed], exact, step: FLOW_STEP, tStart: 0, tEnd: 0 };
  const side = (T: number): FlowSample[] => {
    const out: FlowSample[] = [];
    if (T === 0) return out;
    const sgn = Math.sign(T);
    const h = exact ? Math.abs(T) / samplesPerSide : FLOW_STEP;
    const n = Math.ceil(Math.abs(T) / h - 1e-9);
    let q: Pt = p;
    let tPrev = 0;
    for (let i = 1; i <= n; i++) {
      const t = i === n ? T : sgn * Math.min(i * h, Math.abs(T));
      q = exact ? (v.flow as NonNullable<VfPreset['flow']>)(p[0], p[1], t) : rk4Step(id, q, t - tPrev);
      tPrev = t;
      if (!Number.isFinite(q[0]) || !Number.isFinite(q[1]) || nearSingular(id, q)) break;
      out.push({ t, x: q[0], y: q[1] });
      if (!inWindow(id, q)) break;
    }
    return out;
  };
  const fwd = side(tMax);
  const back = side(tMin);
  const pts = [...back.reverse(), seed, ...fwd];
  return { pts, exact, step: exact ? Math.max(tMax, -tMin) / samplesPerSide : FLOW_STEP, tStart: pts[0].t, tEnd: pts[pts.length - 1].t };
}

/** the default flow line through a seed: t ∈ [−span, span] */
export const flowLineOf = (id: VfId, p: Pt): FlowLine => {
  const T = VF[id].span(p[0], p[1]);
  return flowLine(id, p, -T, T);
};

/**
 * The point of a flow line at t (clamped to [tStart, tEnd]) and its velocity: the stored closed forms when exact, else the
 * linear interpolation of the RK4 samples with r′ = F(r) evaluated there.
 */
export function flowAt(id: VfId, line: FlowLine, p: Pt, t: number): { t: number; r: Pt; dr: Pt } {
  const tt = Math.max(line.tStart, Math.min(line.tEnd, t));
  const v = VF[id];
  if (v.flow && v.dflow) return { t: tt, r: v.flow(p[0], p[1], tt), dr: v.dflow(p[0], p[1], tt) };
  const s = line.pts;
  let lo = 0;
  let hi = s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid].t <= tt) lo = mid;
    else hi = mid;
  }
  const a = s[lo];
  const b = s[hi];
  const u = b.t === a.t ? 0 : (tt - a.t) / (b.t - a.t);
  const r: Pt = [a.x + u * (b.x - a.x), a.y + u * (b.y - a.y)];
  return { t: tt, r, dr: field(id, r[0], r[1]) };
}

/* ---------------------------------------------------------------- outflow and circulation */

function simpsonPeriodic(g: (a: number) => number, n = QUAD_N): number {
  const h = (2 * Math.PI) / n;
  let s = g(0) + g(2 * Math.PI);
  for (let i = 1; i < n; i++) s += (i % 2 === 1 ? 4 : 2) * g(i * h);
  return (s * h) / 3;
}

/** ∮ F·n ds on the circle of radius ρ about p (n outward): composite Simpson, n = QUAD_N. A probe. */
export function outflow(id: VfId, p: Pt, rho: number, n = QUAD_N): number {
  return simpsonPeriodic((a) => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const [P, Q] = field(id, p[0] + rho * ca, p[1] + rho * sa);
    return (P * ca + Q * sa) * rho;
  }, n);
}

/** ∮ F·T ds on the circle of radius ρ about p, counter-clockwise: composite Simpson, n = QUAD_N. A probe. */
export function circulation(id: VfId, p: Pt, rho: number, n = QUAD_N): number {
  return simpsonPeriodic((a) => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const [P, Q] = field(id, p[0] + rho * ca, p[1] + rho * sa);
    return (-P * sa + Q * ca) * rho;
  }, n);
}

/** the normal (outward) and tangential (counter-clockwise) components of F at the point of angle a on the circle */
export function circleParts(id: VfId, p: Pt, rho: number, a: number): { q: Pt; normal: number; tangential: number } {
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const q: Pt = [p[0] + rho * ca, p[1] + rho * sa];
  const [P, Q] = field(id, q[0], q[1]);
  return { q, normal: P * ca + Q * sa, tangential: -P * sa + Q * ca };
}

/** the paddle wheel's sense from curl_z: positive counter-clockwise, negative clockwise, 0 (|curl| < 1e-9) still */
export const wheelSense = (curl: number): 1 | -1 | 0 => (Math.abs(curl) < 1e-9 ? 0 : curl > 0 ? 1 : -1);
export const WHEEL_SENSE_HE: Record<'1' | '-1' | '0', string> = { '1': 'נגד כיוון השעון', '-1': 'עם כיוון השעון', '0': 'לא מסתובב' };

/* ---------------------------------------------------------------- the potential's level curves */

/** the potential's level values φ = k·levelStep that appear in the window (empty without a potential) */
export function levels(id: VfId): number[] {
  const v = VF[id];
  if (!v.potential || !v.levelStep) return [];
  const w = v.window;
  let lo = Infinity;
  let hi = -Infinity;
  const N = 60;
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const q: Pt = [w.x[0] + ((w.x[1] - w.x[0]) * i) / N, w.y[0] + ((w.y[1] - w.y[0]) * j) / N];
      if (nearSingular(id, q)) continue;
      const f = v.potential.f(q[0], q[1]);
      lo = Math.min(lo, f);
      hi = Math.max(hi, f);
    }
  }
  const out: number[] = [];
  for (let k = Math.ceil(lo / v.levelStep - 1e-9); k * v.levelStep <= hi + 1e-9; k++) out.push(Number((k * v.levelStep).toPrecision(10)));
  return out;
}
