/**
 * MODEL SPECIFICATION: parametrised surfaces r(u, v) = (x(u, v), y(u, v), z(u, v)), their grid curves, tangent vectors,
 * normal and tangent plane (lesson 11.2).
 *
 * Models:        PS, a registry of seven surfaces over a rectangle [u₀, u₁] × [v₀, v₁] of the (u, v)-plane, each with
 *                its r and the EXACT closed forms of r_u, r_v (the partials of each component, 10.2), n = r_u × r_v (the
 *                cross product of 1.4) and |n|, as functions and as tex / unicode strings:
 *                  plane     (1 + u, 1 + v, u + v)                         n = (−1, −1, 1), |n| = √3, x + y − z = 2
 *                  graph     (u, v, u² − v²)                               n = (−2u, 2v, 1)           z = x² − y²
 *                  sphere    (2 sin θ cos φ, 2 sin θ sin φ, 2 cos θ)       n = 2 sin θ · r (outward), |n| = 4 sin θ
 *                  cylinder  (2 cos θ, 2 sin θ, z)                         n = (2 cos θ, 2 sin θ, 0) (outward), |n| = 2
 *                  cone      (u cos v, u sin v, u)                         n = (−u cos v, −u sin v, u), |n| = √2 u
 *                  helicoid  (u cos v, u sin v, v)                         n = (sin v, −cos v, u), |n| = √(1 + u²)
 *                  torus     ((2 + cos u) cos v, (2 + cos u) sin v, sin u) n = −(2 + cos u)(cos u cos v, cos u sin v,
 *                                                                          sin u) (inward), |n| = 2 + cos u
 *                (the sphere with θ from the positive z-axis and φ the azimuth, the course's convention).
 * Equations:     the grid curves: v = v₀ fixed gives the u-curve u ↦ r(u, v₀), u = u₀ fixed the v-curve v ↦ r(u₀, v);
 *                r_u(u₀, v₀) is the velocity of the u-curve and r_v(u₀, v₀) of the v-curve (9.2), so both are tangent to
 *                the surface and n = r_u × r_v is perpendicular to both, a normal of the surface where n ≠ 0. The tangent
 *                plane at P = r(u₀, v₀) is n·((x, y, z) − P) = 0, i.e. n₁x + n₂y + n₃z = n·P. Where n = 0 (the sphere's
 *                poles θ = 0, π and the cone's vertex u = 0) the PARAMETRISATION degenerates there (a whole edge of the
 *                rectangle goes to one point), which says nothing about the surface: the sphere has a tangent plane at its
 *                poles, the cone has none at its vertex. |r_u × r_v| Δu Δv is the area of the parallelogram spanned by
 *                r_u Δu and r_v Δv, which the image of the small cell [u₀, u₀ + Δu] × [v₀, v₀ + Δv] is close to (a preview:
 *                surface area is chapter 13).
 * Exactness:     each preset stores, at its default point uv0, the exact values of (u₀, v₀), P, r_u, r_v, n, |n| and of
 *                d = n·P, as tex / unicode with their numbers (checked with sympy: screens/tools/ch11_paramsurf_check.py,
 *                2026-11-30). Away from uv0 a readout shows numbers rounded to 3 decimals and says "≈" when it rounded.
 * Ignored:       orientation choices beyond the order r_u × r_v; surface area (chapter 13); self-intersections (none here).
 * Valid when:    (u, v) is finite; the formulas are defined for every real (u, v) (outside the rectangle they continue
 *                the same surface, which the figure's small cell may use near an edge).
 *
 * Drives the figure PatchLab (src/sims/PatchLab.tsx).
 */

import { cross3, type Vec3 } from './vec';

export type PsId = 'plane' | 'graph' | 'sphere' | 'cylinder' | 'cone' | 'helicoid' | 'torus';
export const PS_IDS: readonly PsId[] = ['sphere', 'plane', 'graph', 'cylinder', 'cone', 'helicoid', 'torus'];
export const isPsId = (x: unknown): x is PsId => typeof x === 'string' && (PS_IDS as readonly string[]).includes(x);

export type UV = readonly [number, number];

/** a formula or a symbol as tex and as unicode text (U+2212 for minus) */
export interface Form {
  readonly tex: string;
  readonly text: string;
}

/** an exact number: its value and its exact tex / unicode */
export interface Ex extends Form {
  readonly v: number;
}
export type Ex3 = readonly [Ex, Ex, Ex];

const ex = (v: number, tex: string, text: string): Ex => ({ v, tex, text });
const exN = (v: number): Ex => ex(v, String(v), String(v).replace(/-/g, '−'));

