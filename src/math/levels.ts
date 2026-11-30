/**
 * MODEL SPECIFICATION
 *
 * System:        Functions of two variables f(x, y) seen four ways (lesson 10.1, the core of MapLab):
 *                (GR) graph presets: the level set f = c drawn as a contour map and lifted onto the graph, and the
 *                sections x = x0, y = y0 as one-variable functions; (DM) domain presets: the natural domain of a formula
 *                as a list of conditions, with its boundary (included or excluded) and a membership test that names the
 *                first condition that fails; (LM) limit presets at (0, 0): f along a line y = m x and along a parabola
 *                y = k x², with the exact limit along each path, the limit of f when it exists and, where it does, a bound
 *                by r = √(x² + y²). Evaluated in IEEE double precision. A pure-geometry model: no units.
 * Dynamics:      none.
 * Boundary:      every closed form is STORED: f, the level set of every GR preset (an ellipse, a circle, a hyperbola or a
 *                line, parametrised exactly: `levelSet` never traces numerically), the section formulas (as tex and
 *                text), the domain conditions and boundaries, the path limits and the bounds. The tests check them against
 *                f itself (identities) and against f at x = 10⁻⁵ (analytic limits). The presets' closed forms were
 *                checked with sympy on 2026-11-30 (the limits along y = m x and y = k x² of the four LM presets).
 * Ignored:       a three-variable function (named in the lesson, not drawn); rigour: a limit "along every path" is never
 *                proved by this module, only the paths a figure shows are computed.
 * Valid when:    (x, y) in the preset's window; c in the preset's cRange for `levelSet` to stay inside the window (the
 *                parametrisations are exact on the symmetric windows of the registry; the saddle's and the plane's pieces are
 *                cut to the window exactly, at the boundary points of the curve itself).
 * Failure modes: a level set that is a single point comes back as one polyline with ONE point; an empty level set as [].
 *                `alongPath` returns NaN at x = 0 (the origin is not in the domain of the LM presets: the hole of the
 *                figure). `inDomain` compares with exact arithmetic: a boundary point such as (√2, √2) of x² + y² ≤ 4 may
 *                land on either side by rounding, which is why the figure snaps the learner's point to a grid.
 */

export type Vec2 = [number, number];
/** x0, x1, y0, y1 */
export type Win = [number, number, number, number];
export interface Eq {
  tex: string;
  /** the same in unicode, for a readout */
  text: string;
}

const TOL = 1e-9;

