/**
 * LineIntLab (chapter 11.4 line integrals, 11.5 conservative fields): three modes. Maths: src/math/lineint.ts, whose STORED
 * closed forms of the curves r(t), r′(t) (registry LC), the scalar functions (LS) and the fields (LF; rotation, shear, vortex,
 * source and saddle are the closed forms of src/math/vfields.ts) give every value a readout calls exact; the table EX gives
 * the exact value of an integral when the pair is in it. Every integral the figure computes (a Simpson sum, the Riemann sum
 * Σ f(P_i)Δs_i, the running work W(t), the works W₁, W₂ of two paths and of a loop) is a numerical probe and says so ("חישוב
 * נומרי"). The plane panels are math space: LTR, x to the right, y up, EQUAL scales on both axes; sliders for math quantities
 * are `dir="ltr"`. All panels are drawn in one canvas (as GradLab and VelocityLab): `scalar` and `work` put the plane and the
 * graph side by side on desktop and stack them under 520 px of canvas width (a phone); `paths` has one plane panel. The
 * formulas in the readouts are plain text (the stored tex spelled by `texText`, as the chapter-9 and chapter-10 figures do).
 * Colour and shape code (never colour alone): the field's arrows = --curve (ink), thin, filled heads, on a 9 × 9 grid, one
 * factor per field and window (arrowScale), printed (data-readout="scale"); F at the moving point = accent, bold, filled head,
 * and r′ = --limit, dashed shaft, open head, both at one factor per field and curve (pointScale, printed: so their angle and
 * the projection are drawn true and F stays legible where the grid arrows are short); the tangential part of F = a thin accent
 * segment along the tangent line with a dotted drop from F's tip; a curve C = --limit, solid, with chevrons every quarter of its
 * length in its direction (a second path: --limit dashed); the moving point and the points P_i = ink, filled; positive /
 * negative contributions (the traced part of C by the sign of F·r′, the fence, the areas under the graphs) = --pos solid /
 * --neg dashed, a zero contribution ink, dotted; the potential's level curves = ink, faint, labelled; a singular point (vortex,
 * source: the origin) = a hollow ring labelled "לא מוגדר".
 *
 * mode 'scalar' (button "אינטגרל לפי אורך", 11.4): left, the curve cut into n pieces (equal parameter steps; a piecewise curve
 *     shares n among its pieces), the points P_i (parameter midpoints, ink) and over each piece a fence panel of height
 *     k·f(P_i) on the left side of the curve's own direction (pos solid above, neg dashed below; the fence does not move when
 *     the direction is reversed: only the chevrons flip); right, t ↦ f(r(t))|r′(t)| (of −C when reversed) with the area under
 *     it shaded by sign and the parameters of the P_i marked.
 * mode 'work' (button "עבודה", 11.4): left, the field's arrow grid (faint), the curve with chevrons, the moving point r(t) on C
 *     (or on −C: r(a + b − t) when reversed), F(r(t)) bold accent, r′(t) dashed --limit, the tangential part of F, and the part
 *     of C already run coloured by the sign of F·r′; right, t ↦ F(r(t))·r′(t) with the area up to t shaded by sign and the
 *     running work W(τ), τ ≤ t (ink, dashed) ending in a dot at (t, W(t)). On a curve through a singular point of the field
 *     (vortex or source on segment, parab, diagonal, corner) the integral is not defined: the right panel and the readout say
 *     so. Play ("הפעלה" / "עצירה") runs t from its value (from a when it is within 1 % of b) to b in 4 s and stops.
 * mode 'paths' (button "מסלולים", 11.5): one panel: the arrow grid, the points A and B (drag), path 1 = the segment AB
 *     (--limit solid, "1"), path 2 = bezierPath(A, B, bulge) (--limit dashed, "2"); with `levels` (cons, saddle, source) the
 *     potential's level curves; with `loop` a counter-clockwise circle (draggable centre, radius R) replaces the two paths. A
 *     path or loop passing within 0.05 of the origin of vortex / source is not integrated ("—" and a sentence).
 *
 * Props (defaults): id (required); mode ('scalar'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * f (an LS id one, xy, x, y, x2 for scalar: 'xy'; an LF id rotation, shear, vortex, source, saddle, notes, cons for work:
 * 'rotation', and for paths (cons, rotation, shear, vortex, source, saddle): 'cons'; the two kinds are separate states, so a
 * step key f sets the one of its kind); curve (an LC id segment, parab, semicircle, circle, quarter-ellipse, diagonal, corner;
 * 'segment' when the figure starts in scalar or paths, 'semicircle' when it starts in work); n (8; 2…64); reversed (false);
 * t (the curve's start a; clamped to [a, b]); diff (false); A ([−1.5, −1]); B ([1.5, 1]); bulge (0.6; −1.5…1.5); levels
 * (false); loop (false); centre ([0, 0]); R (1; 0.3…2). A, B and centre are clamped to the window [−2.5, 2.5]².
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new curve without t puts t at
 * its start (the same curve keeps t, clamped). A step and the reset button ("איפוס") stop play and end any drag. A state set
 * by a step never ticks a task, and a state that already had a task's property when a step or reset made it must be left and
 * found again. The learner picks the function from a select "הפונקציה" (scalar), the field from "השדה" (work: all seven;
 * paths: its six) and the curve from "העקום" (scalar, work). Only the learner's slider and drag input is snapped (t to 0.01,
 * A, B and centre to 0.1, bulge and R to 0.05); props and step values are only clamped.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button, toggle or play):
 *   scalar: sc-refine (n ≥ 32), sc-flip (the learner presses "היפוך הכיוון")
 *   work:   wk-run (the learner's t has visited both ends of the range, within 1 % of its length, since the last step / reset /
 *           field, curve or direction change; by drag, slider, keys or play), wk-flip (the learner reversed the curve and then
 *           ran it over the whole range as in wk-run), wk-zero (F ⟂ r′ within 2° with |F| > 0.1 at the moving point)
 *   paths:  pa-bend (preset cons, no loop, bulge moved by ≥ 1 from its value at the last step / reset / field or loop change),
 *           pa-rot (preset rotation or shear, no loop, |W₁ − W₂| ≥ 1), pa-hole (preset vortex with loop on: the learner's drag
 *           or slider moves the loop from enclosing the origin to not enclosing it, or back)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "אינטגרל לפי אורך", "עבודה", "מסלולים"; scalar and work: the toggle "היפוך
 *     הכיוון" (aria-pressed); work: the toggle "כתיבה בדיפרנציאלים" (diff), and when motion is allowed (not in still mode)
 *     "הפעלה" and, while playing, "עצירה"; paths: the toggles "קווי גובה" (only for cons, saddle, source) and "מסלול סגור"
 *     (loop); "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    scalar: the function "הפונקציה" (LS ids); work, paths: the field "השדה" (LF ids)
 *   [data-control="curve"] select     scalar, work: the curve "העקום" (LC ids)
 *   [data-control="n"] input          scalar: n (2 … 64, step 1)
 *   [data-control="t"] input          work: t (the curve's range, step 0.01)
 *   [data-control="bulge"] input      paths without loop: bulge (−1.5 … 1.5, step 0.05)
 *   [data-control="R"] input          paths with loop: R (0.3 … 2, step 0.05)
 *   canvas                            work: drag on the plane moves t to the nearest point of the curve, drag on the graph
 *                                     sets t; ←/→ move t by 1/100 of the range (shift: 1/10). paths: drag A or B (within
 *                                     18 px), with loop drag the centre (within the circle); ←/→ change bulge (or R with loop)
 *                                     by 0.05. scalar: ←/→ change n by 1
 *   [data-readout=…]                  scalar: fn, curve, scale, integrand, sum, integral, exact (pair in EX), reversed (when
 *                                     reversed)
 *                                     work: fn, curve, scale, point (t and r(t)), rate (F·r′ at t), angle (between F and r′),
 *                                     running (W(t)), total, exact (pair in EX), diff (with diff), reversed (when reversed),
 *                                     undefined (curve through a singular point; then no running / total / exact)
 *                                     paths: fn, curl (P_y, Q_x and "P_y = Q_x" / "P_y ≠ Q_x"), scale; without loop: ends (A, B),
 *                                     w1, w2, gap (W₁ − W₂), potential (cons, saddle, source: φ(B) − φ(A)); with loop: loop (∮),
 *                                     encloses (vortex, source); undefined (a path within 0.05 of the origin)
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  LC,
  LC_IDS,
  LF,
  LF_IDS,
  LS,
  LS_IDS,
  NEAR_SING,
  PATHS_WINDOW,
  PATH_IDS,
  SCALAR_PAIRS,
  WORK_PAIRS,
  angleFr,
  arrowGrid,
  arrowScale,
  bezierPath,
  cumulative,
  encloses,
  exactFor,
  fenceScale,
  fieldAt,
  isLcId,
  isLfId,
  isLsId,
  loop as loopCurve,
  minDistance,
  nearSingularPath,
  pointScale,
  potentialDiff,
  reversedCurve,
  riemannPieces,
  riemannSum,
  runningWork,
  scalarIntegral,
  segmentPath,
  texText,
  throughSingular,
  work,
  workPieceIntegrand,
  type Curve,
  type LcId,
  type LfId,
  type LsId,
  type Pt,
  type Window,
} from '~/math/lineint';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines } from './core/contour';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './LineIntLab.css';

export type LineIntMode = 'scalar' | 'work' | 'paths';

export interface LineIntLabProps {
  id: string;
  mode?: LineIntMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: LineIntMode[];
  /** an LS id (scalar) or an LF id (work, paths) */
  f?: string;
  /** an LC id */
  curve?: string;
  n?: number;
  reversed?: boolean;
  t?: number;
  diff?: boolean;
  A?: readonly [number, number];
  B?: readonly [number, number];
  bulge?: number;
  levels?: boolean;
  loop?: boolean;
  centre?: readonly [number, number];
  R?: number;
  tasks?: string[];
}