export interface PsPreset {
  readonly id: PsId;
  /** a Hebrew name */
  readonly text: string;
  /** \vec r(u,v)=(…) in the preset's parameter names */
  readonly tex: string;
  /** the same in unicode */
  readonly formula: string;
  readonly uName: Form;
  readonly vName: Form;
  readonly r: (u: number, v: number) => Vec3;
  readonly ru: (u: number, v: number) => Vec3;
  readonly rv: (u: number, v: number) => Vec3;
  /** n = r_u × r_v, stored in closed form */
  readonly n: (u: number, v: number) => Vec3;
  /** |n| in closed form */
  readonly nLen: (u: number, v: number) => number;
  /** the components of r with the parameters replaced by the given symbols: (x, y, z) */
  readonly form: (U: Form, V: Form) => Form;
  readonly ruForm: Form;
  readonly rvForm: Form;
  readonly nForm: Form;
  /** |n| in closed form, as a formula of the parameters */
  readonly nLenForm: Form;
  readonly uRange: readonly [number, number];
  readonly vRange: readonly [number, number];
  /** the default point */
  readonly uv0: UV;
  /** the surface's equation in x, y, z, or null (helicoid, torus) */
  readonly implicit: Form | null;
  /** F(x, y, z) with F = 0 exactly on the surface (null with `implicit`) */
  readonly implicitF: ((x: number, y: number, z: number) => number) | null;
  /** where n = 0, described in Hebrew, or null */
  readonly degenerate: string | null;
  /** the distance in the (u, v)-plane from (u, v) to the nearest point of the rectangle where n = 0 (Infinity if none) */
  readonly degenerateDist: (u: number, v: number) => number;
  /** exact values at uv0 */
  readonly at0: {
    readonly uv: readonly [Ex, Ex];
    readonly r: Ex3;
    readonly ru: Ex3;
    readonly rv: Ex3;
    readonly n: Ex3;
    readonly nLen: Ex;
    /** d = n·P: the tangent plane is n₁x + n₂y + n₃z = d */
    readonly d: Ex;
  };
  /** Δu = Δv of the figure's small cell; the figure draws r_u Δu, r_v Δv and n Δu Δv (fixed per preset, printed) */
  readonly delta: number;
  /** the number of subdivisions of each parameter in the wireframe (and the parameter rectangle's grid) */
  readonly wire: { readonly nu: number; readonly nv: number };
  /** the 3D view: the point it is centred on and the radius it must show */
  /** the 3D view: the point it is centred on, the radius it must show, and the default azimuth / elevation (degrees, chosen so the default point and its normal face the viewer) */
  readonly view: { readonly center: Vec3; readonly R: number; readonly az: number; readonly el: number };
}

const S = (tex: string, text: string): Form => ({ tex, text });
export const SYM = {
  u: S('u', 'u'),
  v: S('v', 'v'),
  u0: S('u_0', 'u₀'),
  v0: S('v_0', 'v₀'),
  theta: S('\\theta', 'θ'),
  theta0: S('\\theta_0', 'θ₀'),
  phi: S('\\varphi', 'φ'),
  phi0: S('\\varphi_0', 'φ₀'),
  z: S('z', 'z'),
  z0: S('z_0', 'z₀'),
} as const;

/** the fixed-value symbol of a parameter name: u → u₀, θ → θ₀ */
export function sub0(s: Form): Form {
  return S(`${s.tex}_0`, `${s.text}₀`);
}

const vec = (a: string, b: string, c: string): string => `(${a}, ${b}, ${c})`;
const vecTex = (a: string, b: string, c: string): string => `(${a},\\ ${b},\\ ${c})`;
const F3 = (tex: [string, string, string], text: [string, string, string]): Form => S(vecTex(...tex), vec(...text));

const TAU = 2 * Math.PI;
const PI = Math.PI;
const R2 = Math.SQRT2;
const R3 = Math.sqrt(3);
const R6 = Math.sqrt(6);

const sq = (s: Form): Form => S(`${s.tex}^2`, `${s.text}²`);

