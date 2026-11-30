/**
 * MODEL SPECIFICATION
 *
 * System:        Partial and directional derivatives of a function of two variables (lesson 10.2, the core of SliceLab):
 *                the registry SP of presets f(x, y) with STORED closed forms of f, f_x, f_y and the second partials f_xx,
 *                f_xy, f_yy; the slice φ(t) = f(a + t·û) of f along a unit direction û = (cos α, sin α) through a, whose
 *                derivative at t = 0 is the directional derivative D_û f(a) = ∇f(a)·û; the difference quotient
 *                (φ(h) − φ(0))/h; and the mixed quotient [f(x+h, y+h) − f(x+h, y) − f(x, y+h) + f(x, y)]/h², whose limit
 *                is f_xy (= f_yx). Evaluated in IEEE double precision. A pure-geometry model: no units.
 * Dynamics:      none.
 * Boundary:      f and every derivative are STORED closed forms (checked against centralDiff in the tests, and against
 *                sympy on 2026-11-30: f_xy of x·e^{xy} is x(2 + xy)e^{xy}). `dirDeriv` is the formula ∇f·û, which is
 *                valid for these presets because their partials are continuous (10.3 proves why); `quotient` is the
 *                definition's finite quotient and only approaches it.
 * Ignored:       presets whose partials fail to be continuous (they are PlaneLab's, 10.3); rigour.
 * Valid when:    every real (x, y): the presets are smooth on the whole plane; h ≠ 0 for `quotient` and `mixedQuotient`;
 *                the figure keeps h in [0.001, 1], where the mixed quotient loses about 6 of its 16 digits to
 *                cancellation (error ≈ 10⁻¹⁶·|f|/h² ≈ 10⁻⁹ at h = 10⁻³: invisible in a 4-figure readout).
 * Failure modes: none inside the validity range; at |∇f| = 0 every direction has D_û f = 0.
 */

import { polyTex, texToText, numTex, type Eq, type Win } from '~/math/levels';

export type Vec2 = [number, number];
export type SpId = 'bowl' | 'poly' | 'x2y' | 'xexp' | 'wave';

export interface SlicePreset {
  id: SpId;
  /** f(x, y) as tex */
  tex: string;
  /** the Hebrew name */
  text: string;
  /** f in unicode (a select option) */
  plain: string;
  f: (x: number, y: number) => number;
  fx: (x: number, y: number) => number;
  fy: (x: number, y: number) => number;
  fxx: (x: number, y: number) => number;
  fxy: (x: number, y: number) => number;
  fyy: (x: number, y: number) => number;
  /** the stored derivatives as tex */
  d: { fx: string; fy: string; fxx: string; fxy: string; fyy: string };
  /** x0, x1, y0, y1 */
  window: Win;
  /** the default point */
  a0: Vec2;
  /** the contour map's levels are k·step (offset 0) */
  step: number;
  /** the section's formula: axis 'x' differentiates in x with y = at held (z = f(x, at)); axis 'y' the other way */
  sectionEq: (axis: 'x' | 'y', at: number) => Eq;
}

/** a coefficient in front of a letter: 1 is dropped, −1 is a bare minus */
const coef = (k: number) => (Math.abs(k - 1) < 1e-12 ? '' : Math.abs(k + 1) < 1e-12 ? '-' : numTex(k));
const eq = (tex: string): Eq => ({ tex, text: texToText(tex) });
const sp = (p: Omit<SlicePreset, 'plain'>): SlicePreset => ({ ...p, plain: texToText(p.tex) });

