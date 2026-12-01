/**
 * MODEL SPECIFICATION: surface area, scalar surface integrals ∬_S f dS, and flux of a vector field ∬_S F·n̂ dS
 * over parametrised surfaces r(u, v) (chapter 13, lessons 13.1–13.2).
 *
 * Models:
 *   1. SI_SURF (mode 'area', lesson 13.1): five parametrised surfaces r(u, v) over [u₀, u₁] × [v₀, v₁], each with
 *      exact closed forms of r, r_u, r_v, n = r_u × r_v, |n|, and shadow projection (when the surface is a graph
 *      over a domain in the xy-plane):
 *        tilted      (u, v, u) on [0, 1]²                               |n| = √2        (z = x, shadow area 1)
 *        hemisphere  (2 sin θ cos φ, 2 sin θ sin φ, 2 cos θ)            |n| = 4 sin θ   (R = 2, θ ∈ [0, π/2])
 *        cone        (u cos v, u sin v, 2u), u ∈ [0, 1], v ∈ [0, 2π]    |n| = √5 u      (z = 2√(x² + y²), shadow π)
 *        cylinder    (cos θ, sin θ, z), θ ∈ [0, 2π], z ∈ [0, 2]         |n| = 1         (x² + y² = 1, h = 2)
 *        paraboloid  (u cos v, u sin v, u²/2), u ∈ [0, 2], v ∈ [0, 2π]  |n| = u√(1+u²)  (z = (x² + y²)/2, shadow 4π)
 *      Combined with three scalar integrands SI_FN:
 *        one (f = 1: surface area), z (f = z), z2 (f = z²).
 *      Every (surface, integrand) pair stores its exact integral value (number + unicode + tex), verified with sympy
 *      (screens/tools/ch13_presets.py, 2026-12-01).
 *
 *   2. FLUX_PRESETS (mode 'flux', lesson 13.2): six oriented surface + vector field pairs, each with exact r(u, v),
 *      chosen orientation normal n(u, v) = ±(r_u × r_v), unit normal n̂(u, v), field F(x, y, z), and exact flux:
 *        hoop          flat circular disk R = 1 tilted by angle α ∈ [0°, 180°] in uniform flow v = (0, 0, 2);
 *                      n̂ = (sin α, 0, cos α), exact flux Φ(α) = 2π cos α
 *        sphere-radial sphere R = 1, F = (x, y, z), outward n̂, exact flux 4π
 *        hemi-const    upper hemisphere R = 2, F = (0, 0, 1), outward n̂, exact flux 4π
 *        sphere-rot    sphere R = 1.5, F = (−y, x, 0), outward n̂ (tangent everywhere), exact flux 0
 *        cyl-radial    lateral cylinder R = 1, 0 ≤ z ≤ 2, F = (x, y, 0), outward n̂, exact flux 4π
 *        parab-up      paraboloid z = 1 − x² − y² (z ≥ 0), F = (0, 0, 2), upward n̂, exact flux 2π
 *      Flipping the orientation (flip = true) replaces n̂ → −n̂ and negates the flux.
 *
 * Equations:
 *   - Surface element: dS = |r_u × r_v| du dv; for a graph z = g(x, y), dS = √(1 + g_x² + g_y²) dA.
 *   - Scalar surface integral: ∬_S f dS = ∬_D f(r(u, v)) |r_u × r_v| du dv.
 *     Midpoint Riemann sum on an N × N grid over D: Σ f(r(u_i, v_j)) |r_u × r_v|(u_i, v_j) Δu Δv (converges O(1/N²)).
 *   - Flux of F through S with orientation sign s ∈ {+1, −1}:
 *     Φ = ∬_S F · (s n̂) dS = ∬_D F(r(u, v)) · (s n(u, v)) du dv.
 *     Midpoint Riemann sum on an N × N grid over D converges O(1/N²) to the exact flux.
 *
 * Exactness:
 *   Every closed-form derivative, normal, exact area/integral/flux in SI_EXACT and FLUX_PRESETS was recomputed with
 *   sympy (screens/tools/ch13_presets.py). Numerical Riemann sums are explicitly marked as numerical probes ("חישוב נומרי").
 *
 * Ignored:
 *   Divergence theorem and Stokes' theorem (not in 80114); non-orientable surfaces (Möbius strip is mentioned in text only).
 *
 * Valid when:
 *   Parameters lie in each preset's domain; N ≥ 1; α ∈ [0, 180] degrees.
 *
 * Drives the figure SurfIntLab (src/sims/SurfIntLab.tsx).
 */