export const PS: Record<PsId, PsPreset> = {
  plane: {
    id: 'plane',
    text: 'מישור',
    tex: '',
    formula: '',
    uName: SYM.u,
    vName: SYM.v,
    r: (u, v) => [1 + u, 1 + v, u + v],
    ru: () => [1, 0, 1],
    rv: () => [0, 1, 1],
    n: () => [-1, -1, 1],
    nLen: () => R3,
    form: (U, V) => F3([`1+${U.tex}`, `1+${V.tex}`, `${U.tex}+${V.tex}`], [`1 + ${U.text}`, `1 + ${V.text}`, `${U.text} + ${V.text}`]),
    ruForm: F3(['1', '0', '1'], ['1', '0', '1']),
    rvForm: F3(['0', '1', '1'], ['0', '1', '1']),
    nForm: F3(['-1', '-1', '1'], ['−1', '−1', '1']),
    nLenForm: S('\\sqrt{3}', '√3'),
    uRange: [-1.5, 1.5],
    vRange: [-1.5, 1.5],
    uv0: [0.5, 0.5],
    implicit: S('x+y-z=2', 'x + y − z = 2'),
    implicitF: (x, y, z) => x + y - z - 2,
    degenerate: null,
    degenerateDist: () => Infinity,
    at0: {
      uv: [exN(0.5), exN(0.5)],
      r: [exN(1.5), exN(1.5), exN(1)],
      ru: [exN(1), exN(0), exN(1)],
      rv: [exN(0), exN(1), exN(1)],
      n: [exN(-1), exN(-1), exN(1)],
      nLen: ex(R3, '\\sqrt{3}', '√3'),
      d: exN(-2),
    },
    delta: 1,
    wire: { nu: 6, nv: 6 },
    view: { center: [1, 1, 0], R: 3.4, az: 340, el: 30 },
  },
  graph: {
    id: 'graph',
    text: 'גרף (אוכף)',
    tex: '',
    formula: '',
    uName: SYM.u,
    vName: SYM.v,
    r: (u, v) => [u, v, u * u - v * v],
    ru: (u) => [1, 0, 2 * u],
    rv: (_u, v) => [0, 1, -2 * v],
    n: (u, v) => [-2 * u, 2 * v, 1],
    nLen: (u, v) => Math.sqrt(4 * u * u + 4 * v * v + 1),
    form: (U, V) => F3([U.tex, V.tex, `${sq(U).tex}-${sq(V).tex}`], [U.text, V.text, `${sq(U).text} − ${sq(V).text}`]),
    ruForm: F3(['1', '0', '2u'], ['1', '0', '2u']),
    rvForm: F3(['0', '1', '-2v'], ['0', '1', '−2v']),
    nForm: F3(['-2u', '2v', '1'], ['−2u', '2v', '1']),
    nLenForm: S('\\sqrt{4u^2+4v^2+1}', '√(4u² + 4v² + 1)'),
    uRange: [-1.5, 1.5],
    vRange: [-1.5, 1.5],
    uv0: [1, 0.5],
    implicit: S('z=x^2-y^2', 'z = x² − y²'),
    implicitF: (x, y, z) => z - (x * x - y * y),
    degenerate: null,
    degenerateDist: () => Infinity,
    at0: {
      uv: [exN(1), exN(0.5)],
      r: [exN(1), exN(0.5), exN(0.75)],
      ru: [exN(1), exN(0), exN(2)],
      rv: [exN(0), exN(1), exN(-1)],
      n: [exN(-2), exN(1), exN(1)],
      nLen: ex(R6, '\\sqrt{6}', '√6'),
      d: exN(-0.75),
    },
    delta: 0.5,
    wire: { nu: 10, nv: 10 },
    view: { center: [0, 0, 0], R: 3.1, az: 230, el: 25 },
  },
  sphere: {
    id: 'sphere',
    text: 'ספירה',
    tex: '',
    formula: '',
    uName: SYM.theta,
    vName: SYM.phi,
    r: (u, v) => [2 * Math.sin(u) * Math.cos(v), 2 * Math.sin(u) * Math.sin(v), 2 * Math.cos(u)],
    ru: (u, v) => [2 * Math.cos(u) * Math.cos(v), 2 * Math.cos(u) * Math.sin(v), -2 * Math.sin(u)],
    rv: (u, v) => [-2 * Math.sin(u) * Math.sin(v), 2 * Math.sin(u) * Math.cos(v), 0],
    n: (u, v) => {
      const s = Math.sin(u);
      return [4 * s * s * Math.cos(v), 4 * s * s * Math.sin(v), 4 * s * Math.cos(u)];
    },
    nLen: (u) => 4 * Math.abs(Math.sin(u)),
    form: (U, V) =>
      F3(
        [`2\\sin ${U.tex}\\cos ${V.tex}`, `2\\sin ${U.tex}\\sin ${V.tex}`, `2\\cos ${U.tex}`],
        [`2 sin ${U.text} cos ${V.text}`, `2 sin ${U.text} sin ${V.text}`, `2 cos ${U.text}`],
      ),
    ruForm: F3(['2\\cos\\theta\\cos\\varphi', '2\\cos\\theta\\sin\\varphi', '-2\\sin\\theta'], ['2 cos θ cos φ', '2 cos θ sin φ', '−2 sin θ']),
    rvForm: F3(['-2\\sin\\theta\\sin\\varphi', '2\\sin\\theta\\cos\\varphi', '0'], ['−2 sin θ sin φ', '2 sin θ cos φ', '0']),
    nForm: F3(['4\\sin^2\\theta\\cos\\varphi', '4\\sin^2\\theta\\sin\\varphi', '4\\sin\\theta\\cos\\theta'], ['4 sin²θ cos φ', '4 sin²θ sin φ', '4 sin θ cos θ']),
    nLenForm: S('4\\sin\\theta', '4 sin θ'),
    uRange: [0, PI],
    vRange: [0, TAU],
    uv0: [PI / 3, PI / 4],
    implicit: S('x^2+y^2+z^2=4', 'x² + y² + z² = 4'),
    implicitF: (x, y, z) => x * x + y * y + z * z - 4,
    degenerate: 'בשני הקטבים, θ = 0 ו-θ = π: כל הצלע של המלבן נשלחת לנקודה אחת',
    degenerateDist: (u) => Math.min(Math.abs(u), Math.abs(PI - u)),
    at0: {
      uv: [ex(PI / 3, '\\frac{\\pi}{3}', 'π/3'), ex(PI / 4, '\\frac{\\pi}{4}', 'π/4')],
      r: [ex(R6 / 2, '\\frac{\\sqrt{6}}{2}', '√6/2'), ex(R6 / 2, '\\frac{\\sqrt{6}}{2}', '√6/2'), exN(1)],
      ru: [ex(R2 / 2, '\\frac{\\sqrt{2}}{2}', '√2/2'), ex(R2 / 2, '\\frac{\\sqrt{2}}{2}', '√2/2'), ex(-R3, '-\\sqrt{3}', '−√3')],
      rv: [ex(-R6 / 2, '-\\frac{\\sqrt{6}}{2}', '−√6/2'), ex(R6 / 2, '\\frac{\\sqrt{6}}{2}', '√6/2'), exN(0)],
      n: [ex((3 * R2) / 2, '\\frac{3\\sqrt{2}}{2}', '3√2/2'), ex((3 * R2) / 2, '\\frac{3\\sqrt{2}}{2}', '3√2/2'), ex(R3, '\\sqrt{3}', '√3')],
      nLen: ex(2 * R3, '2\\sqrt{3}', '2√3'),
      d: ex(4 * R3, '4\\sqrt{3}', '4√3'),
    },
    delta: 0.5,
    wire: { nu: 8, nv: 16 },
    view: { center: [0, 0, 0], R: 3.1, az: 100, el: 20 },
  },
  cylinder: {
    id: 'cylinder',
    text: 'גליל',
    tex: '',
    formula: '',
    uName: SYM.theta,
    vName: SYM.z,
    r: (u, v) => [2 * Math.cos(u), 2 * Math.sin(u), v],
    ru: (u) => [-2 * Math.sin(u), 2 * Math.cos(u), 0],
    rv: () => [0, 0, 1],
    n: (u) => [2 * Math.cos(u), 2 * Math.sin(u), 0],
    nLen: () => 2,
    form: (U, V) => F3([`2\\cos ${U.tex}`, `2\\sin ${U.tex}`, V.tex], [`2 cos ${U.text}`, `2 sin ${U.text}`, V.text]),
    ruForm: F3(['-2\\sin\\theta', '2\\cos\\theta', '0'], ['−2 sin θ', '2 cos θ', '0']),
    rvForm: F3(['0', '0', '1'], ['0', '0', '1']),
    nForm: F3(['2\\cos\\theta', '2\\sin\\theta', '0'], ['2 cos θ', '2 sin θ', '0']),
    nLenForm: S('2', '2'),
    uRange: [0, TAU],
    vRange: [-1.5, 1.5],
    uv0: [PI / 4, 0.5],
    implicit: S('x^2+y^2=4', 'x² + y² = 4'),
    implicitF: (x, y) => x * x + y * y - 4,
    degenerate: null,
    degenerateDist: () => Infinity,
    at0: {
      uv: [ex(PI / 4, '\\frac{\\pi}{4}', 'π/4'), exN(0.5)],
      r: [ex(R2, '\\sqrt{2}', '√2'), ex(R2, '\\sqrt{2}', '√2'), exN(0.5)],
      ru: [ex(-R2, '-\\sqrt{2}', '−√2'), ex(R2, '\\sqrt{2}', '√2'), exN(0)],
      rv: [exN(0), exN(0), exN(1)],
      n: [ex(R2, '\\sqrt{2}', '√2'), ex(R2, '\\sqrt{2}', '√2'), exN(0)],
      nLen: exN(2),
      d: exN(4),
    },
    delta: 0.5,
    wire: { nu: 16, nv: 6 },
    view: { center: [0, 0, 0], R: 2.9, az: 95, el: 20 },
  },
  cone: {
    id: 'cone',
    text: 'חרוט',
    tex: '',
    formula: '',
    uName: SYM.u,
    vName: SYM.v,
    r: (u, v) => [u * Math.cos(v), u * Math.sin(v), u],
    ru: (_u, v) => [Math.cos(v), Math.sin(v), 1],
    rv: (u, v) => [-u * Math.sin(v), u * Math.cos(v), 0],
    n: (u, v) => [-u * Math.cos(v), -u * Math.sin(v), u],
    nLen: (u) => R2 * Math.abs(u),
    form: (U, V) => F3([`${U.tex}\\cos ${V.tex}`, `${U.tex}\\sin ${V.tex}`, U.tex], [`${U.text} cos ${V.text}`, `${U.text} sin ${V.text}`, U.text]),
    ruForm: F3(['\\cos v', '\\sin v', '1'], ['cos v', 'sin v', '1']),
    rvForm: F3(['-u\\sin v', 'u\\cos v', '0'], ['−u sin v', 'u cos v', '0']),
    nForm: F3(['-u\\cos v', '-u\\sin v', 'u'], ['−u cos v', '−u sin v', 'u']),
    nLenForm: S('\\sqrt{2}\\,u', '√2 u'),
    uRange: [0, 2],
    vRange: [0, TAU],
    uv0: [1, PI / 3],
    implicit: S('z=\\sqrt{x^2+y^2}', 'z = √(x² + y²)'),
    implicitF: (x, y, z) => z - Math.hypot(x, y),
    degenerate: 'בקדקוד, u = 0: כל הצלע u = 0 של המלבן נשלחת לראשית',
    degenerateDist: (u) => Math.abs(u),
    at0: {
      uv: [exN(1), ex(PI / 3, '\\frac{\\pi}{3}', 'π/3')],
      r: [exN(0.5), ex(R3 / 2, '\\frac{\\sqrt{3}}{2}', '√3/2'), exN(1)],
      ru: [exN(0.5), ex(R3 / 2, '\\frac{\\sqrt{3}}{2}', '√3/2'), exN(1)],
      rv: [ex(-R3 / 2, '-\\frac{\\sqrt{3}}{2}', '−√3/2'), exN(0.5), exN(0)],
      n: [exN(-0.5), ex(-R3 / 2, '-\\frac{\\sqrt{3}}{2}', '−√3/2'), exN(1)],
      nLen: ex(R2, '\\sqrt{2}', '√2'),
      d: exN(0),
    },
    delta: 0.5,
    wire: { nu: 6, nv: 16 },
    view: { center: [0, 0, 1], R: 2.7, az: 110, el: 25 },
  },
  helicoid: {
    id: 'helicoid',
    text: 'משטח בורגי',
    tex: '',
    formula: '',
    uName: SYM.u,
    vName: SYM.v,
    r: (u, v) => [u * Math.cos(v), u * Math.sin(v), v],
    ru: (_u, v) => [Math.cos(v), Math.sin(v), 0],
    rv: (u, v) => [-u * Math.sin(v), u * Math.cos(v), 1],
    n: (u, v) => [Math.sin(v), -Math.cos(v), u],
    nLen: (u) => Math.sqrt(1 + u * u),
    form: (U, V) => F3([`${U.tex}\\cos ${V.tex}`, `${U.tex}\\sin ${V.tex}`, V.tex], [`${U.text} cos ${V.text}`, `${U.text} sin ${V.text}`, V.text]),
    ruForm: F3(['\\cos v', '\\sin v', '0'], ['cos v', 'sin v', '0']),
    rvForm: F3(['-u\\sin v', 'u\\cos v', '1'], ['−u sin v', 'u cos v', '1']),
    nForm: F3(['\\sin v', '-\\cos v', 'u'], ['sin v', '−cos v', 'u']),
    nLenForm: S('\\sqrt{1+u^2}', '√(1 + u²)'),
    uRange: [-1.5, 1.5],
    vRange: [0, TAU],
    uv0: [0.5, PI / 4],
    implicit: null,
    implicitF: null,
    degenerate: null,
    degenerateDist: () => Infinity,
    at0: {
      uv: [exN(0.5), ex(PI / 4, '\\frac{\\pi}{4}', 'π/4')],
      r: [ex(R2 / 4, '\\frac{\\sqrt{2}}{4}', '√2/4'), ex(R2 / 4, '\\frac{\\sqrt{2}}{4}', '√2/4'), ex(PI / 4, '\\frac{\\pi}{4}', 'π/4')],
      ru: [ex(R2 / 2, '\\frac{\\sqrt{2}}{2}', '√2/2'), ex(R2 / 2, '\\frac{\\sqrt{2}}{2}', '√2/2'), exN(0)],
      rv: [ex(-R2 / 4, '-\\frac{\\sqrt{2}}{4}', '−√2/4'), ex(R2 / 4, '\\frac{\\sqrt{2}}{4}', '√2/4'), exN(1)],
      n: [ex(R2 / 2, '\\frac{\\sqrt{2}}{2}', '√2/2'), ex(-R2 / 2, '-\\frac{\\sqrt{2}}{2}', '−√2/2'), exN(0.5)],
      nLen: ex(Math.sqrt(5) / 2, '\\frac{\\sqrt{5}}{2}', '√5/2'),
      d: ex(PI / 8, '\\frac{\\pi}{8}', 'π/8'),
    },
    delta: 0.5,
    wire: { nu: 6, nv: 16 },
    view: { center: [0, 0, PI], R: 3.6, az: 35, el: 20 },
  },
  torus: {
    id: 'torus',
    text: 'טורוס',
    tex: '',
    formula: '',
    uName: SYM.u,
    vName: SYM.v,
    r: (u, v) => [(2 + Math.cos(u)) * Math.cos(v), (2 + Math.cos(u)) * Math.sin(v), Math.sin(u)],
    ru: (u, v) => [-Math.sin(u) * Math.cos(v), -Math.sin(u) * Math.sin(v), Math.cos(u)],
    rv: (u, v) => [-(2 + Math.cos(u)) * Math.sin(v), (2 + Math.cos(u)) * Math.cos(v), 0],
    n: (u, v) => {
      const k = -(2 + Math.cos(u));
      return [k * Math.cos(u) * Math.cos(v), k * Math.cos(u) * Math.sin(v), k * Math.sin(u)];
    },
    nLen: (u) => 2 + Math.cos(u),
    form: (U, V) =>
      F3(
        [`(2+\\cos ${U.tex})\\cos ${V.tex}`, `(2+\\cos ${U.tex})\\sin ${V.tex}`, `\\sin ${U.tex}`],
        [`(2 + cos ${U.text}) cos ${V.text}`, `(2 + cos ${U.text}) sin ${V.text}`, `sin ${U.text}`],
      ),
    ruForm: F3(['-\\sin u\\cos v', '-\\sin u\\sin v', '\\cos u'], ['−sin u cos v', '−sin u sin v', 'cos u']),
    rvForm: F3(['-(2+\\cos u)\\sin v', '(2+\\cos u)\\cos v', '0'], ['−(2 + cos u) sin v', '(2 + cos u) cos v', '0']),
    nForm: F3(
      ['-(2+\\cos u)\\cos u\\cos v', '-(2+\\cos u)\\cos u\\sin v', '-(2+\\cos u)\\sin u'],
      ['−(2 + cos u) cos u cos v', '−(2 + cos u) cos u sin v', '−(2 + cos u) sin u'],
    ),
    nLenForm: S('2+\\cos u', '2 + cos u'),
    uRange: [0, TAU],
    vRange: [0, TAU],
    uv0: [PI / 3, PI / 2],
    implicit: null,
    implicitF: null,
    degenerate: null,
    degenerateDist: () => Infinity,
    at0: {
      uv: [ex(PI / 3, '\\frac{\\pi}{3}', 'π/3'), ex(PI / 2, '\\frac{\\pi}{2}', 'π/2')],
      r: [exN(0), exN(2.5), ex(R3 / 2, '\\frac{\\sqrt{3}}{2}', '√3/2')],
      ru: [exN(0), ex(-R3 / 2, '-\\frac{\\sqrt{3}}{2}', '−√3/2'), exN(0.5)],
      rv: [exN(-2.5), exN(0), exN(0)],
      n: [exN(0), exN(-1.25), ex((-5 * R3) / 4, '-\\frac{5\\sqrt{3}}{4}', '−5√3/4')],
      nLen: exN(2.5),
      d: exN(-5),
    },
    delta: 0.5,
    wire: { nu: 12, nv: 20 },
    view: { center: [0, 0, 0], R: 3.2, az: 150, el: 35 },
  },
};

