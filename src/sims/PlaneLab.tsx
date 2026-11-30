/**
 * PlaneLab (chapter 10.3, differentiability and the tangent plane): two modes on one function f(x, y) of the registry TP.
 * Maths: src/math/tangentplane.ts, whose STORED closed forms of f, f_x, f_y give every value a readout shows; the largest
 * gap between graph and plane on a circle ("זום") is a numerical probe and says so. The left panel is the plane (math
 * space: LTR, x to the right, y up, EQUAL scales on both axes, a contour map with a few labelled levels so the learner
 * can see where f grows); the right panel is the graph z = f(x, y) as a wireframe of sections on a 2D canvas (axonometric,
 * src/sims/core/axo.ts + graph3d.ts, no three.js), turned by dragging on it. Sliders for math quantities are `dir="ltr"`.
 * The two panels are drawn in one canvas side by side on desktop and stacked under 520 px of canvas width (a phone), so
 * nothing overflows sideways. Colour and shape code (never colour alone): the level curves = ink, thin (the level through
 * the point bold, labelled with its value); the point = ink, filled; the tangent plane and its straight level lines =
 * accent (a translucent patch with a 5 × 5 grid; lines dashed and thin); a second point / the point on the plane = a
 * hollow ring; the vertical gap ψ = --eps, thick, with end caps.
 *
 * mode 'zoom' (button "הגדלה"): the patch of the graph over the square a ± w is shown at a FIXED screen size, zoomed
 *     equally in all three axes (X = (x − a₁)/w, Y = (y − a₂)/w, Z = (f − f(a))/w, the point (a, f(a)) at the centre of
 *     the cage), so a differentiable graph visibly flattens onto its tangent plane while `fold` (homogeneous of degree 1:
 *     the same picture at every w), `cone` and `propeller` do not. Left: the contour map of the same square, with the
 *     tangent plane's own (straight, parallel, equally spaced) level lines dashed over it when the plane exists. The plane
 *     patch is drawn only at a point where the preset is differentiable. The 3D window is |Z| ≤ Zc (Zc from the plane's
 *     slope, 1.5 … 3.5): what leaves it is cut, never bridged. w by a log slider (0.001 … 2).
 * mode 'approx' (button "קירוב"; smooth presets only): left, the contour map of a ± 1.3 with a and the step (h, k) as an
 *     arrow to a + (h, k) (ink, open head; drag anywhere on the plane, h and k snap to 0.01 and stay in [−1, 1]; the
 *     dashed square is that range). Right: the graph, the point on the graph above a + (h, k) (filled), the point on the
 *     tangent plane above it (hollow) and the vertical gap ψ between them (bold --eps). When the graph is steep the z
 *     axis is drawn shrunk by a printed factor (data-readout="zscale"): the numbers are never scaled.
 *
 * Props (defaults): id (required); mode ('zoom'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f (a TP id: paraboloid, xy2, wave, cone, fold, propeller; 'paraboloid'; in `approx` only paraboloid, xy2, wave);
 * a ([x, y]; the preset's a0); w (1, 0.001 ≤ w ≤ 2); h (0.5), k (0.5) (in [−1, 1], 0.01); az (30), el (28; 5 … 80).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new f without `a` puts `a` at
 * that preset's a0 (the same f keeps `a`); a mode switch to `approx` with a non-smooth f changes f to paraboloid. A step and
 * the reset button ("איפוס") end any drag. A state set by a step never ticks a task, and a state that already had a task's
 * property when a step or reset made it must be left and found again (rotation counts from the view at the last step,
 * reset or mode change; zm-fold counts from the largest w since). The learner can also pick the function from a select
 * "הפונקציה".
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or button):
 *   zoom:   zm-in (a smooth preset, w ≤ 0.01), zm-fold (preset fold, w ≤ 1/100 of the largest w since the last step / reset /
 *           preset change), zm-rotate (the view turned by ≥ 30° in azimuth or elevation)
 *   approx: ap-small (0 < √(h² + k²) ≤ 0.05), ap-ratio (the learner's step lengths pass through three lengths, each half the
 *           one before within 20%: the chain restarts when the length grows by more than 20% of the last link)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "הגדלה", "קירוב"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    the function "הפונקציה" (option values are the TP ids)
 *   [data-control="w"] input          zoom: log10 w (−3 … log10 2, step 0.01)
 *   [data-control="h"], [data-control="k"] input   approx: h, k (−1 … 1, step 0.01)
 *   [data-control="az"], [data-control="el"] input the view (0 … 359 and 5 … 80, step 1)
 *   canvas                            drag on the right panel turns the view; drag on the left panel (approx) moves the step;
 *                                     ←/→ turn the view by 5° (↑/↓ tilt it)
 *   [data-readout=…]                  zoom: fn, point, w, partials (when the partials exist), plane (differentiable), sup (the
 *                                     candidate plane exists), none (not differentiable at a) and note
 *                                     approx: fn, point, step, df-big (Δf), df (df), psi, ratio, zscale (only when shrunk)
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { SMOOTH_IDS, TP, TP_IDS, W_MAX, W_MIN, isSmooth, isTpId, plane, remainder, scaledPatch, zoomSup, type Pt, type TpId } from '~/math/tangentplane';
import type { Vec3 } from '~/math/vec';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines } from './core/contour';
import { sci } from './core/format';
import { chevron, withAlpha } from './core/ink';
import { drawWire, graphWire, type GraphBox } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './PlaneLab.css';

export type PlaneMode = 'zoom' | 'approx';

export interface PlaneLabProps {
  id: string;
  mode?: PlaneMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: PlaneMode[];
  /** a TP id */
  f?: string;
  a?: readonly [number, number];
  w?: number;
  h?: number;
  k?: number;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: PlaneMode;
  f: TpId;
  a: Pt;
  w: number;
  h: number;
  k: number;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'zm-in': `בחרו פונקציה גזירה והקטינו את ${ltr('w')} ל-0.01 לפחות. מה קורה לגרף, ומה קורה לקווי הגובה בצד?`,
  'zm-fold': `בחרו את ${ltr('xy/√(x² + y²)')} והקטינו את ${ltr('w')} פי 100 לפחות. האם הגרף מתיישר? כמה משתנה הפער הגדול ביותר?`,
  'zm-rotate': 'סובבו את המבט ב-30 מעלות לפחות (בגרירה על הגרף, בפסים או בחיצים). האם הגרף הקטן נראה כמישור גם מהצד?',
  'ap-small': `גררו את ראש החץ כך שאורך הצעד ${ltr('√(h² + k²)')} יהיה 0.05 לכל היותר. מה קורה לפער ${ltr('ψ')}?`,
  'ap-ratio': `קצרו את הצעד שלוש פעמים, כל פעם בערך לחצי מהאורך הקודם. מה קורה ליחס ${ltr('|ψ|/√(h² + k²)')} בכל פעם?`,
};