import { cross3, dot3, len3, type Vec3 } from './vec';

export type AreaSurfId = 'tilted' | 'hemisphere' | 'cone' | 'cylinder' | 'paraboloid';
export const AREA_SURF_IDS: readonly AreaSurfId[] = ['tilted', 'hemisphere', 'cone', 'cylinder', 'paraboloid'];
export const isAreaSurfId = (x: unknown): x is AreaSurfId =>
  typeof x === 'string' && (AREA_SURF_IDS as readonly string[]).includes(x);

export type ScalarFnId = 'one' | 'z' | 'z2';
export const SCALAR_FN_IDS: readonly ScalarFnId[] = ['one', 'z', 'z2'];
export const isScalarFnId = (x: unknown): x is ScalarFnId =>
  typeof x === 'string' && (SCALAR_FN_IDS as readonly string[]).includes(x);

export type FluxPresetId = 'hoop' | 'sphere-radial' | 'hemi-const' | 'sphere-rot' | 'cyl-radial' | 'parab-up';
export const FLUX_PRESET_IDS: readonly FluxPresetId[] = [
  'hoop',
  'sphere-radial',
  'hemi-const',
  'sphere-rot',
  'cyl-radial',
  'parab-up',
];
export const isFluxPresetId = (x: unknown): x is FluxPresetId =>
  typeof x === 'string' && (FLUX_PRESET_IDS as readonly string[]).includes(x);

export interface ExactVal {
  readonly v: number;
  readonly text: string;
}

export interface AreaSurface {
  readonly id: AreaSurfId;
  readonly label: string;
  readonly formula: string;
  readonly dSFormula: string;
  readonly uName: string;
  readonly vName: string;
  readonly uRange: readonly [number, number];
  readonly vRange: readonly [number, number];
  readonly r: (u: number, v: number) => Vec3;
  readonly ru: (u: number, v: number) => Vec3;
  readonly rv: (u: number, v: number) => Vec3;
  readonly n: (u: number, v: number) => Vec3;
  readonly nLen: (u: number, v: number) => number;
  /** whether the surface projects cleanly 1-to-1 onto a shadow in z = 0 */
  readonly hasShadow: boolean;
  readonly shadowArea: ExactVal | null;
  readonly view: { readonly center: Vec3; readonly R: number; readonly az: number; readonly el: number };
}

export interface ScalarFn {
  readonly id: ScalarFnId;
  readonly label: string;
  readonly formula: string;
  readonly eval: (p: Vec3) => number;
}

const PI = Math.PI;
const TAU = 2 * Math.PI;
const R2 = Math.SQRT2;
const R5 = Math.sqrt(5);

export const SI_FN: Record<ScalarFnId, ScalarFn> = {
  one: { id: 'one', label: 'f = 1 (שטח פנים)', formula: 'f = 1', eval: () => 1 },
  z: { id: 'z', label: 'f = z', formula: 'f(x, y, z) = z', eval: (p) => p[2] },
  z2: { id: 'z2', label: 'f = z²', formula: 'f(x, y, z) = z²', eval: (p) => p[2] * p[2] },
};