// fill in the full formulas r(u, v) = (…) from each preset's `form`
for (const id of Object.keys(PS) as PsId[]) {
  const p = PS[id] as { -readonly [K in keyof PsPreset]: PsPreset[K] };
  const f = p.form(p.uName, p.vName);
  p.tex = `\\vec r(${p.uName.tex},${p.vName.tex})=${f.tex}`;
  p.formula = `r(${p.uName.text}, ${p.vName.text}) = ${f.text}`;
}

/* ------------------------------------------------------------------------------------------------------------------ */

export const point = (id: PsId, u: number, v: number): Vec3 => PS[id].r(u, v);
export const tangents = (id: PsId, u: number, v: number): { ru: Vec3; rv: Vec3 } => ({ ru: PS[id].ru(u, v), rv: PS[id].rv(u, v) });
export const normal = (id: PsId, u: number, v: number): Vec3 => PS[id].n(u, v);

/** below this |n| the parametrisation is called degenerate at the point */
export const DEGENERATE_EPS = 1e-9;
export const isDegenerate = (id: PsId, u: number, v: number): boolean => PS[id].nLen(u, v) < DEGENERATE_EPS;

/** whether (u, v) is the preset's default point (where every readout value is exact) */
export const atDefault = (id: PsId, u: number, v: number): boolean => Math.abs(u - PS[id].uv0[0]) < 1e-12 && Math.abs(v - PS[id].uv0[1]) < 1e-12;

