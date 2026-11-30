/**
 * MODEL SPECIFICATION: a map of the plane (x, y) = (x(u, v), y(u, v)), its derivative matrix J and its Jacobian
 * ∂(x, y)/∂(u, v) = det J as the area factor of a small cell; the spherical volume factor r² sin θ (lesson 11.3).
 *
 * Models:        MP, a registry of maps of a (u, v)-window into the (x, y)-plane with EXACT closed-form entries of the
 *                derivative matrix J = [[x_u, x_v], [y_u, y_v]] (rows the components, columns the variables) and an exact
 *                closed form of det J, each with a TeX string and a plain-text string for readouts:
 *                    polar      (u cos v, u sin v)           (u = r, v = θ)   det J = u
 *                    elliptic   (2u cos v, 3u sin v)                          det J = 6u
 *                    notes-uv   (√(v/u), √(uv))   (the inverse of the notes' u = y/x, v = xy)   det J = −1/(2u)
 *                    square     (u² − v², 2uv)                                det J = 4(u² + v²)
 *                    bend       (u + v², v)                                   det J = 1
 *                A linear map (u, v) ↦ (au + bv, cu + dv), whose matrix is its own J. Spherical coordinates
 *                (r sin θ cos φ, r sin θ sin φ, r cos θ), θ from the positive z-axis, φ the azimuth, with the exact 3 × 3
 *                table of partials and its determinant r² sin θ.
 * Equations:     the linear approximation of each component (10.3) at a corner (u₀, v₀):
 *                    x ≈ x₀ + x_u Δu + x_v Δv,   y ≈ y₀ + y_u Δu + y_v Δv,
 *                so the cell [u₀, u₀ + Δu] × [v₀, v₀ + Δv] goes to an almost-parallelogram close to the parallelogram
 *                spanned by J·(Δu, 0) and J·(0, Δv), whose area is |det J| Δu Δv (1.4–1.5). A linear map sends the unit
 *                square onto the parallelogram spanned by its columns (a, c), (b, d), of area |ad − bc| exactly; det < 0
 *                means the map reverses orientation (a mirror), det = 0 that the square collapses onto a line (or a point).
 *                The spherical cell r ∈ [r₀, r₁], θ ∈ [θ₀, θ₁], φ ∈ [φ₀, φ₀ + Δφ] has the EXACT volume
 *                    V = (r₁³ − r₀³)/3 · (cos θ₀ − cos θ₁) · Δφ
 *                (sympy, screens/tools/ch11_jacobmap_check.py), and its three edges at the corner have lengths Δr, r₀Δθ,
 *                r₀ sin θ₀ Δφ, whose product r₀² sin θ₀ Δr Δθ Δφ is the volume to first order: product / V → 1 as Δ → 0.
 *                The notes' map u = y/x, v = xy has ∂(u, v)/∂(x, y) = −2y/x = −2u, the reciprocal of −1/(2u).
 * Probes:        cellArea (and cellSignedArea) is the shoelace area of the exact image polygon of the cell's four sides,
 *                n points per side: a numerical probe of the image's area (the curved sides are sampled), never a proof.
 *                areaRatio = cellArea / (Δu Δv) → |det J(u₀, v₀)| with an error proportional to Δ (checked in the tests).
 * Ignored:       second derivatives; rounding beyond double precision; the cell is not required to lie where the map is
 *                one-to-one (the windows below are chosen so that it is, except polar's r = 0 edge and θ = 0 ~ 2π seam).
 * Valid when:    the cell lies inside the map's uv-window (fixCell clamps it there); notes-uv needs u, v > 0.
 *
 * Drives the figure JacobLab (src/sims/JacobLab.tsx).
 */

import type { Vec3 } from './vec';

export type MapId = 'polar' | 'elliptic' | 'notes-uv' | 'square' | 'bend';
export const MAP_IDS: readonly MapId[] = ['polar', 'elliptic', 'notes-uv', 'square', 'bend'];
export type Pt = readonly [number, number];
export type Range = readonly [number, number];

export interface Entry {
  readonly f: (u: number, v: number) => number;
  readonly tex: string;
  /** plain text for readouts, in the map's own variable names */
  readonly text: string;
}