export const SI_SURF: Record<AreaSurfId, AreaSurface> = {
  tilted: {
    id: 'tilted',
    label: 'מישור משופע z = x',
    formula: 'r(x, y) = (x, y, x),  [0, 1]²',
    dSFormula: 'dS = √2 dx dy',
    uName: 'x',
    vName: 'y',
    uRange: [0, 1],
    vRange: [0, 1],
    r: (u, v) => [u, v, u],
    ru: () => [1, 0, 1],
    rv: () => [0, 1, 0],
    n: () => [-1, 0, 1],
    nLen: () => R2,
    hasShadow: true,
    shadowArea: { v: 1, text: '1' },
    view: { center: [0.5, 0.5, 0.45], R: 1.35, az: 128, el: 26 },
  },
  hemisphere: {
    id: 'hemisphere',
    label: 'חצי ספירה ברדיוס 2',
    formula: 'r(θ, φ) = (2 sin θ cos φ, 2 sin θ sin φ, 2 cos θ)',
    dSFormula: 'dS = 4 sin θ dθ dφ',
    uName: 'θ',
    vName: 'φ',
    uRange: [0, PI / 2],
    vRange: [0, TAU],
    r: (u, v) => [2 * Math.sin(u) * Math.cos(v), 2 * Math.sin(u) * Math.sin(v), 2 * Math.cos(u)],
    ru: (u, v) => [2 * Math.cos(u) * Math.cos(v), 2 * Math.cos(u) * Math.sin(v), -2 * Math.sin(u)],
    rv: (u, v) => [-2 * Math.sin(u) * Math.sin(v), 2 * Math.sin(u) * Math.cos(v), 0],
    n: (u, v) => {
      const s = Math.sin(u);
      return [4 * s * s * Math.cos(v), 4 * s * s * Math.sin(v), 4 * s * Math.cos(u)];
    },
    nLen: (u) => 4 * Math.abs(Math.sin(u)),
    hasShadow: true,
    shadowArea: { v: 4 * PI, text: '4π' },
    view: { center: [0, 0, 0.8], R: 2.7, az: 36, el: 22 },
  },
  cone: {
    id: 'cone',
    label: 'חרוט z = 2√(x² + y²)',
    formula: 'r(u, v) = (u cos v, u sin v, 2u),  u ∈ [0, 1]',
    dSFormula: 'dS = √5 u du dv',
    uName: 'u',
    vName: 'v',
    uRange: [0, 1],
    vRange: [0, TAU],
    r: (u, v) => [u * Math.cos(v), u * Math.sin(v), 2 * u],
    ru: (_u, v) => [Math.cos(v), Math.sin(v), 2],
    rv: (u, v) => [-u * Math.sin(v), u * Math.cos(v), 0],
    n: (u, v) => [-2 * u * Math.cos(v), -2 * u * Math.sin(v), u],
    nLen: (u) => R5 * Math.abs(u),
    hasShadow: true,
    shadowArea: { v: PI, text: 'π' },
    view: { center: [0, 0, 1], R: 2.0, az: 38, el: 22 },
  },
  cylinder: {
    id: 'cylinder',
    label: 'מעטפת גליל R = 1, h = 2',
    formula: 'r(θ, z) = (cos θ, sin θ, z),  z ∈ [0, 2]',
    dSFormula: 'dS = 1 dθ dz',
    uName: 'θ',
    vName: 'z',
    uRange: [0, TAU],
    vRange: [0, 2],
    r: (u, v) => [Math.cos(u), Math.sin(u), v],
    ru: (u) => [-Math.sin(u), Math.cos(u), 0],
    rv: () => [0, 0, 1],
    n: (u) => [Math.cos(u), Math.sin(u), 0],
    nLen: () => 1,
    hasShadow: false,
    shadowArea: null,
    view: { center: [0, 0, 1], R: 2.0, az: 36, el: 22 },
  },
  paraboloid: {
    id: 'paraboloid',
    label: 'פרבולואיד z = (x² + y²)/2',
    formula: 'r(u, v) = (u cos v, u sin v, u²/2),  u ∈ [0, 2]',
    dSFormula: 'dS = u√(1 + u²) du dv',
    uName: 'u',
    vName: 'v',
    uRange: [0, 2],
    vRange: [0, TAU],
    r: (u, v) => [u * Math.cos(v), u * Math.sin(v), 0.5 * u * u],
    ru: (u, v) => [Math.cos(v), Math.sin(v), u],
    rv: (u, v) => [-u * Math.sin(v), u * Math.cos(v), 0],
    n: (u, v) => [-u * u * Math.cos(v), -u * u * Math.sin(v), u],
    nLen: (u) => Math.abs(u) * Math.sqrt(1 + u * u),
    hasShadow: true,
    shadowArea: { v: 4 * PI, text: '4π' },
    view: { center: [0, 0, 0.9], R: 2.8, az: 38, el: 22 },
  },
};

