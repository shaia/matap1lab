/**
 * MODEL SPECIFICATION: differentiability of a function of two variables as "a graph that flattens onto a plane when
 * you zoom in" (lesson 10.3), and the tangent plane.
 *
 * Models:        a registry TP of functions f(x, y) of two variables, each with its EXACT closed-form partials f_x, f_y
 *                (null where a partial does not exist), a default point a0, and a stored predicate differentiable(x, y).
 *                f is differentiable at a when f(a + (h, k)) = f(a) + f_x(a)·h + f_y(a)·k + ψ(h, k) with
 *                ψ(h, k)/√(h² + k²) → 0 as (h, k) → 0 (the notes' definition); then z = f(a) + f_x(a)(x − a₁) +
 *                f_y(a)(y − a₂) is the tangent plane and (f_x, f_y, −1) is its normal.
 * Presets:       paraboloid x² + y², xy² (the notes' example, a₀ = (1, 2): ψ = k² + 4hk + hk² exactly), sin x cos y
 *                (smooth, differentiable everywhere); and three that fail at the origin only:
 *                  cone    √(x² + y²)      no partials at the origin ((f(h,0) − f(0,0))/h = |h|/h has two one-sided limits);
 *                  fold    xy/√(x² + y²)   (0 at the origin): continuous, f_x = f_y = 0 there, but |ψ|/r = |sin θ cos θ|,
 *                                          whose supremum over a circle is exactly ½ for EVERY radius: the graph does not
 *                                          flatten (it is homogeneous of degree 1, so zooming leaves its shape unchanged);
 *                  propeller xy/(x² + y²) (0 at the origin): f_x = f_y = 0 there, not even continuous: |ψ|/r = |sin θ cos θ|/r,
 *                                          whose supremum over the circle of radius w is 1/(2w): it GROWS like 1/w.
 * Zoom:          the patch of the graph over the square a ± w, shown at a fixed screen size, is the function
 *                  g(X, Y) = (f(a₁ + wX, a₂ + wY) − f(a)) / w,  (X, Y) ∈ [−1, 1]²
 *                (all three axes zoomed by the same factor 1/w, the point (a, f(a)) at the origin). For a differentiable f,
 *                g(X, Y) → f_x X + f_y Y uniformly as w → 0, with error ≤ C·w: the graph flattens onto its tangent plane. For
 *                the fold g does not depend on w at all.
 * Probes:        zoomSup(id, a, w) is the largest value of |ψ|/r over 360 sampled points of the circle of radius w: a numerical
 *                probe (never a proof). For fold and propeller the preset stores the exact supremum (supClosed).
 * Ignored:       second-order structure; the registry never differentiates numerically (centralDiff is used by tests only).
 * Valid when:    (x, y) is a finite point; at the origin of the last three presets the stored value is 0 (their definition).
 *
 * Drives the figure PlaneLab (src/sims/PlaneLab.tsx).
 */

export type TpId = 'paraboloid' | 'xy2' | 'wave' | 'cone' | 'fold' | 'propeller';
export const TP_IDS: readonly TpId[] = ['paraboloid', 'xy2', 'wave', 'cone', 'fold', 'propeller'];
export const SMOOTH_IDS: readonly TpId[] = ['paraboloid', 'xy2', 'wave'];

export type Pt = readonly [number, number];

export interface TpPreset {
  readonly id: TpId;
  /** f(x, y) = … as TeX */
  readonly tex: string;
  /** the formula as plain text (select options, captions) */
  readonly formula: string;
  /** a Hebrew name */
  readonly text: string;
  readonly f: (x: number, y: number) => number;
  /** the partial derivatives; null where the partial does not exist */
  readonly fx: (x: number, y: number) => number | null;
  readonly fy: (x: number, y: number) => number | null;
  readonly a0: Pt;
  /** the stored predicate: is f differentiable at (x, y)? (false only at the origin for cone, fold, propeller) */
  readonly differentiable: (x: number, y: number) => boolean;
  /** differentiable everywhere */
  readonly smooth: boolean;
  /** a Hebrew note on why the tangent plane fails (shown at a point where differentiable is false) */
  readonly note: string;
  /** the exact tangent plane at a0 (null where it does not exist): f(a0), f_x, f_y and the plane as TeX */
  readonly a0Plane: { readonly z0: number; readonly fx: number; readonly fy: number; readonly tex: string } | null;
  /** the exact supremum of |ψ|/r over the circle of radius w about the origin, where the preset has one at its origin */
  readonly supClosed: ((w: number) => number) | null;
}