/** the u-curve through (·, v): u ↦ r(u, v) over the u-range, `samples` + 1 points */
export function uCurve(id: PsId, v: number, samples = 64): Vec3[] {
  const p = PS[id];
  const [a, b] = p.uRange;
  return Array.from({ length: samples + 1 }, (_, i) => p.r(a + ((b - a) * i) / samples, v));
}

/** the v-curve through (u, ·): v ↦ r(u, v) over the v-range */
export function vCurve(id: PsId, u: number, samples = 64): Vec3[] {
  const p = PS[id];
  const [a, b] = p.vRange;
  return Array.from({ length: samples + 1 }, (_, i) => p.r(u, a + ((b - a) * i) / samples));
}

/**
 * The wireframe: `nv` + 1 u-curves (v = v₀ + j·Δ, j = 0 … nv) and `nu` + 1 v-curves (u = u₀ + i·Δ), each a polyline of
 * `samples` + 1 points; also the parameter values of the lines, for the rectangle's grid.
 */
export function gridCurves(id: PsId, nu = PS[id].wire.nu, nv = PS[id].wire.nv, samples = 48): { uCurves: Vec3[][]; vCurves: Vec3[][]; us: number[]; vs: number[] } {
  const p = PS[id];
  const us = Array.from({ length: nu + 1 }, (_, i) => p.uRange[0] + ((p.uRange[1] - p.uRange[0]) * i) / nu);
  const vs = Array.from({ length: nv + 1 }, (_, j) => p.vRange[0] + ((p.vRange[1] - p.vRange[0]) * j) / nv);
  return { uCurves: vs.map((v) => uCurve(id, v, samples)), vCurves: us.map((u) => vCurve(id, u, samples)), us, vs };
}