/** Exact closed-form values of ∬_S f dS for every (surface, scalar function) pair (sympy-verified). */
export const SI_EXACT: Record<AreaSurfId, Record<ScalarFnId, ExactVal>> = {
  tilted: {
    one: { v: R2, text: '√2' },
    z: { v: R2 / 2, text: '√2/2' },
    z2: { v: R2 / 3, text: '√2/3' },
  },
  hemisphere: {
    one: { v: 8 * PI, text: '8π' },
    z: { v: 8 * PI, text: '8π' },
    z2: { v: (32 * PI) / 3, text: '32π/3' },
  },
  cone: {
    one: { v: R5 * PI, text: '√5 π' },
    z: { v: (4 * R5 * PI) / 3, text: '(4√5/3)π' },
    z2: { v: 2 * R5 * PI, text: '2√5 π' },
  },
  cylinder: {
    one: { v: 4 * PI, text: '4π' },
    z: { v: 4 * PI, text: '4π' },
    z2: { v: (16 * PI) / 3, text: '16π/3' },
  },
  paraboloid: {
    one: { v: (2 * PI * (5 * R5 - 1)) / 3, text: '(2π/3)(5√5 − 1)' },
    z: { v: (2 * PI * (25 * R5 + 1)) / 15, text: '(2π/15)(25√5 + 1)' },
    z2: { v: (4 * PI * (125 * R5 - 1)) / 105, text: '(4π/105)(125√5 − 1)' },
  },
};

/** Midpoint Riemann sum of ∬_S f dS on an n × n grid over the parameter rectangle (numerical probe). */
export function areaRiemannSum(surfId: AreaSurfId, fnId: ScalarFnId, n: number): number {
  const s = SI_SURF[surfId];
  const f = SI_FN[fnId].eval;
  const du = (s.uRange[1] - s.uRange[0]) / n;
  const dv = (s.vRange[1] - s.vRange[0]) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const u = s.uRange[0] + (i + 0.5) * du;
    for (let j = 0; j < n; j++) {
      const v = s.vRange[0] + (j + 0.5) * dv;
      const p = s.r(u, v);
      sum += f(p) * s.nLen(u, v) * du * dv;
    }
  }
  return sum;
}

export interface AreaPatch {
  readonly i: number;
  readonly j: number;
  readonly uMid: number;
  readonly vMid: number;
  readonly corners: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly center: Vec3;
  readonly fVal: number;
  readonly dA: number;
  readonly dS: number;
}