const atOrigin = (x: number, y: number) => Math.hypot(x, y) < 1e-12;

/** the closed form of ψ for xy² at (1, 2): f(1 + h, 2 + k) − (4 + 4h + 4k) */
export const xy2Psi = (h: number, k: number): number => k * k + 4 * h * k + h * k * k;

export const TP: Record<TpId, TpPreset> = {
  paraboloid: {
    id: 'paraboloid',
    tex: 'f(x,y)=x^2+y^2',
    formula: 'x² + y²',
    text: 'פרבולואיד',
    f: (x, y) => x * x + y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => 2 * y,
    a0: [1, 1],
    differentiable: () => true,
    smooth: true,
    note: 'גזירה בכל נקודה: הגרף מתיישר על המישור המשיק.',
    a0Plane: { z0: 2, fx: 2, fy: 2, tex: 'z=2x+2y-2' },
    supClosed: null,
  },
  xy2: {
    id: 'xy2',
    tex: 'f(x,y)=xy^2',
    formula: 'xy²',
    text: 'הדוגמה מהסיכומים',
    f: (x, y) => x * y * y,
    fx: (_x, y) => y * y,
    fy: (x, y) => 2 * x * y,
    a0: [1, 2],
    differentiable: () => true,
    smooth: true,
    note: 'גזירה בכל נקודה: הגרף מתיישר על המישור המשיק.',
    a0Plane: { z0: 4, fx: 4, fy: 4, tex: 'z=4x+4y-8' },
    supClosed: null,
  },
  wave: {
    id: 'wave',
    tex: 'f(x,y)=\\sin x\\cos y',
    formula: 'sin x · cos y',
    text: 'גל',
    f: (x, y) => Math.sin(x) * Math.cos(y),
    fx: (x, y) => Math.cos(x) * Math.cos(y),
    fy: (x, y) => -Math.sin(x) * Math.sin(y),
    a0: [Math.PI / 4, Math.PI / 4],
    differentiable: () => true,
    smooth: true,
    note: 'גזירה בכל נקודה: הגרף מתיישר על המישור המשיק.',
    a0Plane: { z0: 0.5, fx: 0.5, fy: -0.5, tex: 'z=\\frac{x-y+1}{2}' },
    supClosed: null,
  },
  cone: {
    id: 'cone',
    tex: 'f(x,y)=\\sqrt{x^2+y^2}',
    formula: '√(x² + y²)',
    text: 'חרוט',
    f: (x, y) => Math.hypot(x, y),
    fx: (x, y) => (atOrigin(x, y) ? null : x / Math.hypot(x, y)),
    fy: (x, y) => (atOrigin(x, y) ? null : y / Math.hypot(x, y)),
    a0: [0, 0],
    differentiable: (x, y) => !atOrigin(x, y),
    smooth: false,
    note: 'בראש החרוט אין נגזרות חלקיות: לאורך ציר x המנה (f(h, 0) − f(0, 0))/h שווה ל-|h|/h, ולה שני גבולות חד-צדדיים שונים. הגרף נשאר חרוט בכל הגדלה.',
    a0Plane: null,
    supClosed: null,
  },
  fold: {
    id: 'fold',
    tex: 'f(x,y)=\\dfrac{xy}{\\sqrt{x^2+y^2}}',
    formula: 'xy/√(x² + y²)',
    text: 'קפל',
    f: (x, y) => (atOrigin(x, y) ? 0 : (x * y) / Math.hypot(x, y)),
    fx: (x, y) => (atOrigin(x, y) ? 0 : y ** 3 / Math.hypot(x, y) ** 3),
    fy: (x, y) => (atOrigin(x, y) ? 0 : x ** 3 / Math.hypot(x, y) ** 3),
    a0: [0, 0],
    differentiable: (x, y) => !atOrigin(x, y),
    smooth: false,
    note: 'בראשית הפונקציה רציפה והנגזרות החלקיות קיימות ושוות 0, אבל הפער מהמישור z = 0 הוא בגודל קבוע ביחס ל-r (לאורך הכיוון θ הוא |sin θ cos θ|, ולכן עד ½): הגרף לא מתיישר.',
    a0Plane: null,
    supClosed: () => 0.5,
  },
  propeller: {
    id: 'propeller',
    tex: 'f(x,y)=\\dfrac{xy}{x^2+y^2}',
    formula: 'xy/(x² + y²)',
    text: 'מדחף',
    f: (x, y) => (atOrigin(x, y) ? 0 : (x * y) / (x * x + y * y)),
    fx: (x, y) => (atOrigin(x, y) ? 0 : (y * (y * y - x * x)) / (x * x + y * y) ** 2),
    fy: (x, y) => (atOrigin(x, y) ? 0 : (x * (x * x - y * y)) / (x * x + y * y) ** 2),
    a0: [0, 0],
    differentiable: (x, y) => !atOrigin(x, y),
    smooth: false,
    note: 'בראשית הנגזרות החלקיות קיימות ושוות 0, אבל הפונקציה אפילו לא רציפה: לאורך הכיוון θ היא שווה ל-sin θ cos θ, לכל רדיוס, והגרף נקרע.',
    a0Plane: null,
    supClosed: (w) => 1 / (2 * w),
  },
};