interface Setup {
  mode: LineIntMode;
  fs: LsId;
  fv: LfId;
  curve: LcId;
  n: number;
  reversed: boolean;
  t: number;
  diff: boolean;
  A: Pt;
  B: Pt;
  bulge: number;
  levels: boolean;
  loop: boolean;
  centre: Pt;
  R: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'sc-refine': `הגדילו את מספר החלקים ${ltr('n')} ל-32 לפחות. מה קורה לסכום ${ltr('Σ f(Pᵢ)Δsᵢ')} לעומת האינטגרל?`,
  'sc-flip': 'לחצו על "היפוך הכיוון". מה קורה לחצים הקטנים על העקום, ומה קורה לאינטגרל?',
  'wk-run': `הריצו את ${ltr('t')} לאורך כל התחום (גרירה, פס, מקשי החצים או הפעלה). איך ${ltr('W(t)')} נבנה מהשטח שמתחת לגרף של ${ltr('F·r′')}?`,
  'wk-flip': 'הפכו את כיוון העקום והריצו אותו שוב מתחילתו ועד סופו. מה קרה לעבודה הכוללת?',
  'wk-zero': `מצאו נקודה שבה ${ltr('F')} ניצב ל-${ltr('r′')} (בטווח 2 מעלות) ו-${ltr('|F| > 0.1')}. מה הערך של ${ltr('F·r′')} שם? (אם אין נקודה כזאת, בחרו שדה או עקום אחר.)`,
  'pa-bend': `בשדה ${ltr('(2xy, x² + 1)')} שנו את הכיפוף ביחידה אחת לפחות. מה קורה ל-${ltr('W₂')} לעומת ${ltr('W₁')}?`,
  'pa-rot': `בשדה הסיבובי או בזרם הגזירה הביאו את ${ltr('|W₁ − W₂|')} ל-1 לפחות. מה זה אומר על העבודה סביב המסלול הסגור?`,
  'pa-hole': 'במערבולת, עם המסלול הסגור, הזיזו את המעגל כך שיפסיק להקיף את הראשית (או שיתחיל להקיף אותה). מה קורה לעבודה?',
};

const MODE_LABEL: Record<LineIntMode, string> = { scalar: 'אינטגרל לפי אורך', work: 'עבודה', paths: 'מסלולים' };

const N_MIN = 2;
const N_MAX = 64;
const B_MAX = 1.5;
const R_MIN = 0.3;
const R_MAX = 2;
const T_STEP = 0.01;
const PLAY_SECONDS = 4;
const NEAR_DEG = 2;
const MIN_F = 0.1;
const HIT = 18;
const TAU = 2 * Math.PI;
const CELLS = 9;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number | null, sig = 4) => (x === null || Number.isNaN(x) ? '—' : Math.abs(x) < 1e-10 ? '0' : minus(sci(x, sig)));
const coord = (x: number) => {
  if (Number.isNaN(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
const ptOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const W = PATHS_WINDOW;
const clampPt = (q: Pt): Pt => [clamp(q[0], W.x[0], W.x[1]), clamp(q[1], W.y[0], W.y[1])];
const snapPt = (q: Pt): Pt => clampPt([roundTo(q[0], 0.1), roundTo(q[1], 0.1)]);
const fixN = (v: number) => clamp(Math.round(v), N_MIN, N_MAX);
const fixT = (c: LcId, v: number) => clamp(v, LC[c].range[0], LC[c].range[1]);
const pathField = (f: LfId): LfId => ((PATH_IDS as readonly string[]).includes(f) ? f : 'cons');
/** a product factor in a readout: bracketed unless it is one signless token (2t², √5, t): "(−sin t)·(−sin t)" */
const paren = (x: string) => (/^√\([^()]*\)$/.test(x) || !/[+−\s/]/.test(x) ? x : `(${x})`);

/* ---- canvas helpers (as GradLab) */
function haloText(ctx: CanvasRenderingContext2D, p: Palette, s: string, x: number, y: number, o: { font: string; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline; rtl?: boolean }) {
  ctx.save();
  ctx.direction = o.rtl ? 'rtl' : 'ltr';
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
function polyline(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, width: number, dash: number[] = []) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = dash.length ? 'butt' : 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.stroke();
  ctx.restore();
}
function fillPoly(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string) {
  if (pts.length < 3) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
/** an open V head at (x, y) pointing along (ux, uy) */
function vee(ctx: CanvasRenderingContext2D, x: number, y: number, ux: number, uy: number, size: number, color: string, width = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - ux * size - uy * size * 0.6, y - uy * size + ux * size * 0.6);
  ctx.lineTo(x, y);
  ctx.lineTo(x - ux * size + uy * size * 0.6, y - uy * size - ux * size * 0.6);
  ctx.stroke();
  ctx.restore();
}
/** a dashed shaft with an OPEN head: r′ */
function dashOpenArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.2) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width, [6, 4]);
  vee(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(10, L * 0.5), color, width);
}
/** chevrons along a screen polyline, at 1/8, 3/8, 5/8, 7/8 of its length, pointing along it */
function chevrons(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, size = 8) {
  if (pts.length < 2) return;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1];
  if (L < 20) return;
  let j = 1;
  for (const fr of [1 / 8, 3 / 8, 5 / 8, 7 / 8]) {
    const s = fr * L;
    while (j < pts.length - 1 && cum[j] < s) j++;
    const a = pts[j - 1];
    const b = pts[j];
    const seg = cum[j] - cum[j - 1] || 1;
    const u = (s - cum[j - 1]) / seg;
    const x = a[0] + u * (b[0] - a[0]);
    const y = a[1] + u * (b[1] - a[1]);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    vee(ctx, x + ((b[0] - a[0]) / l) * size * 0.5, y + ((b[1] - a[1]) / l) * size * 0.5, (b[0] - a[0]) / l, (b[1] - a[1]) / l, size, color, 2.2);
  }
}

/** the plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: Window): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: 'x', ticks: niceTicks(win.x[0], win.x[1], 5), format }, { min: win.y[0], max: win.y[1], label: 'y', ticks: niceTicks(win.y[0], win.y[1], 5), format });
}

function layout(w: number, h: number): { left: Box; right: Box } {
  if (w >= 520) {
    const split = Math.round(w * 0.5);
    return { left: { x: 46, y: 10, w: Math.max(1, split - 54), h: Math.max(1, h - 42) }, right: { x: split + 46, y: 14, w: Math.max(1, w - split - 46 - 14), h: Math.max(1, h - 52) } };
  }
  const unit = (h - 6) / 2.1;
  return { left: { x: 42, y: 8, w: Math.max(1, w - 54), h: Math.max(1, unit - 8 - 26) }, right: { x: 42, y: 6 + unit + 4, w: Math.max(1, w - 54), h: Math.max(1, 1.1 * unit - 4 - 34) } };
}

/** screen points of a curve, piece by piece (a break is a sample of both pieces) */
function curvePts(C: Curve, pl: Plot, perPiece = 220, upTo?: number): [number, number][] {
  const out: [number, number][] = [];
  for (const p of C.pieces) {
    const lo = p.range[0];
    const hi = upTo === undefined ? p.range[1] : Math.min(p.range[1], upTo);
    if (hi < lo) break;
    const m = Math.max(2, Math.ceil((perPiece * (hi - lo)) / (p.range[1] - p.range[0] || 1)));
    for (let i = 0; i <= m; i++) {
      const q = p.r(lo + ((hi - lo) * i) / m);
      out.push([pl.px(q[0]), pl.py(q[1])]);
    }
  }
  return out;
}