/** Generate the n × n surface patches for rendering and inspecting one highlighted cell. */
export function areaPatches(surfId: AreaSurfId, fnId: ScalarFnId, n: number): AreaPatch[] {
  const s = SI_SURF[surfId];
  const f = SI_FN[fnId].eval;
  const du = (s.uRange[1] - s.uRange[0]) / n;
  const dv = (s.vRange[1] - s.vRange[0]) / n;
  const out: AreaPatch[] = [];
  for (let i = 0; i < n; i++) {
    const u0 = s.uRange[0] + i * du;
    const u1 = u0 + du;
    const uMid = u0 + 0.5 * du;
    for (let j = 0; j < n; j++) {
      const v0 = s.vRange[0] + j * dv;
      const v1 = v0 + dv;
      const vMid = v0 + 0.5 * dv;
      const center = s.r(uMid, vMid);
      out.push({
        i,
        j,
        uMid,
        vMid,
        corners: [s.r(u0, v0), s.r(u1, v0), s.r(u1, v1), s.r(u0, v1)],
        center,
        fVal: f(center),
        dA: du * dv,
        dS: s.nLen(uMid, vMid) * du * dv,
      });
    }
  }
  return out;
}

/** Exact tangent parallelogram corners centred at r(uMid, vMid) with edges r_u Δu and r_v Δv. */
export function tangentQuad(surfId: AreaSurfId, uMid: number, vMid: number, du: number, dv: number): [Vec3, Vec3, Vec3, Vec3] {
  const s = SI_SURF[surfId];
  const c = s.r(uMid, vMid);
  const ru = s.ru(uMid, vMid);
  const rv = s.rv(uMid, vMid);
  const h1: Vec3 = [0.5 * du * ru[0], 0.5 * du * ru[1], 0.5 * du * ru[2]];
  const h2: Vec3 = [0.5 * dv * rv[0], 0.5 * dv * rv[1], 0.5 * dv * rv[2]];
  const pt = (s1: number, s2: number): Vec3 => [
    c[0] + s1 * h1[0] + s2 * h2[0],
    c[1] + s1 * h1[1] + s2 * h2[1],
    c[2] + s1 * h1[2] + s2 * h2[2],
  ];
  return [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)];
}

/* ---------------------------------------------------------------------------- mode 'flux' (lesson 13.2) */

export interface FluxPreset {
  readonly id: FluxPresetId;
  readonly label: string;
  readonly surfaceFormula: string;
  readonly fieldFormula: string;
  /** Hebrew description of the positive (unflipped) normal orientation */
  readonly orientPos: string;
  /** Hebrew description of the flipped normal orientation */
  readonly orientNeg: string;
  readonly uRange: readonly [number, number];
  readonly vRange: readonly [number, number];
  readonly grid: readonly [number, number];
  /** sample parameter point for the 2D decomposition panel */
  readonly sampleUV: readonly [number, number];
  readonly hasTilt?: boolean;
  readonly r: (u: number, v: number, tiltDeg: number) => Vec3;
  /** oriented surface-area vector n = ±(r_u × r_v) so that Φ = ∬ F·n du dv (positive orientation) */
  readonly nVec: (u: number, v: number, tiltDeg: number) => Vec3;
  /** unit normal n̂ in positive orientation */
  readonly nHat: (u: number, v: number, tiltDeg: number) => Vec3;
  readonly F: (p: Vec3) => Vec3;
  readonly exactFlux: (tiltDeg: number, flip: boolean) => ExactVal;
  /** visual scale factor for drawing F arrows in 3D */
  readonly arrowScale: number;
  readonly view: { readonly center: Vec3; readonly R: number; readonly az: number; readonly el: number };
}

const RAD = PI / 180;