const MODE_LABEL: Record<PlaneMode, string> = { zoom: 'הגדלה', approx: 'קירוב' };

const DEFAULT_AZ = 30;
const DEFAULT_EL = 28;
const EL_MIN = 5;
const EL_MAX = 80;
const E = 1.3;
const ROTATE_TASK = 30;
const SMALL_STEP = 0.05;
const TAU = 2 * Math.PI;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
/** a coordinate: three decimals at most, trailing zeros dropped */
const coord = (x: number) => {
  if (Number.isNaN(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
const wrapAz = (a: number) => ((a % 360) + 360) % 360;
const azDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const fixW = (w: number) => clamp(Number(w.toPrecision(3)), W_MIN, W_MAX);
const fixHK = (v: number) => clamp(roundTo(v, 0.01), -1, 1);
const fixEl = (v: number) => clamp(Math.round(v), EL_MIN, EL_MAX);
const wLog = (w: number) => Math.log10(w);
const aOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);

/* ---- canvas helpers */
function haloText(ctx: CanvasRenderingContext2D, p: Palette, s: string, x: number, y: number, o: { font: string; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline }) {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = o.font;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.base ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = withAlpha(p.paper, 0.9);
  ctx.strokeText(s, x, y);
  ctx.fillStyle = o.color ?? p.ink;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.3, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string, width = 2.2) {
  ctx.save();
  ctx.fillStyle = paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
/** a thin solid shaft with an OPEN (chevron) head: the shape of a direction or step, never of a gradient */
function openArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.8) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width);
  chevron(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(10, L * 0.5), color);
}

/** the plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }, digits: number): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(v.toFixed(digits));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: 'x', ticks: niceTicks(win.x[0], win.x[1], 4), format }, { min: win.y[0], max: win.y[1], label: 'y', ticks: niceTicks(win.y[0], win.y[1], 4), format });
}

function layout(w: number, h: number): { left: Box; right: Box } {
  if (w >= 520) {
    const split = Math.round(w * 0.44);
    return { left: { x: 54, y: 10, w: Math.max(1, split - 62), h: Math.max(1, h - 46) }, right: { x: split, y: 4, w: Math.max(1, w - split - 6), h: Math.max(1, h - 8) } };
  }
  const unit = (h - 6) / 2.1;
  return { left: { x: 46, y: 8, w: Math.max(1, w - 58), h: Math.max(1, unit - 8 - 28) }, right: { x: 6, y: 6 + unit, w: Math.max(1, w - 12), h: Math.max(1, 1.1 * unit - 4) } };
}

const niceStep = (x: number) => {
  const mag = 10 ** Math.floor(Math.log10(x));
  const f = x / mag;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * mag;
};

/** levels of f over a window: equal steps, one of them through f0 (so the level of the point is drawn bold) */
function levelSetup(f: (x: number, y: number) => number, win: { x: readonly [number, number]; y: readonly [number, number] }, f0: number) {
  let lo = Infinity;
  let hi = -Infinity;
  const n = 20;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const v = f(win.x[0] + ((win.x[1] - win.x[0]) * i) / n, win.y[0] + ((win.y[1] - win.y[0]) * j) / n);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  }
  if (!(hi - lo > 1e-12)) return null;
  const step = niceStep((hi - lo) / 8);
  const q = f0 / step;
  return { step, off: q - Math.floor(q), k0: Math.floor(q) };
}