/** the axis lines x = 0 and y = 0 inside a plane plot, and their names */
function axisLines(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot) {
  const b = pl.box;
  if (pl.y.min < 0 && pl.y.max > 0) line(ctx, b.x, pl.py(0), b.x + b.w, pl.py(0), withAlpha(p.ink2, 0.7), 1.1);
  if (pl.x.min < 0 && pl.x.max > 0) line(ctx, pl.px(0), b.y, pl.px(0), b.y + b.h, withAlpha(p.ink2, 0.7), 1.1);
}

/** a safe work along a path: null when it passes within NEAR_SING of a singular point; more panels near one */
function safeWork(f: LfId, c: Curve): number | null {
  if (nearSingularPath(f, c, NEAR_SING)) return null;
  const sing = LF[f].singular;
  if (sing.length === 0) return work(f, c, false, 2000);
  const d = Math.min(...sing.map((s) => minDistance(c, s, 200)));
  let L = 0;
  let prev = c.r(c.range[0]);
  for (let i = 1; i <= 200; i++) {
    const q = c.r(c.range[0] + ((c.range[1] - c.range[0]) * i) / 200);
    L += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    prev = q;
  }
  return work(f, c, false, clamp(Math.ceil((40 * L) / d), 2000, 20000));
}

interface Hit {
  plane: Plot | null;
  graph: Plot | null;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function LineIntLab(props: LineIntLabProps) {
  const startMode: LineIntMode = props.mode ?? 'scalar';
  const modes: LineIntMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const curve: LcId = isLcId(props.curve) ? props.curve : startMode === 'work' ? 'semicircle' : 'segment';
    const fv0: LfId = isLfId(props.f) ? props.f : startMode === 'paths' ? 'cons' : 'rotation';
    return {
      mode: startMode,
      fs: isLsId(props.f) ? props.f : 'xy',
      fv: startMode === 'paths' ? pathField(fv0) : fv0,
      curve,
      n: fixN(props.n ?? 8),
      reversed: props.reversed ?? false,
      t: fixT(curve, props.t ?? LC[curve].range[0]),
      diff: props.diff ?? false,
      A: clampPt(ptOf(props.A) ?? [-1.5, -1]),
      B: clampPt(ptOf(props.B) ?? [1.5, 1]),
      bulge: clamp(props.bulge ?? 0.6, -B_MAX, B_MAX),
      levels: props.levels ?? false,
      loop: props.loop ?? false,
      centre: clampPt(ptOf(props.centre) ?? [0, 0]),
      R: clamp(props.R ?? 1, R_MIN, R_MAX),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mounted = useMounted();
  const hit = useRef<Hit>({ plane: null, graph: null });
  const drag = useRef<'t-plane' | 't-graph' | 'A' | 'B' | 'centre' | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** the learner's run of t: the visited range, and whether the learner reversed the curve since the last base */
  const run = useRef({ lo: setup.t, hi: setup.t, flipped: false });
  const bendBase = useRef(setup.bulge);

  /* ---------------------------------------------------------------- derived values */
  const pathWorks = (s: Setup) => {
    const f = pathField(s.fv);
    return { W1: safeWork(f, segmentPath(s.A, s.B)), W2: safeWork(f, bezierPath(s.A, s.B, s.bulge)) };
  };
  const loopEncl = (s: Setup) => encloses({ centre: s.centre, R: s.R }, [0, 0]);
  const covered = (s: Setup) => {
    const [a, b] = LC[s.curve].range;
    const tol = 0.01 * (b - a);
    return run.current.lo <= a + tol + 1e-12 && run.current.hi >= b - tol - 1e-12;
  };
  const zeroAt = (s: Setup) => {
    if (s.mode !== 'work' || throughSingular(s.fv, s.curve)) return false;
    const C = s.reversed ? reversedCurve(s.curve) : LC[s.curve];
    const q = C.r(s.t);
    if (LF[s.fv].singular.some((p) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) return false;
    if (Math.hypot(...fieldAt(s.fv, q[0], q[1])) <= MIN_F) return false;
    const ang = angleFr(s.fv, s.curve, s.t, s.reversed);
    return ang !== null && Math.abs(ang - 90) <= NEAR_DEG + 1e-9;
  };

  const RULES: Record<string, Rule> = {
    'sc-refine': { needs: ['n'], state: (s) => s.mode === 'scalar' && s.n >= 32 },
    'sc-flip': { needs: ['reversed'], event: true, state: (s, p, prev) => s.mode === 'scalar' && p.reversed !== undefined && p.reversed !== prev.reversed },
    'wk-run': { needs: ['t'], event: true, state: (s) => s.mode === 'work' && covered(s) },
    'wk-flip': { needs: ['t'], event: true, state: (s) => s.mode === 'work' && run.current.flipped && covered(s) },
    'wk-zero': { needs: ['t', 'fv', 'curve', 'reversed'], state: zeroAt },
    'pa-bend': { needs: ['bulge'], state: (s) => s.mode === 'paths' && s.fv === 'cons' && !s.loop && Math.abs(s.bulge - bendBase.current) >= 1 - 1e-9 },
    'pa-rot': {
      needs: ['bulge', 'A', 'B', 'fv', 'loop'],
      state: (s) => {
        if (s.mode !== 'paths' || s.loop || (s.fv !== 'rotation' && s.fv !== 'shear')) return false;
        const { W1, W2 } = pathWorks(s);
        return W1 !== null && W2 !== null && Math.abs(W1 - W2) >= 1 - 1e-9;
      },
    },
    'pa-hole': {
      needs: ['centre', 'R'],
      event: true,
      state: (s, _p, prev) => s.mode === 'paths' && s.fv === 'vortex' && s.loop && prev.fv === 'vortex' && prev.loop && loopEncl(prev) !== loopEncl(s),
    },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    run.current = { lo: s.t, hi: s.t, flipped: false };
    bendBase.current = s.bulge;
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as LineIntMode) ? (st.mode as LineIntMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isLsId(st.f)) next.fs = st.f;
        if (isLfId(st.f)) next.fv = st.f;
        if (next.mode === 'paths') next.fv = pathField(next.fv);
        const newCurve = isLcId(st.curve) && st.curve !== prev.curve;
        if (isLcId(st.curve)) next.curve = st.curve;
        next.t = fixT(next.curve, num(st.t) ?? (newCurve ? LC[next.curve].range[0] : prev.t));
        const sn = num(st.n);
        if (sn !== null) next.n = fixN(sn);
        next.reversed = bool(st.reversed) ?? prev.reversed;
        next.diff = bool(st.diff) ?? prev.diff;
        const pa = ptOf(st.A);
        if (pa) next.A = clampPt(pa);
        const pb = ptOf(st.B);
        if (pb) next.B = clampPt(pb);
        const sb = num(st.bulge);
        if (sb !== null) next.bulge = clamp(sb, -B_MAX, B_MAX);
        next.levels = bool(st.levels) ?? prev.levels;
        next.loop = bool(st.loop) ?? prev.loop;
        const pc = ptOf(st.centre);
        if (pc) next.centre = clampPt(pc);
        const sr = num(st.R);
        if (sr !== null) next.R = clamp(sr, R_MIN, R_MAX);
        drag.current = null;
        setPlaying(false);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const Crun: Curve = useMemo(() => (setup.reversed ? reversedCurve(setup.curve) : LC[setup.curve]), [setup.curve, setup.reversed]);
  const undefinedPair = setup.mode === 'work' && throughSingular(setup.fv, setup.curve);
  const cum = useMemo(
    () => (setup.mode === 'work' && !throughSingular(setup.fv, setup.curve) ? cumulative(Crun, workPieceIntegrand(setup.fv), 240) : null),
    [setup.mode, setup.fv, setup.curve, Crun],
  );
  const kArrow = useMemo(() => arrowScale(setup.mode === 'paths' ? pathField(setup.fv) : setup.fv, setup.mode === 'paths' ? PATHS_WINDOW : LC[setup.curve].window, CELLS), [setup.mode, setup.fv, setup.curve]);

  /* ---------------------------------------------------------------- drawing */
  const drawGrid = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, f: LfId, win: Window) => {
    for (const q of arrowGrid(f, win, CELLS)) {
      const [P, Q] = fieldAt(f, q[0], q[1]);
      const x1 = pl.px(q[0]);
      const y1 = pl.py(q[1]);
      const x2 = pl.px(q[0] + kArrow * P);
      const y2 = pl.py(q[1] + kArrow * Q);
      if (Math.hypot(x2 - x1, y2 - y1) < 4) {
        dot(ctx, x1, y1, 1.6, withAlpha(p.curve, 0.55), p.paper);
        continue;
      }
      arrow(ctx, x1, y1, x2, y2, { color: p.curve, width: 1.1, head: 6, alpha: 0.5 });
    }
    for (const sp of LF[f].singular) {
      if (sp[0] < pl.x.min || sp[0] > pl.x.max || sp[1] < pl.y.min || sp[1] > pl.y.max) continue;
      ring(ctx, pl.px(sp[0]), pl.py(sp[1]), 6, p.ink, p.paper, 2);
      haloText(ctx, p, 'לא מוגדר', pl.px(sp[0]), pl.py(sp[1]) + 16, { font: `600 11px ${p.fontUi}`, color: p.ink2, rtl: true });
    }
  };

  const clipTo = (ctx: CanvasRenderingContext2D, b: Box) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
  };

  const drawScalar = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const C = LC[s.curve];
    const { left, right } = layout(view.w, view.h);
    const pl = planePlot(left, C.window);
    hits.plane = pl;
    drawAxes(ctx, pl, p, { grid: false });
    clipTo(ctx, pl.box);
    axisLines(ctx, p, pl);
    const k = fenceScale(s.fs, s.curve);
    const pieces = riemannPieces(s.fs, s.curve, s.n);
    // the fence: over each piece a panel of height k·f(P_i) on the left of the curve's own direction (the original C)
    for (const q of pieces) {
      const dx = q.b[0] - q.a[0];
      const dy = q.b[1] - q.a[1];
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L;
      const ny = dx / L;
      const h = k * q.fP;
      const quad: [number, number][] = [
        [pl.px(q.a[0]), pl.py(q.a[1])],
        [pl.px(q.b[0]), pl.py(q.b[1])],
        [pl.px(q.b[0] + h * nx), pl.py(q.b[1] + h * ny)],
        [pl.px(q.a[0] + h * nx), pl.py(q.a[1] + h * ny)],
      ];
      const pos = q.fP >= 0;
      fillPoly(ctx, quad, withAlpha(pos ? p.pos : p.neg, pos ? 0.24 : 0.18));
      polyline(ctx, [quad[1], quad[2], quad[3], quad[0]], pos ? p.pos : p.neg, 1.3, pos ? [] : [5, 4]);
      line(ctx, pl.px(q.P[0]), pl.py(q.P[1]), pl.px(q.P[0] + h * nx), pl.py(q.P[1] + h * ny), withAlpha(p.ink, 0.8), 1.4);
    }
    const pts = curvePts(Crun, pl);
    polyline(ctx, pts, p.limit, 2.6);
    chevrons(ctx, pts, p.limit);
    for (const q of pieces) dot(ctx, pl.px(q.P[0]), pl.py(q.P[1]), 3.4, p.ink, p.paper);
    // the start of the run: a hollow ring
    const st = Crun.r(Crun.range[0]);
    ring(ctx, pl.px(st[0]), pl.py(st[1]), 4.5, p.limit, p.paper, 2);
    ctx.restore();

    // right: t ↦ f(r(t))|r′(t)| on the run curve, the area shaded by sign
    const [a, b] = Crun.range;
    const g = (t: number) => {
      const pc = Crun.pieces.find((q) => t <= q.range[1]) ?? Crun.pieces[Crun.pieces.length - 1];
      const r = pc.r(t);
      return LS[s.fs].f(r[0], r[1]) * Math.hypot(...pc.dr(t));
    };
    const samples: [number, number][][] = Crun.pieces.map((pc) => {
      const out: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const t = pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / 160;
        const r = pc.r(t);
        out.push([t, LS[s.fs].f(r[0], r[1]) * Math.hypot(...pc.dr(t))]);
      }
      return out;
    });
    const ys = samples.flat().map((q) => q[1]);
    let lo = Math.min(0, ...ys);
    let hi = Math.max(0, ...ys);
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = 0.12 * (hi - lo);
    const gp = makePlot(right, { min: a, max: b, label: 't', ticks: niceTicks(a, b, 5), format: (v) => minus(sci(v, 3)) }, { min: lo - pad, max: hi + pad, label: '', ticks: niceTicks(lo, hi, 4), format: (v) => minus(sci(v, 3)) });
    hits.graph = gp;
    drawAxes(ctx, gp, p, { grid: false });
    clipTo(ctx, { x: gp.box.x, y: gp.box.y - 2, w: gp.box.w, h: gp.box.h + 4 });
    line(ctx, gp.box.x, gp.py(0), gp.box.x + gp.box.w, gp.py(0), withAlpha(p.ink2, 0.8), 1.1);
    for (const sm of samples) shadeBySign(ctx, p, gp, sm);
    for (const sm of samples) polyline(ctx, sm.map((q) => [gp.px(q[0]), gp.py(q[1])] as [number, number]), p.curve, 2.4);
    for (const q of pieces) {
      const tt = s.reversed ? a + b - q.tm : q.tm;
      dot(ctx, gp.px(tt), gp.py(g(tt)), 3, p.ink, p.paper);
    }
    ctx.restore();
    haloText(ctx, p, 'f(r(t))·|r′(t)|', gp.box.x + 6, gp.box.y + 9, { font: `700 12px ${p.fontUi}`, color: p.curve, align: 'left' });
  };

  /** fill between a sampled graph and 0 by the sign of each sample segment: pos solid, neg with a dashed outline */
  const shadeBySign = (ctx: CanvasRenderingContext2D, p: Palette, gp: Plot, sm: readonly (readonly [number, number])[]) => {
    let i = 0;
    while (i < sm.length - 1) {
      const sgn = (sm[i][1] + sm[i + 1][1]) / 2 >= 0;
      let j = i + 1;
      while (j < sm.length - 1 && (sm[j][1] + sm[j + 1][1]) / 2 >= 0 === sgn) j++;
      const part = sm.slice(i, j + 1);
      const poly: [number, number][] = [[gp.px(part[0][0]), gp.py(0)], ...part.map((q) => [gp.px(q[0]), gp.py(q[1])] as [number, number]), [gp.px(part[part.length - 1][0]), gp.py(0)]];
      fillPoly(ctx, poly, withAlpha(sgn ? p.pos : p.neg, sgn ? 0.26 : 0.2));
      if (!sgn) polyline(ctx, [...poly, poly[0]], p.neg, 1.2, [5, 4]);
      i = j;
    }
  };

  const drawWork = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const C = LC[s.curve];
    const { left, right } = layout(view.w, view.h);
    const pl = planePlot(left, C.window);
    hits.plane = pl;
    drawAxes(ctx, pl, p, { grid: false });
    clipTo(ctx, pl.box);
    axisLines(ctx, p, pl);
    drawGrid(ctx, p, pl, s.fv, C.window);
    const pts = curvePts(Crun, pl);
    polyline(ctx, pts, p.limit, 2.4);
    chevrons(ctx, pts, p.limit);
    const Fn = (t: number, pc = Crun.pieces.find((q) => t <= q.range[1]) ?? Crun.pieces[Crun.pieces.length - 1]) => {
      const r = pc.r(t);
      const d = pc.dr(t);
      const F = fieldAt(s.fv, r[0], r[1]);
      return { r, d, F, g: F[0] * d[0] + F[1] * d[1] };
    };
    // the part already run, by the sign of F·r′ (pos solid, neg dashed, zero dotted ink)
    for (const pc of Crun.pieces) {
      const lo = pc.range[0];
      const hi = Math.min(pc.range[1], s.t);
      if (hi <= lo) break;
      const m = Math.max(2, Math.ceil((240 * (hi - lo)) / (pc.range[1] - pc.range[0])));
      const ts = Array.from({ length: m + 1 }, (_, i) => lo + ((hi - lo) * i) / m);
      const cls = (t0: number, t1: number) => {
        const g = Fn((t0 + t1) / 2, pc).g;
        return !Number.isFinite(g) ? 9 : Math.abs(g) < 1e-9 ? 0 : g > 0 ? 1 : -1;
      };
      let i = 0;
      while (i < m) {
        const c = cls(ts[i], ts[i + 1]);
        let j = i + 1;
        while (j < m && cls(ts[j], ts[j + 1]) === c) j++;
        const seg = ts.slice(i, j + 1).map((t) => {
          const r = pc.r(t);
          return [pl.px(r[0]), pl.py(r[1])] as [number, number];
        });
        if (c === 1) polyline(ctx, seg, p.pos, 4.2);
        else if (c === -1) polyline(ctx, seg, p.neg, 4.2, [7, 5]);
        else if (c === 0) polyline(ctx, seg, p.ink, 3.4, [1.5, 4.5]);
        i = j;
      }
    }
    // the moving point, r′ and F
    const at = Fn(s.t);
    const X = pl.px(at.r[0]);
    const Y = pl.py(at.r[1]);
    const kv = pointScale(s.fv, s.curve);
    const dl = Math.hypot(...at.d);
    if (dl > 1e-9) {
      // the tangent line, faint
      const ux = at.d[0] / dl;
      const uy = at.d[1] / dl;
      const L = 9;
      line(ctx, pl.px(at.r[0] - L * ux), pl.py(at.r[1] - L * uy), pl.px(at.r[0] + L * ux), pl.py(at.r[1] + L * uy), withAlpha(p.limit, 0.35), 1);
      dashOpenArrow(ctx, X, Y, pl.px(at.r[0] + kv * at.d[0]), pl.py(at.r[1] + kv * at.d[1]), p.limit, 2.2);
      haloText(ctx, p, 'r′', pl.px(at.r[0] + kv * at.d[0]) + 10 * ux + 6, pl.py(at.r[1] + kv * at.d[1]) - 10 * uy - 6, { font: `700 13px ${p.fontUi}`, color: p.limit });
      if (Number.isFinite(at.F[0]) && Number.isFinite(at.F[1])) {
        const ft = at.F[0] * ux + at.F[1] * uy;
        const tipX = pl.px(at.r[0] + kv * at.F[0]);
        const tipY = pl.py(at.r[1] + kv * at.F[1]);
        const fx = pl.px(at.r[0] + kv * ft * ux);
        const fy = pl.py(at.r[1] + kv * ft * uy);
        line(ctx, tipX, tipY, fx, fy, withAlpha(p.accent, 0.8), 1.1, [2, 3]);
        line(ctx, X, Y, fx, fy, p.accent, 1.8);
      }
    }
    if (Number.isFinite(at.F[0]) && Number.isFinite(at.F[1])) {
      const tipX = pl.px(at.r[0] + kv * at.F[0]);
      const tipY = pl.py(at.r[1] + kv * at.F[1]);
      arrow(ctx, X, Y, tipX, tipY, { color: p.accent, width: 3, head: 11 });
      const l = Math.hypot(tipX - X, tipY - Y) || 1;
      haloText(ctx, p, 'F', tipX + ((tipX - X) / l) * 10, tipY + ((tipY - Y) / l) * 10, { font: `700 13px ${p.fontUi}`, color: p.accent });
    }
    dot(ctx, X, Y, 5.6, p.ink, p.paper);
    ctx.restore();

    // right: t ↦ F(r(t))·r′(t), the area up to t, and W(τ)
    const [a, b] = Crun.range;
    if (undefinedPair || !cum) {
      const gp = makePlot(right, { min: a, max: b, label: 't', ticks: niceTicks(a, b, 5), format: (v) => minus(sci(v, 3)) }, { min: -1, max: 1, label: '', ticks: [0], format: () => '0' });
      hits.graph = gp;
      drawAxes(ctx, gp, p, { grid: false });
      haloText(ctx, p, 'העקום עובר דרך הראשית,', gp.box.x + gp.box.w / 2, gp.box.y + gp.box.h / 2 - 10, { font: `600 13px ${p.fontUi}`, rtl: true });
      haloText(ctx, p, 'שבה השדה לא מוגדר', gp.box.x + gp.box.w / 2, gp.box.y + gp.box.h / 2 + 10, { font: `600 13px ${p.fontUi}`, rtl: true });
      return;
    }
    const samples: [number, number][][] = Crun.pieces.map((pc) => {
      const out: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const t = pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / 160;
        out.push([t, Fn(t, pc).g]);
      }
      return out;
    });
    const ys = [...samples.flat().map((q) => q[1]), ...cum.v];
    let lo = Math.min(0, ...ys);
    let hi = Math.max(0, ...ys);
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = 0.12 * (hi - lo);
    const gp = makePlot(right, { min: a, max: b, label: 't', ticks: niceTicks(a, b, 5), format: (v) => minus(sci(v, 3)) }, { min: lo - pad, max: hi + pad, label: '', ticks: niceTicks(lo, hi, 4), format: (v) => minus(sci(v, 3)) });
    hits.graph = gp;
    drawAxes(ctx, gp, p, { grid: false });
    clipTo(ctx, { x: gp.box.x, y: gp.box.y - 2, w: gp.box.w, h: gp.box.h + 4 });
    line(ctx, gp.box.x, gp.py(0), gp.box.x + gp.box.w, gp.py(0), withAlpha(p.ink2, 0.8), 1.1);
    for (const pc of Crun.pieces) {
      const lo2 = pc.range[0];
      const hi2 = Math.min(pc.range[1], s.t);
      if (hi2 <= lo2) break;
      const m = Math.max(2, Math.ceil((160 * (hi2 - lo2)) / (pc.range[1] - pc.range[0])));
      shadeBySign(
        ctx,
        p,
        gp,
        Array.from({ length: m + 1 }, (_, i) => {
          const t = lo2 + ((hi2 - lo2) * i) / m;
          return [t, Fn(t, pc).g] as [number, number];
        }),
      );
    }
    for (const sm of samples) polyline(ctx, sm.map((q) => [gp.px(q[0]), gp.py(q[1])] as [number, number]), p.curve, 2.4);
    // W(τ) for τ ≤ t
    const Wt = runningWork(s.fv, s.curve, s.t, s.reversed);
    const wpts: [number, number][] = [];
    for (let i = 0; i < cum.t.length && cum.t[i] <= s.t; i++) wpts.push([gp.px(cum.t[i]), gp.py(cum.v[i])]);
    wpts.push([gp.px(s.t), gp.py(Wt)]);
    polyline(ctx, wpts, p.ink2, 2, [6, 4]);
    line(ctx, gp.px(s.t), gp.box.y, gp.px(s.t), gp.box.y + gp.box.h, withAlpha(p.ink, 0.45), 1.1, [2, 4]);
    dot(ctx, gp.px(s.t), gp.py(at.g), 4.2, p.curve, p.paper);
    dot(ctx, gp.px(s.t), gp.py(Wt), 4.6, p.ink2, p.paper);
    ctx.restore();
    haloText(ctx, p, 'F·r′', gp.box.x + 6, gp.box.y + 9, { font: `700 12px ${p.fontUi}`, color: p.curve, align: 'left' });
    haloText(ctx, p, 'W(t)', clamp(gp.px(s.t) + 8, gp.box.x + 4, gp.box.x + gp.box.w - 34), clamp(gp.py(Wt) - 12, gp.box.y + 8, gp.box.y + gp.box.h - 8), { font: `700 12px ${p.fontUi}`, color: p.ink2, align: 'left' });
  };

  const drawPaths = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const f = pathField(s.fv);
    const box: Box = { x: 46, y: 10, w: Math.max(1, view.w - 46 - 14), h: Math.max(1, view.h - 50) };
    const pl = planePlot(box, PATHS_WINDOW);
    hits.plane = pl;
    hits.graph = null;
    drawAxes(ctx, pl, p, { grid: false });
    clipTo(ctx, pl.box);
    axisLines(ctx, p, pl);
    const phi = LF[f].potential;
    if (s.levels && phi && LF[f].levelStep) {
      const step = LF[f].levelStep as number;
      const cb = { xmin: pl.x.min, xmax: pl.x.max, ymin: pl.y.min, ymax: pl.y.max };
      const sing = LF[f].singular;
      const lines = contourLines(phi.f, cb, { nx: 120, ny: 120, step, offset: 0, mask: (x, y) => sing.some((q) => Math.hypot(x - q[0], y - q[1]) < 0.12) });
      const longest = new Map<number, { pts: [number, number][]; len: number }>();
      for (const ln of lines) {
        const sp = ln.points.map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]);
        polyline(ctx, sp, withAlpha(p.curve, 0.38), 1.1);
        let len = 0;
        for (let i = 1; i < sp.length; i++) len += Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]);
        const best = longest.get(ln.k);
        if (!best || len > best.len) longest.set(ln.k, { pts: sp, len });
      }
      for (const [k, v] of longest) {
        if (v.len < 50) continue;
        const m = v.pts[Math.floor(v.pts.length / 2)];
        haloText(ctx, p, minus(String(Number((k * step).toPrecision(6)))), m[0], m[1], { font: `600 10px ${p.fontUi}`, color: p.ink2 });
      }
    }
    drawGrid(ctx, p, pl, f, PATHS_WINDOW);
    if (s.loop) {
      const lp = loopCurve(s.centre, s.R);
      const pts = curvePts(lp, pl, 240);
      polyline(ctx, pts, p.limit, 2.6);
      chevrons(ctx, pts, p.limit);
      const cx = pl.px(s.centre[0]);
      const cy = pl.py(s.centre[1]);
      line(ctx, cx - 5, cy, cx + 5, cy, p.ink, 1.6);
      line(ctx, cx, cy - 5, cx, cy + 5, p.ink, 1.6);
    } else {
      const p1 = curvePts(segmentPath(s.A, s.B), pl, 60);
      const p2 = curvePts(bezierPath(s.A, s.B, s.bulge), pl, 200);
      polyline(ctx, p1, p.limit, 2.6);
      chevrons(ctx, p1, p.limit);
      polyline(ctx, p2, p.limit, 2.6, [8, 5]);
      chevrons(ctx, p2, p.limit);
      const m1 = p1[Math.floor(p1.length / 2)];
      const m2 = p2[Math.floor(p2.length / 2)];
      const dx = pl.px(s.B[0]) - pl.px(s.A[0]);
      const dy = pl.py(s.B[1]) - pl.py(s.A[1]);
      const l = Math.hypot(dx, dy) || 1;
      // labels "1" and "2" on the right of the direction A→B (screen y grows down: the right normal is (−dy, dx)/l)
      haloText(ctx, p, '1', m1[0] - (dy / l) * 14, m1[1] + (dx / l) * 14, { font: `700 13px ${p.fontUi}`, color: p.limit });
      const side = s.bulge >= 0 ? -1 : 1;
      haloText(ctx, p, '2', m2[0] + side * (dy / l) * 14, m2[1] - side * (dx / l) * 14, { font: `700 13px ${p.fontUi}`, color: p.limit });
      for (const [q, name] of [
        [s.A, 'A'],
        [s.B, 'B'],
      ] as [Pt, string][]) {
        dot(ctx, pl.px(q[0]), pl.py(q[1]), 6, p.ink, p.paper);
        haloText(ctx, p, name, pl.px(q[0]) + 12, pl.py(q[1]) - 12, { font: `700 13px ${p.fontUi}` });
      }
    }
    ctx.restore();
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const hits: Hit = { plane: null, graph: null };
    hit.current = hits;
    if (s0.mode === 'scalar') drawScalar(ctx, p, view, hits);
    else if (s0.mode === 'work') drawWork(ctx, p, view, hits);
    else drawPaths(ctx, p, view, hits);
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
  const aspect = setup.mode === 'paths' ? (narrow ? 0.95 : 1.15) : narrow ? 0.8 : 1.6;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    if (next.mode === 'paths') next.fv = pathField(next.fv);
    commit(next);
    if ('curve' in patch || 'fv' in patch || ('mode' in patch && patch.mode !== prev.mode)) run.current = { lo: next.t, hi: next.t, flipped: run.current.flipped };
    if ('reversed' in patch && patch.reversed !== prev.reversed) run.current = { lo: next.t, hi: next.t, flipped: true };
    if ('t' in patch) {
      run.current.lo = Math.min(run.current.lo, next.t);
      run.current.hi = Math.max(run.current.hi, next.t);
    }
    if (('fv' in patch && patch.fv !== prev.fv) || ('loop' in patch && patch.loop !== prev.loop)) bendBase.current = next.bulge;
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

  const setT = (v: number) => {
    const c = cur.current;
    const nv = fixT(c.curve, roundTo(v, T_STEP));
    if (nv !== c.t) apply({ t: nv });
  };
  const userT = (v: number) => {
    setPlaying(false);
    setT(v);
  };
  const setN = (v: number) => {
    const nv = fixN(v);
    if (nv !== cur.current.n) apply({ n: nv });
  };
  const setBulge = (v: number) => {
    const nv = clamp(roundTo(v, 0.05), -B_MAX, B_MAX);
    if (nv !== cur.current.bulge) apply({ bulge: nv });
  };
  const setR = (v: number) => {
    const nv = clamp(roundTo(v, 0.05), R_MIN, R_MAX);
    if (nv !== cur.current.R) apply({ R: nv });
  };
  const setCurve = (c: LcId) => {
    const s = cur.current;
    if (c === s.curve) return;
    setPlaying(false);
    apply({ curve: c, t: LC[c].range[0] });
  };

  /* ---------------------------------------------------------------- play */
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!motionAllowed()) {
        setPlaying(false);
        return;
      }
      const c = cur.current;
      const [a, b] = LC[c.curve].range;
      const t = Math.min(b, c.t + (dt * (b - a)) / PLAY_SECONDS);
      // t moves on a continuous scale while playing: the slider rounds, the play loop does not
      if (t !== c.t) apply({ t });
      if (t >= b) {
        setPlaying(false);
        setLive(describe(cur.current));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  const play = () => {
    if (!motionAllowed()) {
      setLive('מצב שקט: התנועה לא מוצגת. הזיזו את הפס.');
      return;
    }
    const c = cur.current;
    const [a, b] = LC[c.curve].range;
    // at (or within 1 % of) the end, a run starts again from the beginning
    if (c.t >= b - 0.01 * (b - a) - 1e-9) apply({ t: a });
    setPlaying(true);
  };

  /* ---------------------------------------------------------------- pointer */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  /** the parameter of the run curve whose point is nearest to the pointer */
  const nearestT = (e: PointerEvent) => {
    const pl = hit.current.plane;
    const c = cur.current;
    const C = c.reversed ? reversedCurve(c.curve) : LC[c.curve];
    if (!pl) return c.t;
    let best = c.t;
    let bd = Infinity;
    for (const pc of C.pieces) {
      for (let i = 0; i <= 400; i++) {
        const t = pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / 400;
        const q = pc.r(t);
        const d = (pl.px(q[0]) - e.offsetX) ** 2 + (pl.py(q[1]) - e.offsetY) ** 2;
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
    }
    return best;
  };
  const dragMove = (e: PointerEvent) => {
    const k = drag.current;
    const h = hit.current;
    const c = cur.current;
    if (k === 't-plane') setT(nearestT(e));
    else if (k === 't-graph' && h.graph) setT(h.graph.x.min + ((e.offsetX - h.graph.box.x) / h.graph.box.w) * (h.graph.x.max - h.graph.x.min));
    else if ((k === 'A' || k === 'B' || k === 'centre') && h.plane) {
      const q = snapPt(worldOf(h.plane, e));
      const old = c[k];
      if (q[0] !== old[0] || q[1] !== old[1]) apply({ [k]: q } as Partial<Setup>);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    const h = hit.current;
    const c = cur.current;
    let kind: typeof drag.current = null;
    if (c.mode === 'work') {
      if (h.graph && inBox(h.graph.box, e.offsetX, e.offsetY)) kind = 't-graph';
      else if (h.plane && inBox(h.plane.box, e.offsetX, e.offsetY)) kind = 't-plane';
    } else if (c.mode === 'paths' && h.plane) {
      const pl = h.plane;
      const near = (q: Pt) => Math.hypot(pl.px(q[0]) - e.offsetX, pl.py(q[1]) - e.offsetY) <= HIT;
      if (c.loop) {
        const w = worldOf(pl, e);
        if (near(c.centre) || Math.hypot(w[0] - c.centre[0], w[1] - c.centre[1]) < c.R) kind = 'centre';
      } else if (near(c.B)) kind = 'B';
      else if (near(c.A)) kind = 'A';
    }
    if (!kind) return;
    setPlaying(false);
    drag.current = kind;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (kind === 't-plane' || kind === 't-graph') dragMove(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) dragMove(e);
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const left = e.key === 'ArrowLeft';
    if (!left && e.key !== 'ArrowRight') return;
    const sg = left ? -1 : 1;
    if (c.mode === 'scalar') setN(c.n + sg);
    else if (c.mode === 'work') {
      const [a, b] = LC[c.curve].range;
      userT(c.t + (sg * (b - a) * (e.shiftKey ? 10 : 1)) / 100);
    } else if (c.loop) setR(c.R + sg * 0.05);
    else setBulge(c.bulge + sg * 0.05);
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'scalar') return `n = ${s.n}: Σ f(Pᵢ)Δsᵢ = ${fmt(riemannSum(s.fs, s.curve, s.n))}, ∫ f ds ≈ ${fmt(scalarIntegral(s.fs, s.curve))}.`;
    if (s.mode === 'work') {
      if (throughSingular(s.fv, s.curve)) return 'העקום עובר דרך הראשית, שבה השדה לא מוגדר.';
      return `t = ${coord(s.t)}: W(t) ≈ ${fmt(runningWork(s.fv, s.curve, s.t, s.reversed))}, W ≈ ${fmt(work(s.fv, s.curve, s.reversed))}.`;
    }
    if (s.loop) {
      const Wl = safeWork(pathField(s.fv), loopCurve(s.centre, s.R));
      return `∮ F·dr ≈ ${fmt(Wl)}.`;
    }
    const { W1, W2 } = pathWorks(s);
    return `W₁ ≈ ${fmt(W1)}, W₂ ≈ ${fmt(W2)}.`;
  }

  const C = LC[setup.curve];
  const curveRow = setup.reversed ? (
    <span class="rtl-row" data-readout="curve">
      העקום <M>−C</M>, כלומר <M>C: {C.formula}</M> בכיוון ההפוך
    </span>
  ) : (
    <span class="rtl-row" data-readout="curve">
      העקום <M>C: {C.formula}</M>
    </span>
  );
  // only a piecewise curve (corner, integer breaks) prints the range of each piece
  const rangeTexts = C.pieces.map((pc) => `${coord(pc.range[0])} ≤ t ≤ ${coord(pc.range[1])}`);

  let label: string;
  let readout: ComponentChildren;
  if (setup.mode === 'scalar') {
    const ls = LS[setup.fs];
    const k = fenceScale(setup.fs, setup.curve);
    const rows = SCALAR_PAIRS[setup.fs][setup.curve];
    const sum = riemannSum(setup.fs, setup.curve, setup.n);
    const I = scalarIntegral(setup.fs, Crun);
    const ex = exactFor('ds', setup.fs, setup.curve, setup.reversed);
    label = `איור חי: העקום ${C.text} מחולק ל-${setup.n} חלקים, ובכל חלק נקודה Pᵢ. מעל כל חלק "גדר" בגובה f(Pᵢ) = ${ls.formula} בנקודה (חיובי בקו מלא, שלילי בקו מקווקו): שטח הגדר הוא הסכום Σ f(Pᵢ)Δsᵢ. מימין הגרף של f(r(t))·|r′(t)| והשטח שמתחתיו, האינטגרל לפי אורך (חישוב נומרי).`;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {ls.formula}</M>
        </span>
        {curveRow}
        <span class="rtl-row" data-readout="scale">
          גובה הגדר: יחידה אחת של <M>f</M> מצוירת באורך <M>{fmt(k, 2)}</M> יחידות
        </span>
        <span class="rtl-row" data-readout="integrand">
          {rows.map((q, i) => (
            <span key={i} class="li-piece">
              {rows.length > 1 && (
                  <>
                    כאשר <M>{rangeTexts[i]}</M> מקבלים{' '}
                  </>
                )}
              <M>
                f(r(t))·|r′(t)| = {paren(texText(q.fr))}·{paren(texText(q.speed))} = {texText(q.tex)}
              </M>
            </span>
          ))}
        </span>
        <span class="rtl-row" data-readout="sum">
          סכום רימן עם <M>n = {setup.n}</M> חלקים הוא{' '}
          <M>
            Σ f(Pᵢ)Δsᵢ = <b>{fmt(sum)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="integral">
          <M>
            ∫<sub>{setup.reversed ? '−C' : 'C'}</sub> f ds ≈ <b>{fmt(I)}</b>
          </M>{' '}
          (חישוב נומרי)
        </span>
        {ex && (
          <span class="rtl-row" data-readout="exact">
            הערך המדויק:{' '}
            <M>
              ∫<sub>{setup.reversed ? '−C' : 'C'}</sub> f ds = <b>{ex.text}</b>
            </M>
          </span>
        )}
        {setup.reversed && (
          <span class="rtl-row" data-readout="reversed">
            הכיוון הפוך, והאינטגרל לפי אורך לא השתנה: <M>ds = |r′| dt</M> הוא אורך, בלי כיוון
          </span>
        )}
      </>
    );
  } else if (setup.mode === 'work') {
    const lf = LF[setup.fv];
    const at = (() => {
      const pc = Crun.pieces.find((q) => setup.t <= q.range[1]) ?? Crun.pieces[Crun.pieces.length - 1];
      const r = pc.r(setup.t);
      const d = pc.dr(setup.t);
      const sing = lf.singular.some((q) => Math.hypot(r[0] - q[0], r[1] - q[1]) < 1e-9);
      const F: Pt | null = sing ? null : fieldAt(setup.fv, r[0], r[1]);
      return { r, d, F, g: F ? F[0] * d[0] + F[1] * d[1] : null };
    })();
    const ang = at.F ? angleFr(setup.fv, setup.curve, setup.t, setup.reversed) : null;
    const kv = pointScale(setup.fv, setup.curve);
    const ex = undefinedPair ? null : exactFor('work', setup.fv, setup.curve, setup.reversed);
    const rows = WORK_PAIRS[setup.fv][setup.curve];
    label = `איור חי: השדה F = ${lf.formula} כחצים, העקום ${C.text}${setup.reversed ? ' בכיוון ההפוך' : ''} עם חצים קטנים בכיוון התנועה, נקודה נעה עליו, החץ F בנקודה (מלא), וקטור המהירות r′ (מקווקו) והרכיב של F לאורך המשיק. החלק שכבר עברו צבוע לפי הסימן של F·r′ (חיובי בקו מלא, שלילי בקו מקווקו, אפס בקו מנוקד). מימין הגרף של F·r′ כפונקציה של t, השטח עד t, והעבודה המצטברת W(t) (חישוב נומרי).`;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>F(x, y) = {lf.formula}</M>
        </span>
        {curveRow}
        <span class="rtl-row" data-readout="scale">
          חצי השדה ברשת: יחידה אחת של <M>|F|</M> מצוירת באורך <M>{fmt(kArrow, 2)}</M>; החצים <M>F</M> ו-<M>r′</M> בנקודה הנעה (באותו מקדם, כדי שהזווית ביניהם תצויר נכון): יחידה אחת באורך <M>{fmt(kv, 2)}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            t = <b>{coord(setup.t)}</b>, r = (<b>{coord(at.r[0])}</b>, <b>{coord(at.r[1])}</b>), r′ = ({coord(at.d[0])}, {coord(at.d[1])})
          </M>
        </span>
        <span class="q" data-readout="rate">
          <M>
            F = {at.F ? `(${coord(at.F[0])}, ${coord(at.F[1])})` : '—'}, F·r′ = <b>{fmt(at.g)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="angle">
          הזווית בין <M>F</M> לבין <M>r′</M> היא <M>{ang === null ? '—' : `${fmt(ang, 3)}°`}</M>
        </span>
        {undefinedPair ? (
          <span class="rtl-row" data-readout="undefined">
            <b>העקום עובר דרך הראשית, שבה השדה לא מוגדר: האינטגרל לא מוגדר</b>
          </span>
        ) : (
          <>
            <span class="rtl-row" data-readout="running">
              העבודה עד הפרמטר <M>t</M> היא{' '}
              <M>
                W(t) ≈ <b>{fmt(runningWork(setup.fv, setup.curve, setup.t, setup.reversed))}</b>
              </M>{' '}
              (חישוב נומרי)
            </span>
            <span class="rtl-row" data-readout="total">
              העבודה לאורך כל העקום:{' '}
              <M>
                ∫<sub>{setup.reversed ? '−C' : 'C'}</sub> F·dr ≈ <b>{fmt(work(setup.fv, setup.curve, setup.reversed))}</b>
              </M>{' '}
              (חישוב נומרי)
            </span>
            {ex && (
              <span class="rtl-row" data-readout="exact">
                הערך המדויק:{' '}
                <M>
                  ∫<sub>{setup.reversed ? '−C' : 'C'}</sub> F·dr = <b>{ex.text}</b>
                </M>
              </span>
            )}
          </>
        )}
        {setup.diff && (
          <span class="rtl-row" data-readout="diff">
            {rows.map((q, i) => (
              <span key={i} class="li-piece">
                {rows.length > 1 && (
                  <>
                    כאשר <M>{rangeTexts[i]}</M> מקבלים{' '}
                  </>
                )}
                <M>
                  dx = {texText(q.dx)} dt, dy = {texText(q.dy)} dt
                </M>
                {', ולכן '}
                <M>
                  P dx + Q dy = {paren(texText(q.P))}·{paren(texText(q.dx))} dt + {paren(texText(q.Q))}·{paren(texText(q.dy))} dt = {paren(texText(q.tex))} dt
                </M>
              </span>
            ))}
            {setup.reversed && (
              <span class="li-piece">
                השורה כתובה לאורך <M>C</M>; לאורך <M>−C</M> כל אחד מ-<M>dx</M> ו-<M>dy</M> מחליף סימן.
              </span>
            )}
          </span>
        )}
        {setup.reversed && (
          <span class="rtl-row" data-readout="reversed">
            הכיוון הפוך: <M>r(a + b − t)</M>, ולכן <M>r′</M> מחליף סימן והעבודה מחליפה סימן
          </span>
        )}
      </>
    );
  } else {
    const f = pathField(setup.fv);
    const lf = LF[f];
    const sing = lf.singular.length > 0;
    const { W1, W2 } = pathWorks(setup);
    const lp = loopCurve(setup.centre, setup.R);
    const Wl = setup.loop ? safeWork(f, lp) : null;
    const dphi = potentialDiff(f, setup.A, setup.B);
    const undef = setup.loop ? Wl === null : W1 === null || W2 === null;
    label = setup.loop
      ? `איור חי: השדה F = ${lf.formula} כחצים ומסלול סגור: מעגל ברדיוס ${coord(setup.R)} סביב (${coord(setup.centre[0])}, ${coord(setup.centre[1])}), נגד כיוון השעון. העבודה סביבו מחושבת נומרית.`
      : `איור חי: השדה F = ${lf.formula} כחצים, הנקודות A ו-B, מסלול 1 (הקטע AB, קו מלא) ומסלול 2 (קשת, קו מקווקו). העבודה לאורך כל מסלול מחושבת נומרית.${setup.levels && lf.potential ? ' קווי הגובה של הפוטנציאל מצוירים בקווים דקים.' : ''}`;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>F(x, y) = {lf.formula}</M>
        </span>
        <span class="rtl-row" data-readout="curl">
          <M>
            P<sub>y</sub> = {lf.Py.text}
          </M>
          {' ו-'}
          <M>
            Q<sub>x</sub> = {lf.Qx.text}
          </M>
          {', ולכן '}
          <b>
            <M>
              P<sub>y</sub> {lf.curlFree ? '=' : '≠'} Q<sub>x</sub>
            </M>
          </b>
          {sing && ' (מחוץ לראשית)'}
        </span>
        <span class="rtl-row" data-readout="scale">
          כל החצים מוגדלים באותו מקדם: יחידה אחת של <M>|F|</M> מצוירת באורך <M>{fmt(kArrow, 2)}</M>
        </span>
        {setup.loop ? (
          <>
            <span class="rtl-row" data-readout="loop">
              העבודה סביב המעגל:{' '}
              <M>
                ∮ F·dr ≈ <b>{fmt(Wl)}</b>
              </M>{' '}
              (חישוב נומרי)
            </span>
            {sing && (
              <span class="rtl-row" data-readout="encloses">
                <b>{loopEncl(setup) ? 'המעגל מקיף את הראשית' : 'המעגל לא מקיף את הראשית'}</b>
              </span>
            )}
          </>
        ) : (
          <>
            <span class="q" data-readout="ends">
              <M>
                A = ({coord(setup.A[0])}, {coord(setup.A[1])}), B = ({coord(setup.B[0])}, {coord(setup.B[1])})
              </M>
            </span>
            <span class="rtl-row" data-readout="w1">
              מסלול 1 (הקטע):{' '}
              <M>
                W₁ ≈ <b>{fmt(W1)}</b>
              </M>{' '}
              (חישוב נומרי)
            </span>
            <span class="rtl-row" data-readout="w2">
              מסלול 2 (הקשת):{' '}
              <M>
                W₂ ≈ <b>{fmt(W2)}</b>
              </M>{' '}
              (חישוב נומרי)
            </span>
            <span class="rtl-row" data-readout="gap">
              העבודה סביב המסלול הסגור (מסלול 1 ואחריו מסלול 2 בכיוון ההפוך) היא{' '}
              <M>
                W₁ − W₂ ≈ <b>{W1 === null || W2 === null ? '—' : fmt(W1 - W2)}</b>
              </M>
            </span>
            {lf.potential && dphi !== null && !undef && (
              <span class="rtl-row" data-readout="potential">
                הפוטנציאל הוא <M>φ = {lf.potential.text}</M>, ולכן{' '}
                <M>
                  φ(B) − φ(A) = <b>{fmt(dphi)}</b>
                </M>
              </span>
            )}
          </>
        )}
        {undef && (
          <span class="rtl-row" data-readout="undefined">
            <b>{setup.loop ? 'המעגל' : 'מסלול'} עובר קרוב מדי לראשית, שבה השדה לא מוגדר: לא מחשבים</b>
          </span>
        )}
      </>
    );
  }

  const showPlay = mounted && setup.mode === 'work' && !undefinedPair && motionAllowed();
  const pf = pathField(setup.fv);

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'scalar' ? 'default' : 'crosshair'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
        drag.current = null;
        setPlaying(false);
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
                    setPlaying(false);
                    apply({ mode: m });
                  }}
                />
              ))}
            </div>
          )}
          {setup.mode === 'scalar' ? (
            <label class="li-select" data-control="preset">
              <span class="li-lab">הפונקציה</span>
              <select
                dir="ltr"
                value={setup.fs}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isLsId(id) && id !== cur.current.fs) {
                    apply({ fs: id });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {LS_IDS.map((id) => (
                  <option key={id} value={id}>
                    {`f = ${LS[id].formula}`}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label class="li-select" data-control="preset">
              <span class="li-lab">השדה</span>
              <select
                dir="ltr"
                value={setup.mode === 'paths' ? pf : setup.fv}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isLfId(id) && id !== cur.current.fv) {
                    setPlaying(false);
                    apply({ fv: id });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {(setup.mode === 'paths' ? PATH_IDS : LF_IDS).map((id) => (
                  <option key={id} value={id}>
                    {`F = ${LF[id].formula}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          {setup.mode !== 'paths' && (
            <label class="li-select" data-control="curve">
              <span class="li-lab">העקום</span>
              <select
                dir="ltr"
                value={setup.curve}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isLcId(id)) {
                    setCurve(id);
                    setLive(describe(cur.current));
                  }
                }}
              >
                {LC_IDS.map((id) => (
                  <option key={id} value={id}>
                    {LC[id].formula}
                  </option>
                ))}
              </select>
            </label>
          )}
          {setup.mode === 'scalar' && (
            <div class="li-ctl" data-control="n">
              <Slider label="מספר החלקים n" value={setup.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(Math.round(v))} onChange={setN} />
            </div>
          )}
          {setup.mode === 'work' && (
            <div class="li-ctl" data-control="t">
              <Slider label="הפרמטר t" value={setup.t} min={C.range[0]} max={C.range[1]} step={T_STEP} format={(v) => coord(v)} onChange={userT} />
            </div>
          )}
          {setup.mode !== 'paths' && (
            <div class="group" role="group" aria-label="כיוון ותצוגה">
              <Toggle
                label="היפוך הכיוון"
                on={setup.reversed}
                swatch="var(--limit)"
                onChange={(on) => {
                  setPlaying(false);
                  apply({ reversed: on });
                  setLive(describe(cur.current));
                }}
              />
              {setup.mode === 'work' && <Toggle label="כתיבה בדיפרנציאלים" on={setup.diff} onChange={(on) => apply({ diff: on })} />}
            </div>
          )}
          {showPlay && (
            <div class="group" role="group" aria-label="הפעלה">
              <button type="button" class="btn primary" onClick={play}>
                הפעלה
              </button>
              {playing && (
                <button type="button" class="btn" onClick={() => setPlaying(false)}>
                  עצירה
                </button>
              )}
            </div>
          )}
          {setup.mode === 'paths' && (
            <>
              <div class="group" role="group" aria-label="שכבות">
                {LF[pf].potential && <Toggle label="קווי גובה" on={setup.levels} swatch="var(--curve)" onChange={(on) => apply({ levels: on })} />}
                <Toggle label="מסלול סגור" on={setup.loop} swatch="var(--limit)" onChange={(on) => apply({ loop: on })} />
              </div>
              {setup.loop ? (
                <div class="li-ctl" data-control="R">
                  <Slider label="הרדיוס R" value={setup.R} min={R_MIN} max={R_MAX} step={0.05} format={(v) => coord(v)} onChange={setR} />
                </div>
              ) : (
                <div class="li-ctl" data-control="bulge">
                  <Slider label="הכיפוף של מסלול 2" value={setup.bulge} min={-B_MAX} max={B_MAX} step={0.05} format={(v) => coord(v)} onChange={setBulge} />
                </div>
              )}
            </>
          )}
        </>
      }
    />
  );
}