export const FLUX_PRESETS: Record<FluxPresetId, FluxPreset> = {
  hoop: {
    id: 'hoop',
    label: 'חישוק מוטה בזרימה אחידה',
    surfaceFormula: 'r ≤ 1 (הטיה α)',
    fieldFormula: 'F = (0, 0, 2)',
    orientPos: 'הנורמל n̂ בכיוון הזרימה (כלפי מעלה כשאין הטיה)',
    orientNeg: 'הנורמל −n̂ הפוך (כלפי מטה כשאין הטיה)',
    uRange: [0, 1],
    vRange: [0, TAU],
    grid: [5, 12],
    sampleUV: [0.55, PI / 4],
    hasTilt: true,
    r: (u, v, tiltDeg) => {
      const a = tiltDeg * RAD;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x0 = u * Math.cos(v);
      const y0 = u * Math.sin(v);
      return [x0 * ca, y0, -x0 * sa];
    },
    nVec: (u, _v, tiltDeg) => {
      const a = tiltDeg * RAD;
      return [u * Math.sin(a), 0, u * Math.cos(a)];
    },
    nHat: (_u, _v, tiltDeg) => {
      const a = tiltDeg * RAD;
      return [Math.sin(a), 0, Math.cos(a)];
    },
    F: () => [0, 0, 2],
    exactFlux: (tiltDeg, flip) => {
      const sign = flip ? -1 : 1;
      const v = sign * 2 * PI * Math.cos(tiltDeg * RAD);
      const deg = ((tiltDeg % 360) + 360) % 360;
      const exactTable: Record<number, string> = {
        0: flip ? '−2π' : '2π',
        30: flip ? '−√3 π' : '√3 π',
        45: flip ? '−√2 π' : '√2 π',
        60: flip ? '−π' : 'π',
        90: '0',
        120: flip ? 'π' : '−π',
        135: flip ? '√2 π' : '−√2 π',
        150: flip ? '√3 π' : '−√3 π',
        180: flip ? '2π' : '−2π',
      };
      return { v, text: exactTable[deg] ?? dec(v) };
    },
    arrowScale: 0.35,
    view: { center: [0, 0, 0], R: 1.75, az: 24, el: 20 },
  },
  'sphere-radial': {
    id: 'sphere-radial',
    label: 'ספירה R = 1, שדה רדיאלי',
    surfaceFormula: 'x² + y² + z² = 1',
    fieldFormula: 'F = (x, y, z)',
    orientPos: 'החוצה מהספירה',
    orientNeg: 'פנימה לספירה',
    uRange: [0, PI],
    vRange: [0, TAU],
    grid: [8, 12],
    sampleUV: [PI / 3, PI / 4],
    r: (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)],
    nVec: (u, v) => {
      const s = Math.sin(u);
      return [s * s * Math.cos(v), s * s * Math.sin(v), s * Math.cos(u)];
    },
    nHat: (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)],
    F: (p) => [p[0], p[1], p[2]],
    exactFlux: (_t, flip) => ({ v: flip ? -4 * PI : 4 * PI, text: flip ? '−4π' : '4π' }),
    arrowScale: 0.45,
    view: { center: [0, 0, 0], R: 1.8, az: 35, el: 22 },
  },
  'hemi-const': {
    id: 'hemi-const',
    label: 'חצי ספירה R = 2, זרימה אנכית',
    surfaceFormula: 'x² + y² + z² = 4,  z ≥ 0',
    fieldFormula: 'F = (0, 0, 1)',
    orientPos: 'החוצה (כלפי מעלה)',
    orientNeg: 'פנימה (כלפי מטה)',
    uRange: [0, PI / 2],
    vRange: [0, TAU],
    grid: [6, 12],
    sampleUV: [PI / 3, PI / 4],
    r: (u, v) => [2 * Math.sin(u) * Math.cos(v), 2 * Math.sin(u) * Math.sin(v), 2 * Math.cos(u)],
    nVec: (u, v) => {
      const s = Math.sin(u);
      return [4 * s * s * Math.cos(v), 4 * s * s * Math.sin(v), 4 * s * Math.cos(u)];
    },
    nHat: (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)],
    F: () => [0, 0, 1],
    exactFlux: (_t, flip) => ({ v: flip ? -4 * PI : 4 * PI, text: flip ? '−4π' : '4π' }),
    arrowScale: 0.7,
    view: { center: [0, 0, 0.85], R: 2.9, az: 35, el: 22 },
  },
  'sphere-rot': {
    id: 'sphere-rot',
    label: 'ספירה R = 1.5, שדה סיבובי',
    surfaceFormula: 'x² + y² + z² = 9/4',
    fieldFormula: 'F = (−y, x, 0)',
    orientPos: 'החוצה מהספירה',
    orientNeg: 'פנימה לספירה',
    uRange: [0, PI],
    vRange: [0, TAU],
    grid: [8, 12],
    sampleUV: [PI / 3, PI / 4],
    r: (u, v) => [1.5 * Math.sin(u) * Math.cos(v), 1.5 * Math.sin(u) * Math.sin(v), 1.5 * Math.cos(u)],
    nVec: (u, v) => {
      const s = Math.sin(u);
      return [2.25 * s * s * Math.cos(v), 2.25 * s * s * Math.sin(v), 2.25 * s * Math.cos(u)];
    },
    nHat: (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)],
    F: (p) => [-p[1], p[0], 0],
    exactFlux: () => ({ v: 0, text: '0' }),
    arrowScale: 0.45,
    view: { center: [0, 0, 0], R: 2.3, az: 35, el: 24 },
  },
  'cyl-radial': {
    id: 'cyl-radial',
    label: 'מעטפת גליל R = 1, שדה רדיאלי',
    surfaceFormula: 'x² + y² = 1,  0 ≤ z ≤ 2',
    fieldFormula: 'F = (x, y, 0)',
    orientPos: 'החוצה מציר z',
    orientNeg: 'פנימה אל ציר z',
    uRange: [0, TAU],
    vRange: [0, 2],
    grid: [12, 5],
    sampleUV: [PI / 4, 1],
    r: (u, v) => [Math.cos(u), Math.sin(u), v],
    nVec: (u) => [Math.cos(u), Math.sin(u), 0],
    nHat: (u) => [Math.cos(u), Math.sin(u), 0],
    F: (p) => [p[0], p[1], 0],
    exactFlux: (_t, flip) => ({ v: flip ? -4 * PI : 4 * PI, text: flip ? '−4π' : '4π' }),
    arrowScale: 0.5,
    view: { center: [0, 0, 1], R: 2.1, az: 35, el: 22 },
  },
  'parab-up': {
    id: 'parab-up',
    label: 'פרבולואיד z = 1 − x² − y², זרימה מעלה',
    surfaceFormula: 'z = 1 − x² − y²,  z ≥ 0',
    fieldFormula: 'F = (0, 0, 2)',
    orientPos: 'כלפי מעלה',
    orientNeg: 'כלפי מטה',
    uRange: [0, 1],
    vRange: [0, TAU],
    grid: [6, 12],
    sampleUV: [0.65, PI / 4],
    r: (u, v) => [u * Math.cos(v), u * Math.sin(v), 1 - u * u],
    nVec: (u, v) => [2 * u * u * Math.cos(v), 2 * u * u * Math.sin(v), u],
    nHat: (u, v) => {
      const k = 1 / Math.sqrt(1 + 4 * u * u);
      return [2 * u * Math.cos(v) * k, 2 * u * Math.sin(v) * k, k];
    },
    F: () => [0, 0, 2],
    exactFlux: (_t, flip) => ({ v: flip ? -2 * PI : 2 * PI, text: flip ? '−2π' : '2π' }),
    arrowScale: 0.32,
    view: { center: [0, 0, 0.5], R: 1.75, az: 35, el: 22 },
  },
};