/** the contour map of f over `pl`, level through f0 bold; every other level thin and a few labelled with the value of f */
function drawContours(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, f: (x: number, y: number) => number, f0: number) {
  const win = { x: [pl.x.min, pl.x.max] as const, y: [pl.y.min, pl.y.max] as const };
  const ls = levelSetup(f, win, f0);
  if (!ls) return;
  const lines = contourLines(f, { xmin: win.x[0], xmax: win.x[1], ymin: win.y[0], ymax: win.y[1] }, { nx: 90, ny: 90, step: ls.step, offset: ls.off });
  ctx.save();
  ctx.beginPath();
  ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
  ctx.clip();
  const longest = new Map<number, { pts: [number, number][]; len: number }>();
  for (const ln of lines) {
    const bold = ln.k === ls.k0;
    const pts = ln.points.map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]);
    ctx.strokeStyle = bold ? p.ink : withAlpha(p.ink, 0.5);
    ctx.lineWidth = bold ? 2.8 : 1.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
    ctx.stroke();
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const best = longest.get(ln.k);
    if (!best || len > best.len) longest.set(ln.k, { pts, len });
  }
  for (const [k, v] of longest) {
    if ((k - ls.k0) % 2 !== 0 || v.len < 46) continue;
    const m = v.pts[Math.floor(v.pts.length / 2)];
    haloText(ctx, p, minus(sci((k + ls.off) * ls.step, 5)), m[0], m[1], { font: `600 10px ${p.fontUi}`, color: k === ls.k0 ? p.ink : p.ink2 });
  }
  ctx.restore();
  return ls;
}

/** the straight level lines of the plane z = f0 + fx(x − a₁) + fy(y − a₂) with the same step as the map's, dashed accent */
function drawPlaneLevels(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, a: Pt, fx: number, fy: number, step: number) {
  const m = Math.hypot(fx, fy);
  if (m < 1e-9 || step <= 0) return;
  const L = (pl.x.max - pl.x.min + pl.y.max - pl.y.min) * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
  ctx.clip();
  const reach = Math.hypot(pl.x.max - pl.x.min, pl.y.max - pl.y.min) / 2;
  const nmax = Math.min(40, Math.ceil((reach * m) / step));
  for (let q = -nmax; q <= nmax; q++) {
    // fx(x − a₁) + fy(y − a₂) = q·step : the point at distance q·step/m along ∇f, direction ⟂ ∇f
    const cx = a[0] + (fx * q * step) / (m * m);
    const cy = a[1] + (fy * q * step) / (m * m);
    const tx = -fy / m;
    const ty = fx / m;
    line(ctx, pl.px(cx - tx * L), pl.py(cy - ty * L), pl.px(cx + tx * L), pl.py(cy + ty * L), withAlpha(p.accent, q === 0 ? 0.95 : 0.75), q === 0 ? 1.8 : 1.2, [5, 4]);
  }
  ctx.restore();
}