export interface MapPreset {
  readonly id: MapId;
  /** (x, y) = … as TeX, in the map's variable names */
  readonly tex: string;
  /** the same as plain text */
  readonly text: string;
  /** the names of the two variables (polar: r, θ) */
  readonly uName: string;
  readonly vName: string;
  readonly map: (u: number, v: number) => Pt;
  readonly xu: Entry;
  readonly xv: Entry;
  readonly yu: Entry;
  readonly yv: Entry;
  /** det J = ∂(x, y)/∂(u, v) */
  readonly det: Entry;
  readonly uvWindow: { readonly u: Range; readonly v: Range };
  /** the plot window of the image (equal scales are applied by the figure) */
  readonly xyWindow: { readonly x: Range; readonly y: Range };
  /** the default corner of the cell */
  readonly cell0: Pt;
  /** the default side of the cell */
  readonly d0: number;
  /** the grid lines u = const and v = const drawn in the uv-window (and their images) */
  readonly gridU: readonly number[];
  readonly gridV: readonly number[];
}

const TAU = 2 * Math.PI;
const steps = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => Number((lo + ((hi - lo) * i) / n).toPrecision(12)));
const e = (f: (u: number, v: number) => number, tex: string, text: string): Entry => ({ f, tex, text });

export const MP: Record<MapId, MapPreset> = {
  polar: {
    id: 'polar',
    tex: '(x,y)=(r\\cos\\theta,\\ r\\sin\\theta)',
    text: '(r cos θ, r sin θ)',
    uName: 'r',
    vName: 'θ',
    map: (u, v) => [u * Math.cos(v), u * Math.sin(v)],
    xu: e((_u, v) => Math.cos(v), '\\cos\\theta', 'cos θ'),
    xv: e((u, v) => -u * Math.sin(v), '-r\\sin\\theta', '−r sin θ'),
    yu: e((_u, v) => Math.sin(v), '\\sin\\theta', 'sin θ'),
    yv: e((u, v) => u * Math.cos(v), 'r\\cos\\theta', 'r cos θ'),
    det: e((u) => u, 'r', 'r'),
    uvWindow: { u: [0, 3], v: [0, TAU] },
    xyWindow: { x: [-3.3, 3.3], y: [-3.3, 3.3] },
    cell0: [1, 0.5],
    d0: 0.5,
    gridU: steps(0, 3, 6),
    gridV: steps(0, TAU, 12),
  },
  elliptic: {
    id: 'elliptic',
    tex: '(x,y)=(2u\\cos v,\\ 3u\\sin v)',
    text: '(2u cos v, 3u sin v)',
    uName: 'u',
    vName: 'v',
    map: (u, v) => [2 * u * Math.cos(v), 3 * u * Math.sin(v)],
    xu: e((_u, v) => 2 * Math.cos(v), '2\\cos v', '2 cos v'),
    xv: e((u, v) => -2 * u * Math.sin(v), '-2u\\sin v', '−2u sin v'),
    yu: e((_u, v) => 3 * Math.sin(v), '3\\sin v', '3 sin v'),
    yv: e((u, v) => 3 * u * Math.cos(v), '3u\\cos v', '3u cos v'),
    det: e((u) => 6 * u, '6u', '6u'),
    uvWindow: { u: [0, 1.5], v: [0, TAU] },
    xyWindow: { x: [-3.3, 3.3], y: [-4.8, 4.8] },
    cell0: [0.6, 0.5],
    d0: 0.5,
    gridU: steps(0, 1.5, 6),
    gridV: steps(0, TAU, 12),
  },
  'notes-uv': {
    id: 'notes-uv',
    tex: '(x,y)=\\left(\\sqrt{v/u},\\ \\sqrt{uv}\\right)',
    text: '(√(v/u), √(uv))',
    uName: 'u',
    vName: 'v',
    map: (u, v) => [Math.sqrt(v / u), Math.sqrt(u * v)],
    xu: e((u, v) => -Math.sqrt(v) / (2 * u * Math.sqrt(u)), '-\\frac{\\sqrt v}{2u^{3/2}}', '−√v / (2u√u)'),
    xv: e((u, v) => 1 / (2 * Math.sqrt(u * v)), '\\frac{1}{2\\sqrt{uv}}', '1 / (2√(uv))'),
    yu: e((u, v) => Math.sqrt(v) / (2 * Math.sqrt(u)), '\\frac{\\sqrt v}{2\\sqrt u}', '√v / (2√u)'),
    yv: e((u, v) => Math.sqrt(u) / (2 * Math.sqrt(v)), '\\frac{\\sqrt u}{2\\sqrt v}', '√u / (2√v)'),
    det: e((u) => -1 / (2 * u), '-\\frac{1}{2u}', '−1/(2u)'),
    uvWindow: { u: [0.25, 4], v: [0.25, 4] },
    xyWindow: { x: [0, 4.2], y: [0, 4.2] },
    cell0: [1, 1.5],
    d0: 0.5,
    gridU: [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
    gridV: [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
  },
  square: {
    id: 'square',
    tex: '(x,y)=(u^2-v^2,\\ 2uv)',
    text: '(u² − v², 2uv)',
    uName: 'u',
    vName: 'v',
    map: (u, v) => [u * u - v * v, 2 * u * v],
    xu: e((u) => 2 * u, '2u', '2u'),
    xv: e((_u, v) => -2 * v, '-2v', '−2v'),
    yu: e((_u, v) => 2 * v, '2v', '2v'),
    yv: e((u) => 2 * u, '2u', '2u'),
    det: e((u, v) => 4 * (u * u + v * v), '4(u^2+v^2)', '4(u² + v²)'),
    uvWindow: { u: [0, 1.5], v: [0, 1.5] },
    xyWindow: { x: [-2.5, 2.5], y: [-0.3, 4.7] },
    cell0: [0.5, 0.5],
    d0: 0.5,
    gridU: steps(0, 1.5, 6),
    gridV: steps(0, 1.5, 6),
  },
  bend: {
    id: 'bend',
    tex: '(x,y)=(u+v^2,\\ v)',
    text: '(u + v², v)',
    uName: 'u',
    vName: 'v',
    map: (u, v) => [u + v * v, v],
    xu: e(() => 1, '1', '1'),
    xv: e((_u, v) => 2 * v, '2v', '2v'),
    yu: e(() => 0, '0', '0'),
    yv: e(() => 1, '1', '1'),
    det: e(() => 1, '1', '1'),
    uvWindow: { u: [-1.5, 1.5], v: [-1.5, 1.5] },
    xyWindow: { x: [-1.8, 4], y: [-1.8, 1.8] },
    cell0: [0, 0.5],
    d0: 0.5,
    gridU: steps(-1.5, 1.5, 6),
    gridV: steps(-1.5, 1.5, 6),
  },
};

export const isMapId = (x: unknown): x is MapId => typeof x === 'string' && (MAP_IDS as readonly string[]).includes(x);

/* ---------------------------------------------------------------- the cell of a map */

/** the side of the cell: a log slider 0.01 … 1 */
export const D_MIN = 0.01;
export const D_MAX = 1;
/** the learner's drag of the corner snaps to this grid */
export const CELL_STEP = 0.05;

export type Mat2 = readonly [readonly [number, number], readonly [number, number]];

/** J(u, v) = [[x_u, x_v], [y_u, y_v]] from the stored closed forms. */
export function jac(id: MapId, u: number, v: number): Mat2 {
  const m = MP[id];
  return [
    [m.xu.f(u, v), m.xv.f(u, v)],
    [m.yu.f(u, v), m.yv.f(u, v)],
  ];
}

/** det J = ∂(x, y)/∂(u, v) from its stored closed form. */
export const jacDet = (id: MapId, u: number, v: number): number => MP[id].det.f(u, v);

/** The side d clamped to [D_MIN, D_MAX] and the corner clamped so that the cell lies inside the uv-window. */
export function fixCell(id: MapId, corner: Pt, d: number): { corner: Pt; d: number } {
  const w = MP[id].uvWindow;
  const dd = Math.min(D_MAX, Math.max(D_MIN, d), w.u[1] - w.u[0], w.v[1] - w.v[0]);
  const cu = Math.min(w.u[1] - dd, Math.max(w.u[0], corner[0]));
  const cv = Math.min(w.v[1] - dd, Math.max(w.v[0], corner[1]));
  return { corner: [cu, cv], d: dd };
}

/**
 * The exact image of the boundary of [u₀, u₀ + du] × [v₀, v₀ + dv], walked counter-clockwise in the uv-plane (v = v₀
 * forward, u = u₀ + du up, v = v₀ + dv back, u = u₀ down), n points per side (the last point of a side is the first of
 * the next, so the polygon has 4n points). A map with det J < 0 walks its image clockwise.
 */
export function cellImage(id: MapId, u0: number, v0: number, du: number, dv: number, n = 64): Pt[] {
  const F = MP[id].map;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) out.push(F(u0 + (du * i) / n, v0));
  for (let i = 0; i < n; i++) out.push(F(u0 + du, v0 + (dv * i) / n));
  for (let i = 0; i < n; i++) out.push(F(u0 + du - (du * i) / n, v0 + dv));
  for (let i = 0; i < n; i++) out.push(F(u0, v0 + dv - (dv * i) / n));
  return out;
}

/** The signed shoelace area of a closed polygon (positive when it runs counter-clockwise). */
export function shoelace(poly: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

/** The signed area of the cell's image polygon (a numerical probe: negative where the map reverses orientation). */
export const cellSignedArea = (id: MapId, u0: number, v0: number, du: number, dv: number, n = 64): number => shoelace(cellImage(id, u0, v0, du, dv, n));

/** The area of the cell's image polygon (a numerical probe). */
export const cellArea = (id: MapId, u0: number, v0: number, du: number, dv: number, n = 64): number => Math.abs(cellSignedArea(id, u0, v0, du, dv, n));

/** cellArea / (du dv): tends to |det J(u₀, v₀)| as the cell shrinks (a numerical probe). */
export const areaRatio = (id: MapId, u0: number, v0: number, du: number, dv: number, n = 64): number => cellArea(id, u0, v0, du, dv, n) / (du * dv);

/** The parallelogram of the linear approximation at the corner: P₀, P₀ + J(du, 0), P₀ + J(du, dv), P₀ + J(0, dv). */
export function linearCell(id: MapId, u0: number, v0: number, du: number, dv: number): [Pt, Pt, Pt, Pt] {
  const P = MP[id].map(u0, v0);
  const J = jac(id, u0, v0);
  const a: Pt = [J[0][0] * du, J[1][0] * du];
  const b: Pt = [J[0][1] * dv, J[1][1] * dv];
  return [P, [P[0] + a[0], P[1] + a[1]], [P[0] + a[0] + b[0], P[1] + a[1] + b[1]], [P[0] + b[0], P[1] + b[1]]];
}

/** The image of the boundary of the whole uv-window (a closed polygon, n points per side). */
export function windowImage(id: MapId, n = 160): Pt[] {
  const w = MP[id].uvWindow;
  return cellImage(id, w.u[0], w.v[0], w.u[1] - w.u[0], w.v[1] - w.v[0], n);
}

export interface GridLine {
  /** 'u' when u is constant on the line (a v-curve), 'v' when v is */
  readonly along: 'u' | 'v';
  readonly at: number;
  /** the line in the uv-plane, sampled */
  readonly uv: Pt[];
  /** its exact image, sampled at the same parameters */
  readonly xy: Pt[];
}

/** The grid lines u = const, v = const of the uv-window and their images, n samples per line. */
export function gridImage(id: MapId, n = 96): GridLine[] {
  const m = MP[id];
  const w = m.uvWindow;
  const out: GridLine[] = [];
  for (const u of m.gridU) {
    const uv: Pt[] = [];
    for (let i = 0; i <= n; i++) uv.push([u, w.v[0] + ((w.v[1] - w.v[0]) * i) / n]);
    out.push({ along: 'u', at: u, uv, xy: uv.map((q) => m.map(q[0], q[1])) });
  }
  for (const v of m.gridV) {
    const uv: Pt[] = [];
    for (let i = 0; i <= n; i++) uv.push([w.u[0] + ((w.u[1] - w.u[0]) * i) / n, v]);
    out.push({ along: 'v', at: v, uv, xy: uv.map((q) => m.map(q[0], q[1])) });
  }
  return out;
}

/* ---------------------------------------------------------------- the linear map */

export const LIN_MIN = -3;
export const LIN_MAX = 3;
export const LIN_STEP = 0.5;

export interface Lin {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

/** (u, v) ↦ (au + bv, cu + dv) */
export const linMap = (m: Lin, q: Pt): Pt => [m.a * q[0] + m.b * q[1], m.c * q[0] + m.d * q[1]];

/** det J = ad − bc */
export const linDet = (m: Lin): number => m.a * m.d - m.b * m.c;

/** The image of the unit square: 0, (a, c), (a + b, c + d), (b, d). */
export const linSquare = (m: Lin): [Pt, Pt, Pt, Pt] => [[0, 0], [m.a, m.c], [m.a + m.b, m.c + m.d], [m.b, m.d]];

export type Orientation = 'keep' | 'flip' | 'line' | 'point';

/** keep (det > 0), flip (det < 0: a mirror), line (det = 0, J ≠ 0), point (J = 0). Exact for the slider's half-steps. */
export function orientation(m: Lin): Orientation {
  const D = linDet(m);
  if (D > 0) return 'keep';
  if (D < 0) return 'flip';
  return m.a === 0 && m.b === 0 && m.c === 0 && m.d === 0 ? 'point' : 'line';
}

/**
 * The flag inside the unit square: an "L" of two strokes of different lengths (a long stem up, a short foot to the
 * right), so that a mirror image cannot be mistaken for a rotation.
 */
export const FLAG: readonly (readonly Pt[])[] = [
  [
    [0.3, 0.8],
    [0.3, 0.2],
    [0.6, 0.2],
  ],
];

/**
 * The image panel's window is [−L, L]² with L from a fixed ladder (the figure's zoom levels, the axes' ticks show which):
 * the smallest rung whose inner 85% holds the unit square and its image (the flag lies inside both). The last rung holds
 * every slider state (|a + b|, |c + d| ≤ 6).
 */
export const LIN_LADDER: readonly number[] = [1.5, 2.5, 4, 7.2];
export const LIN_FILL = 0.85;
export function linHalfWidth(m: Lin): number {
  let ext = 1;
  for (const q of linSquare(m)) ext = Math.max(ext, Math.abs(q[0]), Math.abs(q[1]));
  for (const L of LIN_LADDER) if (ext <= LIN_FILL * L + 1e-12) return L;
  return LIN_LADDER[LIN_LADDER.length - 1];
}

/* ---------------------------------------------------------------- spherical coordinates */

export const SPH_R_MIN = 0.5;
export const SPH_R_MAX = 3;
/** θ₀ in degrees */
export const SPH_TH_MIN = 5;
export const SPH_TH_MAX = 175;
/** φ₀ in degrees */
export const SPH_PH_MAX = 355;
/** one Δ for Δr and, in radians, for Δθ and Δφ */
export const SPH_D_MIN = 0.05;
export const SPH_D_MAX = 0.5;

/** (r sin θ cos φ, r sin θ sin φ, r cos θ): θ from the positive z-axis, φ the azimuth (radians). */
export const sph = (r: number, th: number, ph: number): Vec3 => [r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th)];

/** The exact 3 × 3 table of partials of sph: rows x, y, z; columns ∂/∂r, ∂/∂θ, ∂/∂φ. */
export function sphJac(r: number, th: number, ph: number): number[][] {
  const st = Math.sin(th);
  const ct = Math.cos(th);
  const sp = Math.sin(ph);
  const cp = Math.cos(ph);
  return [
    [st * cp, r * ct * cp, -r * st * sp],
    [st * sp, r * ct * sp, r * st * cp],
    [ct, -r * st, 0],
  ];
}

/** ∂(x, y, z)/∂(r, θ, φ) = r² sin θ */
export const sphDet = (r: number, th: number): number => r * r * Math.sin(th);
export const SPH_DET_TEX = 'r^2\\sin\\theta';
export const SPH_JAC_TEX =
  '\\begin{pmatrix}\\sin\\theta\\cos\\varphi & r\\cos\\theta\\cos\\varphi & -r\\sin\\theta\\sin\\varphi\\\\ \\sin\\theta\\sin\\varphi & r\\cos\\theta\\sin\\varphi & r\\sin\\theta\\cos\\varphi\\\\ \\cos\\theta & -r\\sin\\theta & 0\\end{pmatrix}';

/** The largest θ₀ (degrees) for which the cell [θ₀, θ₀ + Δ] stays within θ ≤ 180°. */
export const thetaMax = (d: number): number => Math.min(SPH_TH_MAX, Math.floor(180 - (d * 180) / Math.PI));

/**
 * The 3D view's radius from a fixed ladder: the smallest rung R with (r₀ + Δ)·1.12 ≤ R, so the outer sphere of the cell
 * and the axes (drawn to 0.94 R) fit. The last rung holds every slider state (r₀ + Δ ≤ 3.5).
 */
export const SPH_LADDER: readonly number[] = [1.6, 2.6, 4];
export function sphViewRadius(r0: number, d: number): number {
  for (const R of SPH_LADDER) if ((r0 + d) * 1.12 <= R + 1e-12) return R;
  return SPH_LADDER[SPH_LADDER.length - 1];
}

/** The exact volume of r ∈ [r₀, r₁], θ ∈ [θ₀, θ₁], an azimuth range Δφ: (r₁³ − r₀³)/3 · (cos θ₀ − cos θ₁) · Δφ. */
export const sphVolume = (r0: number, r1: number, th0: number, th1: number, dph: number): number => ((r1 ** 3 - r0 ** 3) / 3) * (Math.cos(th0) - Math.cos(th1)) * dph;
export const SPH_VOLUME_TEX = '\\frac{r_1^3-r_0^3}{3}\\,(\\cos\\theta_0-\\cos\\theta_1)\\,\\Delta\\varphi';

export interface SphCell {
  /** Δr, r₀Δθ, r₀ sin θ₀ Δφ */
  readonly edges: readonly [number, number, number];
  /** r₀² sin θ₀ Δr Δθ Δφ: the product of the three edges */
  readonly product: number;
  /** the exact volume */
  readonly volume: number;
  /** product / volume (→ 1 as Δ → 0) */
  readonly ratio: number;
}

/** The cell r ∈ [r₀, r₀ + d], θ ∈ [θ₀, θ₀ + d], φ ∈ [φ₀, φ₀ + d] (θ₀, φ₀ in radians). */
export function sphCell(r0: number, th0: number, d: number): SphCell {
  const edges: [number, number, number] = [d, r0 * d, r0 * Math.sin(th0) * d];
  const product = edges[0] * edges[1] * edges[2];
  const volume = sphVolume(r0, r0 + d, th0, th0 + d, d);
  return { edges, product, volume, ratio: product / volume };
}

/**
 * The 12 edges of the spherical cell as sampled curves (radians): [0] the r-edge, [1] the θ-edge and [2] the φ-edge at
 * the corner (r₀, θ₀, φ₀), then the other nine (straight radial segments, meridian arcs, parallel arcs).
 */
export function sphCellEdges(r0: number, th0: number, ph0: number, d: number, n = 24): Vec3[][] {
  const r1 = r0 + d;
  const t1 = th0 + d;
  const p1 = ph0 + d;
  const rEdge = (t: number, p: number) => Array.from({ length: 2 }, (_, i) => sph(r0 + d * i, t, p));
  const tEdge = (r: number, p: number) => Array.from({ length: n + 1 }, (_, i) => sph(r, th0 + (d * i) / n, p));
  const pEdge = (r: number, t: number) => Array.from({ length: n + 1 }, (_, i) => sph(r, t, ph0 + (d * i) / n));
  return [
    rEdge(th0, ph0),
    tEdge(r0, ph0),
    pEdge(r0, th0),
    rEdge(t1, ph0),
    rEdge(th0, p1),
    rEdge(t1, p1),
    tEdge(r1, ph0),
    tEdge(r0, p1),
    tEdge(r1, p1),
    pEdge(r1, th0),
    pEdge(r0, t1),
    pEdge(r1, t1),
  ];
}

/** The 6 faces of the spherical cell, each as the closed polygon of its boundary (for a translucent fill). */
export function sphCellFaces(r0: number, th0: number, ph0: number, d: number, n = 16): Vec3[][] {
  const r1 = r0 + d;
  const t1 = th0 + d;
  const p1 = ph0 + d;
  const lerp = (a: number, b: number, i: number) => a + ((b - a) * i) / n;
  const loop = (P: (s: number, t: number) => Vec3) => {
    const out: Vec3[] = [];
    for (let i = 0; i < n; i++) out.push(P(i / n, 0));
    for (let i = 0; i < n; i++) out.push(P(1, i / n));
    for (let i = 0; i < n; i++) out.push(P(1 - i / n, 1));
    for (let i = 0; i < n; i++) out.push(P(0, 1 - i / n));
    return out;
  };
  const r = (s: number) => lerp(r0, r1, s * n);
  const t = (s: number) => lerp(th0, t1, s * n);
  const p = (s: number) => lerp(ph0, p1, s * n);
  return [
    loop((s, q) => sph(r0, t(s), p(q))),
    loop((s, q) => sph(r1, t(s), p(q))),
    loop((s, q) => sph(r(s), th0, p(q))),
    loop((s, q) => sph(r(s), t1, p(q))),
    loop((s, q) => sph(r(s), t(q), ph0)),
    loop((s, q) => sph(r(s), t(q), p1)),
  ];
}