/** Midpoint Riemann sum of the flux ∬_S F · (±n̂) dS on an nu × nv grid (numerical probe). */
export function fluxRiemannSum(presetId: FluxPresetId, tiltDeg: number, flip: boolean, nu = 16, nv = 24): number {
  const pr = FLUX_PRESETS[presetId];
  const sign = flip ? -1 : 1;
  const du = (pr.uRange[1] - pr.uRange[0]) / nu;
  const dv = (pr.vRange[1] - pr.vRange[0]) / nv;
  let sum = 0;
  for (let i = 0; i < nu; i++) {
    const u = pr.uRange[0] + (i + 0.5) * du;
    for (let j = 0; j < nv; j++) {
      const v = pr.vRange[0] + (j + 0.5) * dv;
      const p = pr.r(u, v, tiltDeg);
      const Fv = pr.F(p);
      const n = pr.nVec(u, v, tiltDeg);
      sum += sign * dot3(Fv, n) * du * dv;
    }
  }
  return sum;
}

export interface FluxPatch {
  readonly corners: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly center: Vec3;
  readonly F: Vec3;
  readonly nHat: Vec3;
  /** signed normal component F · (±n̂) */
  readonly normalComp: number;
}

/** Generate surface patches with F and oriented unit normal n̂ for 3D flux rendering. */
export function fluxPatches(presetId: FluxPresetId, tiltDeg: number, flip: boolean): FluxPatch[] {
  const pr = FLUX_PRESETS[presetId];
  const [nu, nv] = pr.grid;
  const sign = flip ? -1 : 1;
  const du = (pr.uRange[1] - pr.uRange[0]) / nu;
  const dv = (pr.vRange[1] - pr.vRange[0]) / nv;
  const out: FluxPatch[] = [];
  for (let i = 0; i < nu; i++) {
    const u0 = pr.uRange[0] + i * du;
    const u1 = u0 + du;
    const uMid = u0 + 0.5 * du;
    for (let j = 0; j < nv; j++) {
      const v0 = pr.vRange[0] + j * dv;
      const v1 = v0 + dv;
      const vMid = v0 + 0.5 * dv;
      const center = pr.r(uMid, vMid, tiltDeg);
      const F = pr.F(center);
      const rawHat = pr.nHat(uMid, vMid, tiltDeg);
      const nHat: Vec3 = [sign * rawHat[0], sign * rawHat[1], sign * rawHat[2]];
      out.push({
        corners: [
          pr.r(u0, v0, tiltDeg),
          pr.r(u1, v0, tiltDeg),
          pr.r(u1, v1, tiltDeg),
          pr.r(u0, v1, tiltDeg),
        ],
        center,
        F,
        nHat,
        normalComp: dot3(F, nHat),
      });
    }
  }
  return out;
}