/** the image of the boundary of the cell [u, u + du] × [v, v + dv], a closed polyline (4·k + 1 points) */
export function cellImage(id: PsId, u: number, v: number, du: number, dv: number, k = 12): Vec3[] {
  const r = PS[id].r;
  const out: Vec3[] = [];
  for (let i = 0; i < k; i++) out.push(r(u + (du * i) / k, v));
  for (let i = 0; i < k; i++) out.push(r(u + du, v + (dv * i) / k));
  for (let i = 0; i < k; i++) out.push(r(u + du - (du * i) / k, v + dv));
  for (let i = 0; i <= k; i++) out.push(r(u, v + dv - (dv * i) / k));
  return out;
}

/** clamp a parameter point into the rectangle */
export function clampUV(id: PsId, uv: UV): [number, number] {
  const p = PS[id];
  return [Math.min(p.uRange[1], Math.max(p.uRange[0], uv[0])), Math.min(p.vRange[1], Math.max(p.vRange[0], uv[1]))];
}

/** the learner's input: snapped to the 0.05 grid, then clamped into the rectangle (an end of the range is reachable) */
export const UV_STEP = 0.05;
export function snapUV(id: PsId, uv: UV): [number, number] {
  const snap = (x: number) => Number((Math.round(x / UV_STEP) * UV_STEP).toFixed(10));
  return clampUV(id, [snap(uv[0]), snap(uv[1])]);
}