/** a short decimal for tex: at most 6 significant digits, no trailing zeros, never "-0" */
export function numTex(x: number): string {
  if (Math.abs(x) < 1e-12) return '0';
  return String(Number(x.toPrecision(6)));
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

/** The unicode text of a short tex string (the subset this chapter's presets use): powers, sqrt, frac, ≤ ≥ ≠ ≈, π, ln, minus U+2212. */
export function texToText(tex: string): string {
  // a fraction part needs brackets only when a + or − stands outside every bracket
  const wrap = (a: string) => {
    let depth = 0;
    for (let i = 0; i < a.length; i++) {
      const ch = a[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (depth === 0 && i > 0 && (ch === '+' || ch === '-')) return `(${a})`;
    }
    return a;
  };
  let s = tex;
  s = s.replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
  s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => `${wrap(a)}/${wrap(b)}`);
  s = s.replace(/\\(ln|sin|cos|arcsin)(?![a-z])/g, '$1').replace(/\\pi/g, 'π').replace(/\\cdot/g, '·');
  s = s.replace(/\\le(?![a-z])/g, '≤').replace(/\\ge(?![a-z])/g, '≥').replace(/\\ne(?![a-z])/g, '≠').replace(/\\approx/g, '≈');
  s = s.replace(/\^\{([^{}]*)\}/g, (_m, a: string) => (/^[0-9-]+$/.test(a) ? [...a].map((c) => SUP[c]).join('') : /^[A-Za-z]$/.test(a) ? `^${a}` : `^(${a})`));
  s = s.replace(/\^([0-9])/g, (_m, a: string) => SUP[a]);
  s = s.replace(/-/g, '−');
  s = s.replace(/\s*(=|≤|≥|≠|≈|<|>)\s*/g, ' $1 ');
  s = s.replace(/(?<=[\w)\u00b2\u00b3\u00b9\u2070-\u2079])([+−])(?=[\w(√.])/g, ' $1 ');
  return s.trim();
}

/** a sum of monomials as tex: coefficients 0 dropped, ±1 omitted before a monomial; monomial '' is the constant */
export function polyTex(terms: readonly (readonly [number, string])[]): string {
  let out = '';
  for (const [c, m] of terms) {
    if (Math.abs(c) < 1e-12) continue;
    const a = Math.abs(c);
    const body = (a === 1 && m !== '' ? '' : numTex(a)) + m;
    out += out === '' ? (c < 0 ? '-' : '') + body : (c < 0 ? '-' : '+') + body;
  }
  return out || '0';
}

const eq = (tex: string): Eq => ({ tex, text: texToText(tex) });

/* ------------------------------------------------------------------------------------------------------------------ */
/* GR: graph presets                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

export type GrId = 'bowl' | 'paraboloid' | 'cone' | 'saddle' | 'plane' | 'bump';

export interface GraphPreset {
  id: GrId;
  /** f(x, y), tex */
  tex: string;
  /** the Hebrew name */
  text: string;
  f: (x: number, y: number) => number;
  /** x0, x1, y0, y1 (symmetric about 0) */
  window: Win;
  /** the z range the 3D view shows; contains 0 and the whole of cRange */
  zWindow: [number, number];
  /** the values of c drawn on the contour map */
  levels: number[];
  /** the c slider's range, its step and the starting value */
  cRange: [number, number];
  cStep: number;
  c0: number;
  /** the level set's equation in tex and unicode, simplified, with the empty and point cases */
  levelEq: (c: number) => Eq;
  levelTex: (c: number) => string;
  /** the kind of set in Hebrew: אליפסה, מעגל, נקודה, קבוצה ריקה, שני ישרים, היפרבולה, ישר */
  levelKind: (c: number) => string;
  /** the polylines of the level set f = c (a point: one polyline of one point; empty: []) */
  levelSet: (c: number) => Vec2[][];
  /** the section's equation: axis 'y' = the section y = at (z as a function of x), axis 'x' = the section x = at */
  sectionEq: (axis: 'x' | 'y', at: number) => Eq;
}

const TAU = 2 * Math.PI;
const N_CURVE = 240;
const EMPTY = 'קבוצה ריקה';

/** a closed curve (cx + a cos θ, cy + b sin θ), the last point equal to the first */
function ellipse(a: number, b: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= N_CURVE; i++) {
    const th = (TAU * i) / N_CURVE;
    out.push([a * Math.cos(th), b * Math.sin(th)]);
  }
  out[N_CURVE] = [out[0][0], out[0][1]];
  return out;
}

/** the part of the line a·x + b·y = d inside the window, as one segment (exact endpoints on the line), or [] */
export function lineIn(a: number, b: number, d: number, w: Win): Vec2[][] {
  const n = Math.hypot(a, b);
  const p0: Vec2 = [(a * d) / (n * n), (b * d) / (n * n)];
  const dir: Vec2 = [-b / n, a / n];
  let lo = -Infinity;
  let hi = Infinity;
  const clip = (p: number, v: number, min: number, max: number) => {
    if (Math.abs(v) < 1e-15) return p >= min - 1e-12 && p <= max + 1e-12;
    const s1 = (min - p) / v;
    const s2 = (max - p) / v;
    lo = Math.max(lo, Math.min(s1, s2));
    hi = Math.min(hi, Math.max(s1, s2));
    return true;
  };
  if (!clip(p0[0], dir[0], w[0], w[1]) || !clip(p0[1], dir[1], w[2], w[3]) || lo > hi) return [];
  const pts: Vec2[] = [];
  const m = 40;
  for (let i = 0; i <= m; i++) {
    const s = lo + ((hi - lo) * i) / m;
    pts.push([p0[0] + s * dir[0], p0[1] + s * dir[1]]);
  }
  return [pts];
}