/** Sample-point decomposition of F into normal (F·n̂) and tangential components for the 2D schematic panel. */
export function fluxSample(presetId: FluxPresetId, tiltDeg: number, flip: boolean) {
  const pr = FLUX_PRESETS[presetId];
  const [u, v] = pr.sampleUV;
  const sign = flip ? -1 : 1;
  const p = pr.r(u, v, tiltDeg);
  const F = pr.F(p);
  const rawHat = pr.nHat(u, v, tiltDeg);
  const nHat: Vec3 = [sign * rawHat[0], sign * rawHat[1], sign * rawHat[2]];
  const fNorm = len3(F);
  const normalComp = dot3(F, nHat);
  const tanVec: Vec3 = [F[0] - normalComp * nHat[0], F[1] - normalComp * nHat[1], F[2] - normalComp * nHat[2]];
  const tanMag = len3(tanVec);
  const cosAngle = fNorm > 1e-12 ? Math.max(-1, Math.min(1, normalComp / fNorm)) : 0;
  const angleDeg = (Math.acos(cosAngle) * 180) / PI;
  return { p, F, nHat, fNorm, normalComp, tanMag, angleDeg };
}

/** Helper: verify r_u × r_v matches stored n (for unit tests). */
export const areaCrossCheck = (id: AreaSurfId, u: number, v: number): Vec3 => cross3(SI_SURF[id].ru(u, v), SI_SURF[id].rv(u, v));

/** Format a number with up to 3 decimals and U+2212 minus, never "−0". */
export function dec(x: number): string {
  if (Math.abs(x) < 5e-4) return '0';
  return String(Number(x.toFixed(3))).replace(/-/g, '−');
}