/* ---------------------------------------------------------------------------------------------- formatting, planes */

/** a number for a readout: at most 3 decimals, U+2212 for minus, never "−0" */
export function dec(x: number): string {
  if (Math.abs(x) < 5e-4) return '0';
  return String(Number(x.toFixed(3))).replace(/-/g, '−');
}
/** whether 3 decimals show x exactly (up to rounding noise) */
export const decExact = (x: number): boolean => Math.abs(Number(x.toFixed(3)) - x) < 1e-9;

/** a vector for a readout: exact at the default point, else 3 decimals (exact says whether no component was rounded) */
export function vecText(xs: Vec3, exact?: Ex3): { text: string; tex: string; exact: boolean } {
  if (exact) return { text: vec(exact[0].text, exact[1].text, exact[2].text), tex: vecTex(exact[0].tex, exact[1].tex, exact[2].tex), exact: true };
  const d = xs.map(dec) as [string, string, string];
  return { text: vec(...d), tex: vecTex(...(d.map((s) => s.replace(/−/g, '-')) as [string, string, string])), exact: xs.every(decExact) };
}

const VARS = ['x', 'y', 'z'] as const;

/** a₁x + a₂y + a₃z = d from coefficient strings (signed, '-' or '−' leading) and values; zeros dropped, ±1 omitted */
function planeString(coef: readonly { v: number; s: string }[], d: string, tex: boolean, rel: string): string {
  let out = '';
  coef.forEach((c, i) => {
    if (Math.abs(c.v) < 1e-12) return;
    const neg = c.v < 0;
    let mag = c.s.replace(/^[-−]/, '');
    if (Math.abs(Math.abs(c.v) - 1) < 1e-12) mag = '';
    else if (!tex && /[/]/.test(mag)) mag = `(${mag})`;
    else if (!tex && /[√π]/.test(mag)) mag = `${mag} `;
    const body = `${mag}${VARS[i]}`;
    if (tex) out += out === '' ? `${neg ? '-' : ''}${body}` : `${neg ? '-' : '+'}${body}`;
    else out += out === '' ? `${neg ? '−' : ''}${body}` : ` ${neg ? '−' : '+'} ${body}`;
  });
  return tex ? `${out}${rel}${d}` : `${out} ${rel} ${d}`;
}