/* ---- 3D scene: a cage (a box with the axes at one corner) in the axonometric view */
interface Scene {
  px: (q: Vec3) => [number, number, number];
  R: number;
}
function makeScene(ctx: CanvasRenderingContext2D, p: Palette, box: Box, az: number, el: number, ex: number, zc: number, labels: [string, string, string]): Scene {
  const R = Math.hypot(ex, ex, zc);
  const f = makeProjector(camera(az, el), { cx: box.x + box.w / 2, cy: box.y + box.h / 2, scale: (0.43 * Math.min(box.w, box.h)) / R });
  const px = (q: Vec3) => f(q);
  const xy = (q: Vec3): [number, number] => {
    const r = px(q);
    return [r[0], r[1]];
  };
  const cs: Vec3[] = [];
  for (const x of [-ex, ex]) for (const y of [-ex, ex]) for (const z of [-zc, zc]) cs.push([x, y, z]);
  const edge = (i: number, j: number) => line(ctx, ...xy(cs[i]), ...xy(cs[j]), withAlpha(p.ink2, 0.3), 1);
  [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => edge(i, j));
  // the floor, faintly filled
  ctx.save();
  ctx.fillStyle = withAlpha(p.ink2, 0.06);
  ctx.beginPath();
  ([[-ex, -ex], [ex, -ex], [ex, ex], [-ex, ex]] as const).forEach(([x, y], i) => {
    const q = xy([x, y, -zc]);
    if (i === 0) ctx.moveTo(q[0], q[1]);
    else ctx.lineTo(q[0], q[1]);
  });
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const o: Vec3 = [-ex, -ex, -zc];
  const tips: [Vec3, string][] = [
    [[ex, -ex, -zc], labels[0]],
    [[-ex, ex, -zc], labels[1]],
    [[-ex, -ex, zc], labels[2]],
  ];
  const [ox, oy] = xy(o);
  for (const [t, name] of tips) {
    const [tx, ty] = xy(t);
    line(ctx, ox, oy, tx, ty, withAlpha(p.ink2, 0.85), 1.6);
    const l = Math.hypot(tx - ox, ty - oy) || 1;
    haloText(ctx, p, name, tx + ((tx - ox) / l) * 10, ty + ((ty - oy) / l) * 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
  }
  return { px, R };
}

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** the part of the straight segment a–b with |z| ≤ zc, or null */
function clipSegZ(a: Vec3, b: Vec3, zc: number): [Vec3, Vec3] | null {
  const dz = b[2] - a[2];
  if (Math.abs(dz) < 1e-12) return Math.abs(a[2]) <= zc ? [a, b] : null;
  let s1 = (-zc - a[2]) / dz;
  let s2 = (zc - a[2]) / dz;
  if (s1 > s2) [s1, s2] = [s2, s1];
  const lo = Math.max(0, s1);
  const hi = Math.min(1, s2);
  return lo >= hi ? null : [lerp3(a, b, lo), lerp3(a, b, hi)];
}
/** Sutherland–Hodgman: the polygon cut to |z| ≤ zc */
function clipPolyZ(poly: readonly Vec3[], zc: number): Vec3[] {
  const cut = (pts: Vec3[], keep: (q: Vec3) => boolean, at: number): Vec3[] => {
    const out: Vec3[] = [];
    pts.forEach((c, i) => {
      const d = pts[(i + pts.length - 1) % pts.length];
      const cin = keep(c);
      const din = keep(d);
      if (cin !== din) out.push(lerp3(d, c, (at - d[2]) / (c[2] - d[2])));
      if (cin) out.push(c);
    });
    return out;
  };
  return cut(cut([...poly], (q) => q[2] <= zc, zc), (q) => q[2] >= -zc, -zc);
}

/** the tangent plane patch Z = kz(fx X + fy Y) over [−ex, ex]², cut to |Z| ≤ zc: fill and a 5 × 5 grid */
function drawPlanePatch(ctx: CanvasRenderingContext2D, p: Palette, sc: Scene, ex: number, zc: number, fx: number, fy: number, kz: number) {
  const Z = (X: number, Y: number) => kz * (fx * X + fy * Y);
  const corners: Vec3[] = [[-ex, -ex, Z(-ex, -ex)], [ex, -ex, Z(ex, -ex)], [ex, ex, Z(ex, ex)], [-ex, ex, Z(-ex, ex)]];
  const poly = clipPolyZ(corners, zc);
  if (poly.length >= 3) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    poly.forEach((q, i) => {
      const r = sc.px(q);
      if (i === 0) ctx.moveTo(r[0], r[1]);
      else ctx.lineTo(r[0], r[1]);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const runs: Vec3[][] = [];
  for (let i = 0; i < 5; i++) {
    const c = -ex + (2 * ex * i) / 4;
    for (const seg of [clipSegZ([c, -ex, Z(c, -ex)], [c, ex, Z(c, ex)], zc), clipSegZ([-ex, c, Z(-ex, c)], [ex, c, Z(ex, c)], zc)]) if (seg) runs.push([seg[0], seg[1]]);
  }
  drawWire(ctx, runs, sc.px, [-sc.R, sc.R], { color: p.accent, width: 1.2, alpha: 0.95, fade: 0.35 });
}

interface Hit {
  left: Box | null;
  plot: Plot | null;
  right: Box | null;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function PlaneLab(props: PlaneLabProps) {
  const startMode: PlaneMode = props.mode ?? 'zoom';
  const modes: PlaneMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    let f: TpId = isTpId(props.f) ? props.f : 'paraboloid';
    if (startMode === 'approx' && !isSmooth(f)) f = 'paraboloid';
    const a = aOf(props.a) ?? TP[f].a0;
    return {
      mode: startMode,
      f,
      a,
      w: fixW(props.w ?? 1),
      h: fixHK(props.h ?? 0.5),
      k: fixHK(props.k ?? 0.5),
      az: wrapAz(props.az ?? DEFAULT_AZ),
      el: fixEl(props.el ?? DEFAULT_EL),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const hit = useRef<Hit>({ left: null, plot: null, right: null });
  const drag = useRef<{ kind: 'rot' | 'step'; x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const baseView = useRef({ az: setup.az, el: setup.el });
  const wRef = useRef(setup.w);
  const chain = useRef<number[]>([]);

  const stepLen = (s: Setup) => Math.hypot(s.h, s.k);
  const RULES: Record<string, Rule> = {
    'zm-in': { needs: ['w', 'f', 'a', 'mode'], state: (s) => s.mode === 'zoom' && isSmooth(s.f) && s.w <= 0.01 + 1e-12 },
    'zm-fold': { needs: ['w', 'f', 'mode'], state: (s) => s.mode === 'zoom' && s.f === 'fold' && s.w <= wRef.current / 100 + 1e-12 },
    'zm-rotate': { needs: ['az', 'el'], state: (s) => s.mode === 'zoom' && (azDiff(s.az, baseView.current.az) >= ROTATE_TASK || Math.abs(s.el - baseView.current.el) >= ROTATE_TASK) },
    'ap-small': { needs: ['h', 'k', 'mode'], state: (s) => s.mode === 'approx' && stepLen(s) > 0 && stepLen(s) <= SMALL_STEP + 1e-9 },
    'ap-ratio': { needs: ['h', 'k'], event: true, state: (s) => s.mode === 'approx' && chain.current.length >= 3 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    baseView.current = { az: s.az, el: s.el };
    wRef.current = s.w;
    chain.current = [];
    held.current = new Set((props.tasks ?? []).filter((id) => RULES[id] && !RULES[id].event && RULES[id].state(s, {}, s)));
  };
  const commit = (s: Setup) => {
    cur.current = s;
    setSetup(s);
  };
  useEffect(() => rebase(cur.current), []);

  useEffect(
    () =>
      subscribeSteps(props.id, (st: StepState) => {
        const prev = cur.current;
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as PlaneMode) ? (st.mode as PlaneMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isTpId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          next.a = TP[st.f].a0;
        }
        const sa = aOf(st.a);
        if (sa) next.a = sa;
        if (mode === 'approx' && !isSmooth(next.f)) {
          next.f = 'paraboloid';
          if (!sa) next.a = TP.paraboloid.a0;
        }
        const sw = num(st.w);
        if (sw !== null) next.w = fixW(sw);
        const sh = num(st.h);
        if (sh !== null) next.h = fixHK(sh);
        const sk = num(st.k);
        if (sk !== null) next.k = fixHK(sk);
        const saz = num(st.az);
        if (saz !== null) next.az = wrapAz(saz);
        const sel = num(st.el);
        if (sel !== null) next.el = fixEl(sel);
        drag.current = null;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* ---------------------------------------------------------------- drawing */
  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const tp = TP[s.f];
    const { left, right } = layout(view.w, view.h);
    const hits: Hit = { left: null, plot: null, right };
    hit.current = hits;
    const a = s.a;
    const f0 = tp.f(a[0], a[1]);
    const pl0 = plane(s.f, a);
    const diff = tp.differentiable(a[0], a[1]) && pl0 !== null;

    if (s.mode === 'zoom') {
      const win = { x: [a[0] - s.w, a[0] + s.w] as const, y: [a[1] - s.w, a[1] + s.w] as const };
      const digits = clamp(Math.ceil(-Math.log10(s.w)) + 1, 0, 6);
      const pl = planePlot(left, win, digits);
      hits.left = left;
      hits.plot = pl;
      drawAxes(ctx, pl, p, { grid: false });
      const ls = drawContours(ctx, p, pl, tp.f, f0);
      if (ls && diff && pl0) drawPlaneLevels(ctx, p, pl, a, pl0.fx, pl0.fy, ls.step);
      dot(ctx, pl.px(a[0]), pl.py(a[1]), 5.4, p.ink, p.paper);
      // the patch in 3D
      const zc = clamp((pl0 ? Math.max(Math.abs(pl0.fx), Math.abs(pl0.fy)) : 1) + 0.6, 1.5, 3.5);
      const sc = makeScene(ctx, p, right, s.az, s.el, 1, zc, ['x', 'y', 'z']);
      const g = scaledPatch(s.f, a, s.w);
      const gb: GraphBox = { x0: -1, x1: 1, y0: -1, y1: 1, zMin: -zc, zMax: zc };
      const runs = graphWire(g, gb, { lines: 13, samples: 72 }).flatMap((l) => l.runs);
      drawWire(ctx, runs, sc.px, [-sc.R, sc.R], { color: p.curve, width: 1.1, alpha: 0.9, fade: 0.6 });
      if (diff && pl0) drawPlanePatch(ctx, p, sc, 1, zc, pl0.fx, pl0.fy, 1);
      const c = sc.px([0, 0, 0]);
      dot(ctx, c[0], c[1], 5, p.ink, p.paper);
    } else {
      const win = { x: [a[0] - E, a[0] + E] as const, y: [a[1] - E, a[1] + E] as const };
      const pl = planePlot(left, win, 1);
      hits.left = left;
      hits.plot = pl;
      drawAxes(ctx, pl, p, { grid: false });
      drawContours(ctx, p, pl, tp.f, f0);
      // the allowed range of the step, and the step
      ctx.save();
      ctx.strokeStyle = withAlpha(p.ink2, 0.8);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(pl.px(a[0] - 1), pl.py(a[1] + 1), pl.px(a[0] + 1) - pl.px(a[0] - 1), pl.py(a[1] - 1) - pl.py(a[1] + 1));
      ctx.restore();
      const ax = pl.px(a[0]);
      const ay = pl.py(a[1]);
      const bx = pl.px(a[0] + s.h);
      const by = pl.py(a[1] + s.k);
      openArrow(ctx, ax, ay, bx, by, p.ink, 2);
      ring(ctx, bx, by, 5.5, p.ink, p.paper, 2);
      dot(ctx, ax, ay, 5.4, p.ink, p.paper);
      haloText(ctx, p, 'a', ax - 9, ay + 12, { font: `700 12px ${p.fontUi}` });
      haloText(ctx, p, 'a + (h, k)', bx + (s.h >= 0 ? 10 : -10), by + (s.k >= 0 ? -12 : 14), { font: `600 11px ${p.fontUi}`, align: s.h >= 0 ? 'left' : 'right' });
      // the 3D view
      const fx = pl0?.fx ?? 0;
      const fy = pl0?.fy ?? 0;
      const g = (X: number, Y: number) => tp.f(a[0] + X, a[1] + Y) - f0;
      let M = 0;
      for (let j = 0; j <= 14; j++) {
        for (let i = 0; i <= 14; i++) {
          const X = -E + (2 * E * i) / 14;
          const Y = -E + (2 * E * j) / 14;
          M = Math.max(M, Math.abs(g(X, Y)), Math.abs(fx * X + fy * Y));
        }
      }
      const need = Math.max(1, M * 1.05);
      const zc = Math.min(2.4, need);
      const kz = need > 2.4 ? 2.4 / need : 1;
      const sc = makeScene(ctx, p, right, s.az, s.el, E, zc, ['x', 'y', 'z']);
      const gb: GraphBox = { x0: -E, x1: E, y0: -E, y1: E, zMin: -zc / kz, zMax: zc / kz };
      const runs = graphWire(g, gb, { lines: 13, samples: 72, zScale: kz }).flatMap((l) => l.runs);
      drawWire(ctx, runs, sc.px, [-sc.R, sc.R], { color: p.curve, width: 1.1, alpha: 0.9, fade: 0.6 });
      drawPlanePatch(ctx, p, sc, E, zc, fx, fy, kz);
      const dF = g(s.h, s.k);
      const dL = fx * s.h + fy * s.k;
      const P0 = sc.px([0, 0, 0]);
      const PG = sc.px([s.h, s.k, kz * dF]);
      const PL = sc.px([s.h, s.k, kz * dL]);
      const PF = sc.px([s.h, s.k, -zc]);
      const O = sc.px([0, 0, -zc]);
      line(ctx, O[0], O[1], PF[0], PF[1], withAlpha(p.ink, 0.7), 1.4);
      line(ctx, PF[0], PF[1], PG[0], PG[1], withAlpha(p.ink2, 0.7), 1, [2, 4]);
      line(ctx, PL[0], PL[1], PG[0], PG[1], p.eps, 4.5);
      for (const q of [PL, PG]) line(ctx, q[0] - 5, q[1], q[0] + 5, q[1], p.eps, 2);
      if (Math.hypot(PL[0] - PG[0], PL[1] - PG[1]) > 14) haloText(ctx, p, 'ψ', (PL[0] + PG[0]) / 2 + 10, (PL[1] + PG[1]) / 2, { font: `700 13px ${p.fontUi}`, color: p.eps, align: 'left' });
      dot(ctx, P0[0], P0[1], 4.6, p.ink, p.paper);
      ring(ctx, PL[0], PL[1], 4.6, p.accent, p.paper, 2);
      dot(ctx, PG[0], PG[1], 5.2, p.ink, p.paper);
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.6, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => setNarrow(el.getBoundingClientRect().width < 520);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspect = narrow ? 0.8 : 1.6;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if (patch.mode !== undefined && patch.mode !== prev.mode) {
      baseView.current = { az: next.az, el: next.el };
      chain.current = [];
    }
    if ('f' in patch || 'a' in patch) chain.current = [];
    // the largest w while in fold (zm-fold counts from it)
    wRef.current = next.mode === 'zoom' && next.f === 'fold' && !('f' in patch) ? Math.max(wRef.current, next.w) : next.w;
    // the chain of halving step lengths (ap-ratio)
    if (next.mode === 'approx' && ('h' in patch || 'k' in patch)) {
      const len = stepLen(next);
      const c = chain.current;
      if (len > 0) {
        const last = c.length ? c[c.length - 1] : null;
        if (last === null) c.push(len);
        else if (Math.abs(len - last / 2) <= 0.2 * (last / 2)) c.push(len);
        else if (len > last * 1.2) chain.current = [len];
      }
    }
    for (const id of props.tasks ?? []) {
      const rule = RULES[id];
      if (!rule) continue;
      if (!rule.state(next, patch, prev)) {
        held.current.delete(id);
        continue;
      }
      if (!rule.needs.some((key) => key in patch)) continue;
      if (!rule.event && held.current.has(id)) continue;
      done(id);
    }
  };

  const setW = (w: number) => {
    const nv = fixW(w);
    if (nv !== cur.current.w) apply({ w: nv });
  };
  const setHK = (h: number, k: number) => {
    const nh = fixHK(h);
    const nk = fixHK(k);
    if (nh !== cur.current.h || nk !== cur.current.k) apply({ h: nh, k: nk });
  };
  const setView = (az: number, el: number) => {
    const naz = wrapAz(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };

  /* ---------------------------------------------------------------- pointer */
  const inside = (b: Box | null, x: number, y: number) => !!b && x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const stepFromPointer = (e: PointerEvent) => {
    const pl = hit.current.plot;
    const c = cur.current;
    if (!pl || c.mode !== 'approx') return;
    const wx = pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min);
    const wy = pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min);
    setHK(wx - c.a[0], wy - c.a[1]);
  };
  const onPointerDown = (e: PointerEvent) => {
    const h = hit.current;
    const c = cur.current;
    let kind: 'rot' | 'step' | null = null;
    if (inside(h.right, e.offsetX, e.offsetY)) kind = 'rot';
    else if (c.mode === 'approx' && inside(h.left, e.offsetX, e.offsetY)) kind = 'step';
    if (!kind) return;
    drag.current = { kind, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (kind === 'step') stepFromPointer(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'step') stepFromPointer(e);
    else {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      setView(cur.current.az - dx * 0.5, cur.current.el + dy * 0.4);
    }
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    if (e.key === 'ArrowLeft') setView(c.az - 5, c.el);
    else if (e.key === 'ArrowRight') setView(c.az + 5, c.el);
    else if (e.key === 'ArrowUp') setView(c.az, c.el - 5);
    else if (e.key === 'ArrowDown') setView(c.az, c.el + 5);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    const tp = TP[s.f];
    if (s.mode === 'zoom') {
      const pl = plane(s.f, s.a);
      const sup = pl ? zoomSup(s.f, s.a, s.w) : null;
      return `w = ${fmt(s.w, 3)}${sup === null ? ': אין מישור משיק.' : `: הפער הגדול ביותר חלקי w הוא ${fmt(sup, 3)}.`}`;
    }
    const psi = remainder(s.f, s.a, s.h, s.k);
    return `h = ${fmt(s.h, 3)}, k = ${fmt(s.k, 3)}: ψ = ${psi === null ? '—' : fmt(psi, 3)}. ${tp.formula}`;
  }

  const tp = TP[setup.f];
  const a = setup.a;
  const f0 = tp.f(a[0], a[1]);
  const pl0 = plane(setup.f, a);
  const diff = tp.differentiable(a[0], a[1]) && pl0 !== null;
  const label =
    setup.mode === 'zoom'
      ? `איור חי: הגרף של f(x, y) = ${tp.formula} מעל ריבוע קטן סביב הנקודה a, בהגדלה שווה בשלושת הצירים, ומשמאל קווי הגובה של אותו ריבוע בציר x וציר y בקנה מידה שווה.${diff ? ' המישור המשיק מצויר כמשטח שקוף עם רשת, וקווי הגובה שלו מקווקווים: ככל ש-w קטן הגרף נצמד למישור.' : ' אין כאן מישור משיק: ההגדלה לא מיישרת את הגרף.'}`
      : `איור חי: משמאל קווי הגובה של f(x, y) = ${tp.formula} והצעד (h, k) מהנקודה a, ומימין הגרף, הנקודה שעל הגרף מעל a + (h, k), הנקודה שעל המישור המשיק מעליה והפער האנכי ψ ביניהן.`;

  let readout: ComponentChildren;
  if (setup.mode === 'zoom') {
    const sup = pl0 ? zoomSup(setup.f, a, setup.w) : null;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {tp.formula}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            a = (<b>{coord(a[0])}</b>, <b>{coord(a[1])}</b>), f(a) = <b>{coord(f0)}</b>
          </M>
        </span>
        <span class="q" data-readout="w">
          <M>
            w = <b>{fmt(setup.w, 3)}</b>
          </M>
        </span>
        {pl0 && (
          <span class="q" data-readout="partials">
            <M>
              f<sub>x</sub> = <b>{coord(pl0.fx)}</b>, f<sub>y</sub> = <b>{coord(pl0.fy)}</b>
            </M>
          </span>
        )}
        {diff && pl0 && (
          <span class="rtl-row" data-readout="plane">
            המישור המשיק:{' '}
            <M>
              z = {coord(pl0.z0)} {pl0.fx < 0 ? '−' : '+'} {coord(Math.abs(pl0.fx))}(x − {coord(a[0])}) {pl0.fy < 0 ? '−' : '+'} {coord(Math.abs(pl0.fy))}(y − {coord(a[1])})
            </M>
            , הנורמל <M>(f<sub>x</sub>, f<sub>y</sub>, −1)</M>
          </span>
        )}
        {sup !== null && (
          <span class="rtl-row" data-readout="sup">
            הפער הגדול ביותר בין הגרף למישור על מעגל ברדיוס <M>w</M>, חלקי <M>w</M> (בדיקה נומרית): <M><b>{fmt(sup, 3)}</b></M>
          </span>
        )}
        {!diff && (
          <>
            <span class="rtl-row" data-readout="none">
              <b>אין מישור משיק</b>
            </span>
            <span class="rtl-row" data-readout="note">
              {tp.note}
            </span>
          </>
        )}
      </>
    );
  } else {
    const dF = tp.f(a[0] + setup.h, a[1] + setup.k) - f0;
    const dL = pl0 ? pl0.fx * setup.h + pl0.fy * setup.k : 0;
    const psi = dF - dL;
    const len = Math.hypot(setup.h, setup.k);
    const rt = len > 0 ? Math.abs(psi) / len : null;
    const fxv = pl0?.fx ?? 0;
    const fyv = pl0?.fy ?? 0;
    let Mx = 0;
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= 14; i++) Mx = Math.max(Mx, Math.abs(tp.f(a[0] - E + (2 * E * i) / 14, a[1] - E + (2 * E * j) / 14) - f0), Math.abs(fxv * (-E + (2 * E * i) / 14) + fyv * (-E + (2 * E * j) / 14)));
    const need = Math.max(1, Mx * 1.05);
    const kz = need > 2.4 ? 2.4 / need : 1;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {tp.formula}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            a = (<b>{coord(a[0])}</b>, <b>{coord(a[1])}</b>), f(a) = <b>{coord(f0)}</b>, f<sub>x</sub> = <b>{coord(fxv)}</b>, f<sub>y</sub> = <b>{coord(fyv)}</b>
          </M>
        </span>
        <span class="q" data-readout="step">
          <M>
            (h, k) = (<b>{coord(setup.h)}</b>, <b>{coord(setup.k)}</b>), √(h² + k²) = <b>{fmt(len, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="df-big">
          <M>
            Δf = f(a + (h, k)) − f(a) = <b>{fmt(dF, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="df">
          <M>
            df = f<sub>x</sub>h + f<sub>y</sub>k = <b>{fmt(dL, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="psi">
          <M>
            ψ = Δf − df = <b>{fmt(psi, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="ratio">
          <M>
            |ψ|/√(h² + k²) = <b>{rt === null ? '—' : fmt(rt, 4)}</b>
          </M>
        </span>
        {kz < 1 && (
          <span class="rtl-row" data-readout="zscale">
            בגלל שהגרף תלול, ציר <M>z</M> מצויר מוקטן פי <M>{fmt(1 / kz, 3)}</M> (המספרים לא מוקטנים)
          </span>
        )}
      </>
    );
  }

  const ids: readonly TpId[] = setup.mode === 'approx' ? SMOOTH_IDS : TP_IDS;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'approx' ? 'crosshair' : 'grab'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
        drag.current = null;
        commit(init);
        rebase(init);
        setLive('האיור חזר למצב ההתחלה.');
      }}
      readout={<div class="rtl-q">{readout}</div>}
      controls={
        <>
          {modes.length > 1 && (
            <div class="group" role="group" aria-label="מה מציג האיור">
              {modes.map((m) => (
                <Toggle
                  key={m}
                  label={MODE_LABEL[m]}
                  on={setup.mode === m}
                  onChange={() => {
                    const c = cur.current;
                    if (m === 'approx' && !isSmooth(c.f)) apply({ mode: m, f: 'paraboloid', a: TP.paraboloid.a0 });
                    else apply({ mode: m });
                  }}
                />
              ))}
            </div>
          )}
          <label class="pln-select" data-control="preset">
            <span class="pln-lab">הפונקציה</span>
            <select
              dir="ltr"
              value={setup.f}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isTpId(id) && id !== cur.current.f) {
                  apply({ f: id, a: TP[id].a0 });
                  setLive(describe(cur.current));
                }
              }}
            >
              {ids.map((id) => (
                <option key={id} value={id}>
                  {`f = ${TP[id].formula}`}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'zoom' && (
            <div class="pln-ctl" data-control="w">
              <Slider label="גודל הריבוע w" value={wLog(setup.w)} min={-3} max={Math.log10(W_MAX)} step={0.01} format={() => fmt(setup.w, 3)} onChange={(u) => setW(10 ** u)} />
            </div>
          )}
          {setup.mode === 'approx' && (
            <>
              <div class="pln-ctl" data-control="h">
                <Slider label="הצעד h" value={setup.h} min={-1} max={1} step={0.01} format={(v) => coord(v)} onChange={(v) => setHK(v, cur.current.k)} />
              </div>
              <div class="pln-ctl" data-control="k">
                <Slider label="הצעד k" value={setup.k} min={-1} max={1} step={0.01} format={(v) => coord(v)} onChange={(v) => setHK(cur.current.h, v)} />
              </div>
            </>
          )}
          <div class="pln-ctl" data-control="az">
            <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(v, cur.current.el)} />
          </div>
          <div class="pln-ctl" data-control="el">
            <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(cur.current.az, v)} />
          </div>
        </>
      }
    />
  );
}