export const isTpId = (x: unknown): x is TpId => typeof x === 'string' && (TP_IDS as readonly string[]).includes(x);
export const isSmooth = (id: TpId): boolean => TP[id].smooth;

/** the candidate tangent plane at a: {z0, fx, fy}, or null where a partial does not exist (cone at the origin) */
export function plane(id: TpId, a: Pt): { z0: number; fx: number; fy: number } | null {
  const p = TP[id];
  const fx = p.fx(a[0], a[1]);
  const fy = p.fy(a[0], a[1]);
  if (fx === null || fy === null) return null;
  return { z0: p.f(a[0], a[1]), fx, fy };
}

/** the height of the candidate plane above (x, y) */
export function planeAt(pl: { z0: number; fx: number; fy: number }, a: Pt, x: number, y: number): number {
  return pl.z0 + pl.fx * (x - a[0]) + pl.fy * (y - a[1]);
}

/** ψ(h, k) = f(a + (h, k)) − (f(a) + f_x h + f_y k); null where the candidate plane does not exist */
export function remainder(id: TpId, a: Pt, h: number, k: number): number | null {
  const pl = plane(id, a);
  if (!pl) return null;
  return TP[id].f(a[0] + h, a[1] + k) - (pl.z0 + pl.fx * h + pl.fy * k);
}

/** |ψ(h, k)| / √(h² + k²); null where the candidate plane does not exist or (h, k) = 0 */
export function ratio(id: TpId, a: Pt, h: number, k: number): number | null {
  const r = Math.hypot(h, k);
  const psi = remainder(id, a, h, k);
  if (psi === null || r === 0) return null;
  return Math.abs(psi) / r;
}

/** the largest ratio over 360 sampled points of the circle of radius w about a: a numerical probe */
export function zoomSup(id: TpId, a: Pt, w: number, n = 360): number | null {
  if (!plane(id, a)) return null;
  let best = 0;
  for (let i = 0; i < n; i++) {
    const th = (2 * Math.PI * i) / n;
    const q = ratio(id, a, w * Math.cos(th), w * Math.sin(th));
    if (q !== null && q > best) best = q;
  }
  return best;
}

/** the patch over the square a ± w at fixed size: g(X, Y) = (f(a + w(X, Y)) − f(a))/w on [−1, 1]² */
export function scaledPatch(id: TpId, a: Pt, w: number): (X: number, Y: number) => number {
  const p = TP[id];
  const f0 = p.f(a[0], a[1]);
  return (X, Y) => (p.f(a[0] + w * X, a[1] + w * Y) - f0) / w;
}

/** the zoom factor's log-slider range: w from 10⁻³ to 2 */
export const W_MIN = 0.001;
export const W_MAX = 2;