function samples(lo: number, hi: number, n = 200): number[] {
  return Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
}

const WIN3: Win = [-3, 3, -3, 3];

export const GR: Record<GrId, GraphPreset> = {
  bowl: {
    id: 'bowl',
    tex: '10-x^2-4y^2',
    text: 'גבעה (הדוגמה מסיכומי ההרצאות)',
    f: (x, y) => 10 - x * x - 4 * y * y,
    window: [-4, 4, -4, 4],
    zWindow: [-2, 13],
    levels: [-2, 0, 2, 4, 6, 8, 10],
    cRange: [-2, 12],
    cStep: 0.5,
    c0: 4,
    levelEq: (c) => eq(`x^2+4y^2=${numTex(10 - c)}`),
    levelTex: (c) => GR.bowl.levelEq(c).tex,
    levelKind: (c) => (c < 10 - TOL ? 'אליפסה' : c <= 10 + TOL ? 'נקודה' : EMPTY),
    levelSet: (c) => {
      if (c > 10 + TOL) return [];
      if (c >= 10 - TOL) return [[[0, 0]]];
      const a = Math.sqrt(10 - c);
      return [ellipse(a, a / 2)];
    },
    sectionEq: (axis, at) => eq(axis === 'y' ? `z=${polyTex([[10 - 4 * at * at, ''], [-1, 'x^2']])}` : `z=${polyTex([[10 - at * at, ''], [-4, 'y^2']])}`),
  },
  paraboloid: {
    id: 'paraboloid',
    tex: 'x^2+y^2',
    text: 'פרבולואיד',
    f: (x, y) => x * x + y * y,
    window: WIN3,
    zWindow: [-1, 10],
    levels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    cRange: [-1, 9],
    cStep: 0.25,
    c0: 4,
    levelEq: (c) => eq(`x^2+y^2=${numTex(c)}`),
    levelTex: (c) => GR.paraboloid.levelEq(c).tex,
    levelKind: (c) => (c > TOL ? 'מעגל' : c >= -TOL ? 'נקודה' : EMPTY),
    levelSet: (c) => (c < -TOL ? [] : c <= TOL ? [[[0, 0]]] : [ellipse(Math.sqrt(c), Math.sqrt(c))]),
    sectionEq: (axis, at) => eq(axis === 'y' ? `z=${polyTex([[1, 'x^2'], [at * at, '']])}` : `z=${polyTex([[at * at, ''], [1, 'y^2']])}`),
  },
  cone: {
    id: 'cone',
    tex: '\\sqrt{x^2+y^2}',
    text: 'חרוט',
    f: (x, y) => Math.hypot(x, y),
    window: WIN3,
    zWindow: [-0.5, 3.5],
    levels: [0.5, 1, 1.5, 2, 2.5, 3],
    cRange: [-0.5, 3],
    cStep: 0.25,
    c0: 1.5,
    levelEq: (c) => eq(`\\sqrt{x^2+y^2}=${numTex(c)}`),
    levelTex: (c) => GR.cone.levelEq(c).tex,
    levelKind: (c) => (c > TOL ? 'מעגל' : c >= -TOL ? 'נקודה' : EMPTY),
    levelSet: (c) => (c < -TOL ? [] : c <= TOL ? [[[0, 0]]] : [ellipse(c, c)]),
    sectionEq: (_axis, at) => eq(Math.abs(at) < 1e-12 ? `z=|${_axis === 'y' ? 'x' : 'y'}|` : `z=\\sqrt{${_axis === 'y' ? 'x' : 'y'}^2+${numTex(at * at)}}`),
  },
  saddle: {
    id: 'saddle',
    tex: 'x^2-y^2',
    text: 'אוכף',
    f: (x, y) => x * x - y * y,
    window: WIN3,
    zWindow: [-9, 9],
    levels: [-8, -6, -4, -2, 0, 2, 4, 6, 8],
    cRange: [-8, 8],
    cStep: 0.5,
    c0: 2,
    levelEq: (c) => (Math.abs(c) < TOL ? eq('(x-y)(x+y)=0') : eq(`x^2-y^2=${numTex(c)}`)),
    levelTex: (c) => GR.saddle.levelEq(c).tex,
    levelKind: (c) => (Math.abs(c) < TOL ? 'שני ישרים' : 'היפרבולה'),
    levelSet: (c) => {
      if (Math.abs(c) < TOL) {
        return [
          [[-3, -3], [3, 3]],
          [[-3, 3], [3, -3]],
        ];
      }
      if (c > 0) {
        // x = ±√(c + y²), |x| ≤ 3: y² ≤ 9 − c
        const Y = Math.sqrt(9 - c);
        const ys = samples(-Y, Y);
        return [ys.map((y): Vec2 => [Math.sqrt(c + y * y), y]), ys.map((y): Vec2 => [-Math.sqrt(c + y * y), y])];
      }
      // y = ±√(x² − c), |y| ≤ 3: x² ≤ 9 + c
      const X = Math.sqrt(9 + c);
      const xs = samples(-X, X);
      return [xs.map((x): Vec2 => [x, Math.sqrt(x * x - c)]), xs.map((x): Vec2 => [x, -Math.sqrt(x * x - c)])];
    },
    sectionEq: (axis, at) => eq(axis === 'y' ? `z=${polyTex([[1, 'x^2'], [-at * at, '']])}` : `z=${polyTex([[at * at, ''], [-1, 'y^2']])}`),
  },
  plane: {
    id: 'plane',
    tex: '6-2x-3y',
    text: 'מישור',
    f: (x, y) => 6 - 2 * x - 3 * y,
    window: WIN3,
    zWindow: [-15, 21],
    levels: [-9, -6, -3, 0, 3, 6, 9, 12, 15, 18],
    cRange: [-9, 18],
    cStep: 0.5,
    c0: 3,
    levelEq: (c) => eq(`2x+3y=${numTex(6 - c)}`),
    levelTex: (c) => GR.plane.levelEq(c).tex,
    levelKind: () => 'ישר',
    levelSet: (c) => lineIn(2, 3, 6 - c, WIN3),
    sectionEq: (axis, at) => eq(axis === 'y' ? `z=${polyTex([[6 - 3 * at, ''], [-2, 'x']])}` : `z=${polyTex([[6 - 2 * at, ''], [-3, 'y']])}`),
  },
  bump: {
    id: 'bump',
    tex: '4e^{-(x^2+y^2)}',
    text: 'פעמון',
    f: (x, y) => 4 * Math.exp(-(x * x + y * y)),
    window: [-2.5, 2.5, -2.5, 2.5],
    zWindow: [-0.5, 4.5],
    levels: [0.25, 0.5, 1, 2, 3, 3.5, 3.9],
    cRange: [0.05, 4.5],
    cStep: 0.05,
    c0: 1,
    levelEq: (c) => {
      if (c <= 0) return eq(`x^2+y^2=${numTex(c)}`);
      if (Math.abs(c - 4) < TOL) return eq('x^2+y^2=0');
      return eq(`x^2+y^2=\\ln(4/${numTex(c)})\\approx ${numTex(Math.log(4 / c))}`);
    },
    levelTex: (c) => GR.bump.levelEq(c).tex,
    levelKind: (c) => (c <= 0 || c > 4 + TOL ? EMPTY : c >= 4 - TOL ? 'נקודה' : 'מעגל'),
    levelSet: (c) => {
      if (c <= 0 || c > 4 + TOL) return [];
      if (c >= 4 - TOL) return [[[0, 0]]];
      const r = Math.sqrt(Math.log(4 / c));
      return [ellipse(r, r)];
    },
    sectionEq: (axis, at) => eq(Math.abs(at) < 1e-12 ? `z=4e^{-${axis === 'y' ? 'x' : 'y'}^2}` : `z=4e^{-${axis === 'y' ? 'x' : 'y'}^2-${numTex(at * at)}}`),
  },
};