export const SP: Record<SpId, SlicePreset> = {
  bowl: sp({
    id: 'bowl',
    tex: '10-x^2-4y^2',
    text: 'קערה הפוכה',
    f: (x, y) => 10 - x * x - 4 * y * y,
    fx: (x) => -2 * x,
    fy: (_x, y) => -8 * y,
    fxx: () => -2,
    fxy: () => 0,
    fyy: () => -8,
    d: { fx: '-2x', fy: '-8y', fxx: '-2', fxy: '0', fyy: '-8' },
    window: [-3, 3, -3, 3],
    a0: [1, 1],
    step: 4,
    sectionEq: (axis, at) => eq(axis === 'x' ? `z=${polyTex([[10 - 4 * at * at, ''], [-1, 'x^2']])}` : `z=${polyTex([[10 - at * at, ''], [-4, 'y^2']])}`),
  }),
  poly: sp({
    id: 'poly',
    tex: 'x^2+3xy',
    text: 'פולינום',
    f: (x, y) => x * x + 3 * x * y,
    fx: (x, y) => 2 * x + 3 * y,
    fy: (x) => 3 * x,
    fxx: () => 2,
    fxy: () => 3,
    fyy: () => 0,
    d: { fx: '2x+3y', fy: '3x', fxx: '2', fxy: '3', fyy: '0' },
    window: [-3, 3, -3, 3],
    a0: [1, -1],
    step: 3,
    sectionEq: (axis, at) => eq(axis === 'x' ? `z=${polyTex([[1, 'x^2'], [3 * at, 'x']])}` : `z=${polyTex([[at * at, ''], [3 * at, 'y']])}`),
  }),
  x2y: sp({
    id: 'x2y',
    tex: 'x^2y',
    text: 'x²y',
    f: (x, y) => x * x * y,
    fx: (x, y) => 2 * x * y,
    fy: (x) => x * x,
    fxx: (_x, y) => 2 * y,
    fxy: (x) => 2 * x,
    fyy: () => 0,
    d: { fx: '2xy', fy: 'x^2', fxx: '2y', fxy: '2x', fyy: '0' },
    window: [-3, 3, -3, 3],
    a0: [1, 2],
    step: 3,
    sectionEq: (axis, at) => eq(axis === 'x' ? `z=${polyTex([[at, 'x^2']])}` : `z=${polyTex([[at * at, 'y']])}`),
  }),
  xexp: sp({
    id: 'xexp',
    tex: 'xe^{xy}',
    text: 'x·e^(xy)',
    f: (x, y) => x * Math.exp(x * y),
    fx: (x, y) => (1 + x * y) * Math.exp(x * y),
    fy: (x, y) => x * x * Math.exp(x * y),
    fxx: (x, y) => y * (2 + x * y) * Math.exp(x * y),
    fxy: (x, y) => x * (2 + x * y) * Math.exp(x * y),
    fyy: (x, y) => x ** 3 * Math.exp(x * y),
    d: { fx: '(1+xy)e^{xy}', fy: 'x^2e^{xy}', fxx: 'y(2+xy)e^{xy}', fxy: 'x(2+xy)e^{xy}', fyy: 'x^3e^{xy}' },
    window: [-1.5, 1.5, -1.5, 1.5],
    a0: [1, 0],
    step: 1,
    sectionEq: (axis, at) =>
      axis === 'x' ? eq(Math.abs(at) < 1e-12 ? 'z=x' : `z=xe^{${coef(at)}x}`) : eq(Math.abs(at) < 1e-12 ? 'z=0' : `z=${coef(at)}e^{${coef(at)}y}`),
  }),
  wave: sp({
    id: 'wave',
    tex: '\\sin x \\cos y',
    text: 'גל',
    f: (x, y) => Math.sin(x) * Math.cos(y),
    fx: (x, y) => Math.cos(x) * Math.cos(y),
    fy: (x, y) => -Math.sin(x) * Math.sin(y),
    fxx: (x, y) => -Math.sin(x) * Math.cos(y),
    fxy: (x, y) => -Math.cos(x) * Math.sin(y),
    fyy: (x, y) => -Math.sin(x) * Math.cos(y),
    d: { fx: '\\cos x\\cos y', fy: '-\\sin x\\sin y', fxx: '-\\sin x\\cos y', fxy: '-\\cos x\\sin y', fyy: '-\\sin x\\cos y' },
    window: [-3.2, 3.2, -3.2, 3.2],
    a0: [0.5, 0.5],
    step: 0.25,
    sectionEq: (axis, at) =>
      axis === 'x' ? eq(`z=${numTex(Math.cos(at))}\\cdot \\sin x`) : eq(`z=${numTex(Math.sin(at))}\\cdot \\cos y`),
  }),
};

export const SP_IDS: SpId[] = ['bowl', 'poly', 'x2y', 'xexp', 'wave'];
export const isSpId = (s: unknown): s is SpId => typeof s === 'string' && s in SP;

const RAD = Math.PI / 180;
/** the unit vector at angle `deg` from the positive x axis */
export const unit = (deg: number): Vec2 => [Math.cos(deg * RAD), Math.sin(deg * RAD)];

/** ∇f(x, y) = (f_x, f_y) */
export const grad = (id: SpId, x: number, y: number): Vec2 => [SP[id].fx(x, y), SP[id].fy(x, y)];

/** D_û f(a) = ∇f(a)·û for û at `deg` degrees (the formula; the definition's quotient is `quotient`) */
export function dirDeriv(id: SpId, a: Vec2, deg: number): number {
  const g = grad(id, a[0], a[1]);
  const u = unit(deg);
  return g[0] * u[0] + g[1] * u[1];
}

/** the slice φ(t) = f(a + t·û) */
export function sliceAt(id: SpId, a: Vec2, deg: number, t: number): number {
  const u = unit(deg);
  return SP[id].f(a[0] + t * u[0], a[1] + t * u[1]);
}

/** (φ(h) − φ(0))/h: the difference quotient of the slice, which tends to D_û f(a) as h → 0 (error ∝ h) */
export const quotient = (id: SpId, a: Vec2, deg: number, h: number): number => (sliceAt(id, a, deg, h) - sliceAt(id, a, deg, 0)) / h;

/** [f(x+h, y+h) − f(x+h, y) − f(x, y+h) + f(x, y)]/h²: tends to f_xy(a) = f_yx(a) as h → 0 (error ∝ h) */
export function mixedQuotient(id: SpId, a: Vec2, h: number): number {
  const f = SP[id].f;
  const [x, y] = a;
  return (f(x + h, y + h) - f(x + h, y) - f(x, y + h) + f(x, y)) / (h * h);
}

/** the slope the `partial` mode shows: f_x(a) for axis 'x', f_y(a) for axis 'y' */
export const partialSlope = (id: SpId, axis: 'x' | 'y', a: Vec2): number => (axis === 'x' ? SP[id].fx(a[0], a[1]) : SP[id].fy(a[0], a[1]));