export interface TangentPlane {
  /** n₁x + n₂y + n₃z = d */
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly tex: string;
  readonly text: string;
  /** true at the default point (exact forms) or when 3 decimals show every number exactly */
  readonly exact: boolean;
}

/**
 * The tangent plane n·((x, y, z) − r₀) = 0 at r₀ = r(u, v) as n₁x + n₂y + n₃z = n·r₀, or null where n = 0. At the preset's
 * default point the coefficients are the stored exact forms; elsewhere they are rounded to 3 decimals and the relation
 * is written "≈" when anything was rounded.
 */
export function tangentPlane(id: PsId, u: number, v: number): TangentPlane | null {
  const p = PS[id];
  if (isDegenerate(id, u, v)) return null;
  const n = p.n(u, v);
  const r0 = p.r(u, v);
  const d = n[0] * r0[0] + n[1] * r0[1] + n[2] * r0[2];
  if (atDefault(id, u, v)) {
    const a = p.at0;
    const tc = a.n.map((e) => ({ v: e.v, s: e.tex }));
    const xc = a.n.map((e) => ({ v: e.v, s: e.text }));
    return { a: n[0], b: n[1], c: n[2], d, tex: planeString(tc, a.d.tex, true, '='), text: planeString(xc, a.d.text, false, '='), exact: true };
  }
  const nums = [n[0], n[1], n[2], d];
  const exact = nums.every(decExact);
  const cs = [n[0], n[1], n[2]].map((x) => ({ v: Number(x.toFixed(3)), s: dec(x) }));
  const dd = dec(d);
  return {
    a: n[0],
    b: n[1],
    c: n[2],
    d,
    tex: planeString(cs.map((c) => ({ v: c.v, s: c.s.replace(/−/g, '-') })), dd.replace(/−/g, '-'), true, exact ? '=' : '\\approx'),
    text: planeString(cs, dd, false, exact ? '=' : '≈'),
    exact,
  };
}

/** the tex of the tangent plane at r(u, v) (see tangentPlane), or null where n = 0 */
export const tangentPlaneTex = (id: PsId, u: number, v: number): string | null => tangentPlane(id, u, v)?.tex ?? null;

/** the u-curve (v fixed at v₀) and the v-curve (u fixed at u₀) as formulas of the preset's parameter names */
export function curveForms(id: PsId): { uCurve: Form; vCurve: Form } {
  const p = PS[id];
  const U0 = sub0(p.uName);
  const V0 = sub0(p.vName);
  const fu = p.form(p.uName, V0);
  const fv = p.form(U0, p.vName);
  return {
    uCurve: S(`\\vec r(${p.uName.tex},${V0.tex})=${fu.tex}`, `r(${p.uName.text}, ${V0.text}) = ${fu.text}`),
    vCurve: S(`\\vec r(${U0.tex},${p.vName.tex})=${fv.tex}`, `r(${U0.text}, ${p.vName.text}) = ${fv.text}`),
  };
}

/** n computed from the stored r_u and r_v (for tests: the stored n must equal it) */
export const crossOfTangents = (id: PsId, u: number, v: number): Vec3 => cross3(PS[id].ru(u, v), PS[id].rv(u, v));