export const GR_IDS: GrId[] = ['bowl', 'paraboloid', 'cone', 'saddle', 'plane', 'bump'];
export const isGrId = (s: unknown): s is GrId => typeof s === 'string' && s in GR;

/** The polylines of the level set f = c of a GR preset (exact; [] when empty; one point when the set is a point). */
export const levelSet = (id: GrId, c: number): Vec2[][] => GR[id].levelSet(c);

/** The section as a one-variable function: axis 'y' gives x ↦ f(x, c) (the section y = c), axis 'x' gives y ↦ f(c, y). */
export function section(id: GrId, axis: 'x' | 'y', c: number): (u: number) => number {
  const f = GR[id].f;
  return axis === 'y' ? (u) => f(u, c) : (u) => f(c, u);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* DM: domains                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

export type DmId = 'disk' | 'lnparab' | 'lnxy' | 'ring' | 'quot' | 'strip';

export type BoundaryCurve =
  | { kind: 'circle'; r: number }
  | { kind: 'parabola' }
  | { kind: 'line'; a: number; b: number; d: number };

export interface Condition {
  tex: string;
  text: string;
  holds: (x: number, y: number) => boolean;
}

export interface Boundary {
  curve: BoundaryCurve;
  /** the points of the boundary belong to the domain (solid) or not (dashed) */
  included: boolean;
  /** exact points on the curve (for the tests) */
  samples: Vec2[];
}

export interface DomainPreset {
  id: DmId;
  tex: string;
  /** f in unicode for a select */
  plain: string;
  f: (x: number, y: number) => number;
  conditions: Condition[];
  boundary: Boundary[];
  /** the domain in Hebrew words */
  text: string;
  window: Win;
  /** the starting point of the test point (inside) */
  p0: Vec2;
  /** the area, exact (tex) and numeric, or null when it is not finite or not asked */
  area: { tex: string; value: number } | null;
}

const cond = (tex: string, holds: (x: number, y: number) => boolean): Condition => ({ tex, text: texToText(tex), holds });
const dm = (p: Omit<DomainPreset, 'plain'>): DomainPreset => ({ ...p, plain: texToText(p.tex) });

export const DM: Record<DmId, DomainPreset> = {
  disk: dm({
    id: 'disk',
    tex: '\\sqrt{4-x^2-y^2}',
    f: (x, y) => Math.sqrt(4 - x * x - y * y),
    conditions: [cond('x^2+y^2\\le 4', (x, y) => x * x + y * y <= 4)],
    boundary: [{ curve: { kind: 'circle', r: 2 }, included: true, samples: [[2, 0], [0, 2], [-2, 0], [0, -2]] }],
    text: 'העיגול הסגור שרדיוסו 2 סביב הראשית',
    window: [-3, 3, -3, 3],
    p0: [0.5, 1],
    area: { tex: '4\\pi', value: 4 * Math.PI },
  }),
  lnparab: dm({
    id: 'lnparab',
    tex: '\\ln(y-x^2)',
    f: (x, y) => Math.log(y - x * x),
    conditions: [cond('y>x^2', (x, y) => y > x * x)],
    boundary: [{ curve: { kind: 'parabola' }, included: false, samples: [[0, 0], [1, 1], [-1, 1], [2, 4]] }],
    text: 'כל מה שמעל הפרבולה y = x², בלי הפרבולה עצמה',
    window: [-3, 3, -1.5, 4.5],
    p0: [0, 2],
    area: null,
  }),
  lnxy: dm({
    id: 'lnxy',
    tex: '\\ln(xy)',
    f: (x, y) => Math.log(x * y),
    conditions: [cond('xy>0', (x, y) => x * y > 0)],
    boundary: [
      { curve: { kind: 'line', a: 1, b: 0, d: 0 }, included: false, samples: [[0, 1], [0, -1], [0, 2]] },
      { curve: { kind: 'line', a: 0, b: 1, d: 0 }, included: false, samples: [[1, 0], [-1, 0], [2, 0]] },
    ],
    text: 'הרביע הראשון והשלישי, בלי הצירים',
    window: [-3, 3, -3, 3],
    p0: [1, 1],
    area: null,
  }),
  ring: dm({
    id: 'ring',
    tex: '\\sqrt{9-x^2-y^2}+\\sqrt{x^2+y^2-4}',
    f: (x, y) => Math.sqrt(9 - x * x - y * y) + Math.sqrt(x * x + y * y - 4),
    conditions: [cond('x^2+y^2\\le 9', (x, y) => x * x + y * y <= 9), cond('x^2+y^2\\ge 4', (x, y) => x * x + y * y >= 4)],
    boundary: [
      { curve: { kind: 'circle', r: 3 }, included: true, samples: [[3, 0], [0, 3], [-3, 0], [0, -3]] },
      { curve: { kind: 'circle', r: 2 }, included: true, samples: [[2, 0], [0, 2], [-2, 0], [0, -2]] },
    ],
    text: 'הטבעת הסגורה בין המעגל שרדיוסו 2 למעגל שרדיוסו 3',
    window: [-4, 4, -4, 4],
    p0: [2.5, 0],
    area: { tex: '5\\pi', value: 5 * Math.PI },
  }),
  quot: dm({
    id: 'quot',
    tex: '\\frac{\\sqrt{4-x^2-y^2}}{y-x}',
    f: (x, y) => Math.sqrt(4 - x * x - y * y) / (y - x),
    conditions: [cond('x^2+y^2\\le 4', (x, y) => x * x + y * y <= 4), cond('y\\ne x', (x, y) => y !== x)],
    boundary: [
      { curve: { kind: 'circle', r: 2 }, included: true, samples: [[2, 0], [0, 2], [-2, 0], [0, -2]] },
      { curve: { kind: 'line', a: -1, b: 1, d: 0 }, included: false, samples: [[0, 0], [1, 1], [-1, -1], [0.5, 0.5]] },
    ],
    text: 'העיגול הסגור שרדיוסו 2, בלי הקו y = x',
    window: [-3, 3, -3, 3],
    p0: [0.5, 1],
    area: { tex: '4\\pi', value: 4 * Math.PI },
  }),
  strip: dm({
    id: 'strip',
    tex: '\\arcsin(x+y)',
    f: (x, y) => Math.asin(x + y),
    conditions: [cond('x+y\\ge -1', (x, y) => x + y >= -1), cond('x+y\\le 1', (x, y) => x + y <= 1)],
    boundary: [
      { curve: { kind: 'line', a: 1, b: 1, d: 1 }, included: true, samples: [[1, 0], [0, 1], [0.5, 0.5], [2, -1]] },
      { curve: { kind: 'line', a: 1, b: 1, d: -1 }, included: true, samples: [[-1, 0], [0, -1], [-0.5, -0.5], [-2, 1]] },
    ],
    text: 'הרצועה הסגורה בין הישרים x + y = −1 ו-x + y = 1',
    window: [-3, 3, -3, 3],
    p0: [0.5, 0.2],
    area: null,
  }),
};

export const DM_IDS: DmId[] = ['disk', 'lnparab', 'lnxy', 'ring', 'quot', 'strip'];
export const isDmId = (s: unknown): s is DmId => typeof s === 'string' && s in DM;

/** Is (x, y) in the domain of the preset? `failing` is the index of the first condition that fails (null when inside). */
export function inDomain(id: DmId, x: number, y: number): { inside: boolean; failing: number | null } {
  const cs = DM[id].conditions;
  for (let i = 0; i < cs.length; i++) if (!cs[i].holds(x, y)) return { inside: false, failing: i };
  return { inside: true, failing: null };
}

/** The distance from (x, y) to the preset's boundary curves (a probe: the parabola's by the first-order formula |y − x²|/√(1 + 4x²)). */
export function boundaryDistance(id: DmId, x: number, y: number): number {
  let best = Infinity;
  for (const b of DM[id].boundary) {
    const c = b.curve;
    const d = c.kind === 'circle' ? Math.abs(Math.hypot(x, y) - c.r) : c.kind === 'parabola' ? Math.abs(y - x * x) / Math.sqrt(1 + 4 * x * x) : Math.abs(c.a * x + c.b * y - c.d) / Math.hypot(c.a, c.b);
    best = Math.min(best, d);
  }
  return best;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* LM: limits at the origin                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

export type LmId = 'xy2' | 'parab' | 'xysqrt' | 'sinc';
export type PathKind = 'line' | 'parab';

export interface PathLimit {
  /** the limit along the path as a formula in the parameter (m or k), tex and unicode */
  tex: string;
  text: string;
  /** its value for the parameter given */
  value: number;
}

export interface LimitPreset {
  id: LmId;
  tex: string;
  plain: string;
  f: (x: number, y: number) => number;
  alongLine: (m: number) => PathLimit;
  alongParab: (k: number) => PathLimit;
  /** the limit as (x, y) → (0, 0) by every path, or null when it does not exist */
  limit: number | null;
  limitTex: string;
  /** the bound by r = √(x² + y²) that proves the limit, tex, or null */
  bound: string | null;
  /** the contour step of the map near the origin (the levels are (k + ½)·step) */
  step: number;
  /** the Hebrew name */
  text: string;
}

const pl = (tex: string, value: number): PathLimit => ({ tex, text: texToText(tex), value });
const lm = (p: Omit<LimitPreset, 'plain'>): LimitPreset => ({ ...p, plain: texToText(p.tex) });

export const LM: Record<LmId, LimitPreset> = {
  xy2: lm({
    id: 'xy2',
    tex: '\\frac{xy}{x^2+y^2}',
    f: (x, y) => (x * y) / (x * x + y * y),
    alongLine: (m) => pl('\\frac{m}{1+m^2}', m / (1 + m * m)),
    alongParab: () => pl('0', 0),
    limit: null,
    limitTex: '\\text{none}',
    bound: null,
    step: 0.1,
    text: 'xy/(x² + y²)',
  }),
  parab: lm({
    id: 'parab',
    tex: '\\frac{x^2y}{x^4+y^2}',
    f: (x, y) => (x * x * y) / (x ** 4 + y * y),
    alongLine: () => pl('0', 0),
    alongParab: (k) => pl('\\frac{k}{1+k^2}', k / (1 + k * k)),
    limit: null,
    limitTex: '\\text{none}',
    bound: null,
    step: 0.1,
    text: 'x²y/(x⁴ + y²)',
  }),
  xysqrt: lm({
    id: 'xysqrt',
    tex: '\\frac{xy}{\\sqrt{x^2+y^2}}',
    f: (x, y) => (x * y) / Math.hypot(x, y),
    alongLine: () => pl('0', 0),
    alongParab: () => pl('0', 0),
    limit: 0,
    limitTex: '0',
    bound: '|f|\\le \\frac{r}{2}',
    step: 0.1,
    text: 'xy/√(x² + y²)',
  }),
  sinc: lm({
    id: 'sinc',
    tex: '\\frac{\\sin(x^2+y^2)}{x^2+y^2}',
    f: (x, y) => {
      const s = x * x + y * y;
      return Math.sin(s) / s;
    },
    alongLine: () => pl('1', 1),
    alongParab: () => pl('1', 1),
    limit: 1,
    limitTex: '1',
    bound: '|f-1|\\le \\frac{r^4}{6}',
    step: 0.05,
    text: 'sin(x² + y²)/(x² + y²)',
  }),
};

export const LM_IDS: LmId[] = ['xy2', 'parab', 'xysqrt', 'sinc'];
export const isLmId = (s: unknown): s is LmId => typeof s === 'string' && s in LM;

/** f along the path y = param·x (line) or y = param·x² (parab) at x; NaN at x = 0 (the origin is not in the domain). */
export function alongPath(id: LmId, path: PathKind, param: number, x: number): number {
  if (x === 0) return NaN;
  const y = path === 'line' ? param * x : param * x * x;
  return LM[id].f(x, y);
}

/** the limit along the chosen path */
export const pathLimit = (id: LmId, path: PathKind, param: number): PathLimit => (path === 'line' ? LM[id].alongLine(param) : LM[id].alongParab(param));
