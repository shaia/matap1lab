/**
 * GradLab (chapter 10.4, the gradient): three modes. Maths: src/math/gradfield.ts, whose STORED closed forms of f, f_x, f_y
 * (planes) and of F, F_x, F_y, F_z with an exact parametrisation (level surfaces) give every value a readout shows; the
 * curve of steepest ascent of `field` is a numerical probe and says so. Plane panels are math space: LTR, x to the right, y
 * up, EQUAL scales on both axes (an angle is drawn at its true size: ∇f really meets the level curves at a right angle);
 * the contour map is labelled on its levels (f = k·step, the step printed per preset in the readout) so the learner can read
 * where f grows. Sliders for math quantities are `dir="ltr"`. All panels are drawn in one canvas: `steep` puts the plane
 * and the cosine curve side by side on desktop and stacks them under 520 px of canvas width (a phone); the 3D panel is an
 * axonometric view (src/sims/core/axo.ts, wireframe of sections, no three.js) turned by dragging.
 * Colour and shape code (never colour alone): the level curves = ink (the one through the point bold); the point = ink,
 * filled; the GRADIENT ∇f = accent, a SOLID shaft with a FILLED head; a unit direction û = ink, a thin solid shaft with an
 * OPEN (chevron) head; the tangent line of the level curve = accent, thin, dashed; the curve of steepest ascent = accent,
 * dashed, thick, labelled "חישוב נומרי"; the tangent plane = accent, a translucent patch with a 5 × 5 grid. The arrow scales
 * are fixed per preset and printed (data-readout="scale"): the figure never rescales an arrow by itself.
 *
 * mode 'steep' (button "הכיוון התלול"): left, the contour map, the point a (drag on the plane: snaps to 0.1), ∇f(a), û at
 *     `deg` (drag its head on the plane, drag on the curve, or the slider; whole degrees) and the tangent line of the level
 *     curve through a. Right: θ ↦ D_û f(a) = |∇f| cos(θ − θ_∇) over 0 … 360° with the current θ marked (filled within 3° of
 *     the gradient direction, else hollow), dashed bounds ±|∇f| and a dashed accent mark at θ_∇.
 * mode 'field' (button "שדה הגרדיאנטים"): the contour map with ∇f on a 9 × 9 grid (one scale factor per preset, printed),
 *     the draggable point `start` (its level curve bold) and, with `path` ("מסלול העלייה התלולה"), the curve of steepest
 *     ascent from `start` (numerical steps along ∇f/|∇f|, a probe), crossing the level curves at right angles.
 * mode 'surface' (button "משטח גובה"): the level surface F = c as a wireframe of sections (circles z = h and meridians),
 *     the point P = param(θ, h), ∇F(P) (accent, filled head, scaled by a printed factor per surface) and the tangent plane
 *     F_x(x − x₀) + F_y(y − y₀) + F_z(z − z₀) = 0 as a patch; where ∇F = 0 (the cone's vertex) no plane is drawn and the
 *     readout says "∇F = 0: אין מישור משיק כאן". For `hyper`, the slider a (−2 … 2, step 0.5) changes x² + y² − z² = a
 *     (one sheet / cone / two sheets, named in the readout); h skips the gap |h| < √(−a) of the two sheets.
 *
 * Props (defaults): id (required); mode ('steep'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f (a GD id: ellip, hill, xy, xexp, wave; 'ellip'); a ([x, y] = the point of `steep`, the preset's a0; or, as a number,
 * the value a of the hyperboloid, 1); deg (0, whole degrees); path (false); start ([x, y], the preset's a0); s (an LS id:
 * sphere, ellipsoid, hyper; 'sphere'); theta (45°, 0 … 359); h (1, within the surface's range); az (35), el (25; 5 … 80).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; the step key `a` is an array for
 * the point and a number for the hyperboloid; a new f without a / start puts both at that preset's a0 (the same f keeps
 * them). A step and the reset button ("איפוס") end any drag. A state set by a step never ticks a task, and a state that
 * already had a task's property when a step or reset made it must be left and found again. The learner can also pick the
 * function from a select "הפונקציה" (steep, field) or the surface from "המשטח" (surface). The point of `steep` and the
 * start of `field` are separate states (a, start); a drag moves the one of the current mode.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button or toggle):
 *   steep:   gs-max (û within 3° of ∇f where |∇f| > 0.1), gs-level (û within 3° of a tangent direction of the level curve,
 *            i.e. D_û f = 0, where |∇f| > 0.1), gs-down (û within 3° of −∇f where |∇f| > 0.1)
 *   field:   gf-path (path on and the learner drags the start), gf-move (the learner's drags of the start (or of the point of
 *            `steep`) have visited three different level bands floor(f / step) since the last step / reset)
 *   surface: sf-move (θ moved by ≥ 90° or h by ≥ 1 from its value at the last step / reset / mode or surface change),
 *            sf-kind (surface hyper, a has been positive, zero and negative, in any order; the value at the last step / reset / surface
 *            change counts as visited)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "הכיוון התלול", "שדה הגרדיאנטים", "משטח גובה"; field: the toggle "מסלול
 *     העלייה התלולה"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    the function "הפונקציה" (GD ids) or the surface "המשטח" (LS ids)
 *   [data-control="deg"] input        steep: û's angle (0 … 359, step 1)
 *   [data-control="theta"], [data-control="h"], [data-control="a"], [data-control="az"], [data-control="el"] input
 *                                     surface: θ (0 … 359), h (the surface's range, step 0.05), a (hyper only: −2 … 2, step
 *                                     0.5); az (0 … 359) and el (5 … 80) turn the 3D view
 *   canvas                            steep and field: drag on the plane moves the point (steep: or û's head when the pointer
 *                                     starts within 18 px of it); steep: drag on the curve sets θ; surface: drag turns the
 *                                     view; ←/→ move deg by 1° (steep; shift: 10°) or turn the view (surface)
 *   [data-readout=…]                  steep: fn, scale, point, grad (∇f(a)), len (|∇f(a)|), dir (û), rate (D_û f), angle (not
 *                                     at ∇f = 0), zero (only at ∇f = 0)
 *                                     field: fn, scale, point, grad, len, path (with path)
 *                                     surface: fn, kind (hyper), scale, point (P), grad (∇F(P)), plane (tangent plane) or
 *                                     noplane (∇F = 0)
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  A_MAX,
  A_MIN,
  A_STEP,
  GD,
  GD_IDS,
  HYPER_KIND_HE,
  LS_IDS,
  angleToGrad,
  clampH,
  fieldGrid,
  grad,
  gradAngle,
  gradLen,
  hyperKind,
  isGdId,
  isLsId,
  levelBand,
  levelSurface,
  rate,
  steepestPath,
  tangentPlaneTex,
  type GdId,
  type HyperKind,
  type LsId,
  type Pt,
} from '~/math/gradfield';
import type { Vec3 } from '~/math/vec';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { camera, makeProjector, orthoBasis } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines } from './core/contour';
import { sci } from './core/format';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawWire, fillPoly } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './GradLab.css';

export type GradMode = 'steep' | 'field' | 'surface';

export interface GradLabProps {
  id: string;
  mode?: GradMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: GradMode[];
  /** a GD id */
  f?: string;
  /** the point [x, y] (steep) or, as a number, the value a of the hyperboloid x² + y² − z² = a */
  a?: readonly [number, number] | number;
  deg?: number;
  path?: boolean;
  start?: readonly [number, number];
  /** an LS id */
  s?: string;
  theta?: number;
  h?: number;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: GradMode;
  f: GdId;
  aPt: Pt;
  deg: number;
  path: boolean;
  start: Pt;
  s: LsId;
  theta: number;
  h: number;
  aHyp: number;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'gs-max': `סובבו את ${ltr('û')} עד שהוא מצביע בכיוון ${ltr('∇f')} (בטווח 3 מעלות). מה הערך של ${ltr('D_û f')} אז, ומה הוא לעומת ${ltr('|∇f|')}?`,
  'gs-level': `מצאו כיוון ${ltr('û')} שבו ${ltr('D_û f = 0')} (בטווח 3 מעלות). איך הכיוון הזה קשור לקו הגובה ולמשיק המקווקו?`,
  'gs-down': `סובבו את ${ltr('û')} לכיוון ${ltr('−∇f')} (בטווח 3 מעלות). מה הערך של ${ltr('D_û f')}?`,
  'gf-path': `הדליקו את "מסלול העלייה התלולה" וגררו את נקודת ההתחלה. באיזו זווית המסלול חותך את קווי הגובה?`,
  'gf-move': 'גררו את הנקודה על פני שלושה פסי גובה שונים (בין קווי גובה שונים). האם כיוון החץ משתנה, והאם הוא משתנה בגודל?',
  'sf-move': `הזיזו את ${ltr('φ')} ב-90 מעלות לפחות או את ${ltr('h')} ביחידה אחת לפחות. מה קורה לחץ ${ltr('∇F')} ולמישור המשיק?`,
  'sf-kind': `בחרו את ${ltr('x² + y² − z² = a')} והעבירו את ${ltr('a')} דרך ערך חיובי, דרך אפס ודרך ערך שלילי. איזה משטח מקבלים בכל אחד, ומה קורה ל-${ltr('∇F')} בקדקוד החרוט?`,
};

const MODE_LABEL: Record<GradMode, string> = { steep: 'הכיוון התלול', field: 'שדה הגרדיאנטים', surface: 'משטח גובה' };

const DEFAULT_AZ = 35;
const DEFAULT_EL = 25;
const EL_MIN = 5;
const EL_MAX = 80;
const TAU = 2 * Math.PI;
const NEAR_DEG = 3;
const MIN_GRAD = 0.1;
const HEAD_HIT = 18;
const R3 = 4.1;
const PLANE_HALF = 1.1;
const U_LEN = 1;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const coord = (x: number) => {
  if (Number.isNaN(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
const wrap360 = (a: number) => ((a % 360) + 360) % 360;
const angDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const fixDeg = (d: number) => wrap360(Math.round(d));
const fixA = (a: number) => clamp(roundTo(a, A_STEP), A_MIN, A_MAX);
const fixEl = (v: number) => clamp(Math.round(v), EL_MIN, EL_MAX);
const ptOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const fixPt = (id: GdId, q: Pt): Pt => [clamp(roundTo(q[0], 0.1), GD[id].window.x[0], GD[id].window.x[1]), clamp(roundTo(q[1], 0.1), GD[id].window.y[0], GD[id].window.y[1])];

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
/** a thin solid shaft with an OPEN (chevron) head: a unit direction û */
function openArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.8) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width);
  chevron(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(10, L * 0.5), color);
}
function polyline(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, width: number, dash: number[] = []) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.stroke();
  ctx.restore();
}

/** the plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: 'x', ticks: niceTicks(win.x[0], win.x[1], 6), format }, { min: win.y[0], max: win.y[1], label: 'y', ticks: niceTicks(win.y[0], win.y[1], 5), format });
}

/** the contour map: level curves f = k·step thin and labelled, the one through f0 bold */
function drawLevels(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, id: GdId, f0: number) {
  const g = GD[id];
  const box = { xmin: pl.x.min, xmax: pl.x.max, ymin: pl.y.min, ymax: pl.y.max };
  ctx.save();
  ctx.beginPath();
  ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
  ctx.clip();
  const lines = contourLines(g.f, box, { nx: 120, ny: 120, step: g.levelStep, offset: 0 });
  const longest = new Map<number, { pts: [number, number][]; len: number }>();
  for (const ln of lines) {
    const pts = ln.points.map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]);
    polyline(ctx, pts, withAlpha(p.ink, 0.5), 1.2);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const best = longest.get(ln.k);
    if (!best || len > best.len) longest.set(ln.k, { pts, len });
  }
  for (const [k, v] of longest) {
    if (v.len < 56) continue;
    const m = v.pts[Math.floor(v.pts.length / 2)];
    haloText(ctx, p, minus(String(Number((k * g.levelStep).toPrecision(6)))), m[0], m[1], { font: `600 10px ${p.fontUi}`, color: p.ink2 });
  }
  // the level through the point, bold (the level set f − f0 = 0)
  const bold = contourLines((x, y) => g.f(x, y) - f0, box, { nx: 160, ny: 160, step: 1e6, offset: 0 });
  for (const ln of bold) polyline(ctx, ln.points.map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]), p.ink, 2.8);
  ctx.restore();
}

function layout(w: number, h: number): { left: Box; right: Box } {
  if (w >= 520) {
    const split = Math.round(w * 0.5);
    return { left: { x: 54, y: 10, w: Math.max(1, split - 62), h: Math.max(1, h - 46) }, right: { x: split + 50, y: 12, w: Math.max(1, w - split - 50 - 14), h: Math.max(1, h - 50) } };
  }
  const unit = (h - 6) / 2.1;
  return { left: { x: 46, y: 8, w: Math.max(1, w - 58), h: Math.max(1, unit - 8 - 28) }, right: { x: 46, y: 6 + unit + 4, w: Math.max(1, w - 58), h: Math.max(1, 1.1 * unit - 4 - 34) } };
}

interface Hit {
  plane: Plot | null;
  curve: Plot | null;
  three: Box | null;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function GradLab(props: GradLabProps) {
  const startMode: GradMode = props.mode ?? 'steep';
  const modes: GradMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: GdId = isGdId(props.f) ? props.f : 'ellip';
    const s: LsId = isLsId(props.s) ? props.s : 'sphere';
    const aHyp = typeof props.a === 'number' ? fixA(props.a) : 1;
    const aPt = ptOf(props.a) ?? GD[f].a0;
    return {
      mode: startMode,
      f,
      aPt: fixPt(f, aPt),
      deg: fixDeg(props.deg ?? 0),
      path: props.path ?? false,
      start: fixPt(f, ptOf(props.start) ?? GD[f].a0),
      s,
      theta: wrap360(Math.round(props.theta ?? 45)),
      h: clampH(levelSurface(s, aHyp), roundTo(props.h ?? 1, 0.05)),
      aHyp,
      az: wrap360(props.az ?? DEFAULT_AZ),
      el: fixEl(props.el ?? DEFAULT_EL),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const hit = useRef<Hit>({ plane: null, curve: null, three: null });
  const drag = useRef<{ kind: 'point' | 'dir' | 'curve' | 'rot'; x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const bands = useRef<Set<number>>(new Set());
  const kinds = useRef<Set<HyperKind>>(new Set());
  const base = useRef({ theta: setup.theta, h: setup.h });

  const aimed = (s: Setup) => (gradLen(s.f, s.aPt[0], s.aPt[1]) > MIN_GRAD ? angleToGrad(s.f, s.aPt, s.deg) : null);
  const RULES: Record<string, Rule> = {
    'gs-max': { needs: ['deg', 'aPt', 'f', 'mode'], state: (s) => s.mode === 'steep' && (aimed(s) ?? 999) <= NEAR_DEG + 1e-9 },
    'gs-level': { needs: ['deg', 'aPt', 'f', 'mode'], state: (s) => s.mode === 'steep' && aimed(s) !== null && Math.abs((aimed(s) as number) - 90) <= NEAR_DEG + 1e-9 },
    'gs-down': { needs: ['deg', 'aPt', 'f', 'mode'], state: (s) => s.mode === 'steep' && aimed(s) !== null && (aimed(s) as number) >= 180 - NEAR_DEG - 1e-9 },
    'gf-path': { needs: ['start'], event: true, state: (s, p) => s.mode === 'field' && s.path && p.start !== undefined },
    'gf-move': { needs: ['start', 'aPt'], event: true, state: (s) => (s.mode === 'field' || s.mode === 'steep') && bands.current.size >= 3 },
    'sf-move': {
      needs: ['theta', 'h'],
      state: (s) => s.mode === 'surface' && (angDiff(s.theta, base.current.theta) >= 90 - 1e-9 || Math.abs(s.h - base.current.h) >= 1 - 1e-9),
    },
    'sf-kind': { needs: ['aHyp'], event: true, state: (s) => s.mode === 'surface' && s.s === 'hyper' && kinds.current.size >= 3 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    base.current = { theta: s.theta, h: s.h };
    bands.current = new Set();
    kinds.current = new Set(s.s === 'hyper' ? [hyperKind(s.aHyp)] : []);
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as GradMode) ? (st.mode as GradMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isGdId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          next.aPt = GD[st.f].a0;
          next.start = GD[st.f].a0;
        }
        const pa = ptOf(st.a);
        if (pa) next.aPt = fixPt(next.f, pa);
        const na = num(st.a);
        if (na !== null) next.aHyp = fixA(na);
        const ps = ptOf(st.start);
        if (ps) next.start = fixPt(next.f, ps);
        const sd = num(st.deg);
        if (sd !== null) next.deg = fixDeg(sd);
        next.path = bool(st.path) ?? prev.path;
        if (isLsId(st.s)) next.s = st.s;
        const sth = num(st.theta);
        if (sth !== null) next.theta = wrap360(Math.round(sth));
        const sh = num(st.h);
        if (sh !== null) next.h = roundTo(sh, 0.05);
        next.h = clampH(levelSurface(next.s, next.aHyp), next.h);
        const saz = num(st.az);
        if (saz !== null) next.az = wrap360(saz);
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
  const drawPlaneBase = (ctx: CanvasRenderingContext2D, p: Palette, box: Box, s: Setup, q: Pt): Plot => {
    const g = GD[s.f];
    const pl = planePlot(box, g.window);
    drawAxes(ctx, pl, p, { grid: false });
    drawLevels(ctx, p, pl, s.f, g.f(q[0], q[1]));
    return pl;
  };

  const drawSteep = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const g = GD[s.f];
    const { left, right } = layout(view.w, view.h);
    const a = s.aPt;
    const pl = drawPlaneBase(ctx, p, left, s, a);
    hits.plane = pl;
    const [gx, gy] = grad(s.f, a[0], a[1]);
    const m = Math.hypot(gx, gy);
    const ax = pl.px(a[0]);
    const ay = pl.py(a[1]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    if (m > 1e-9) {
      // the tangent line of the level curve through a: direction (−f_y, f_x)
      const L = (pl.x.max - pl.x.min + pl.y.max - pl.y.min) * 2;
      const tx = -gy / m;
      const ty = gx / m;
      line(ctx, pl.px(a[0] - tx * L), pl.py(a[1] - ty * L), pl.px(a[0] + tx * L), pl.py(a[1] + ty * L), withAlpha(p.accent, 0.9), 1.3, [6, 5]);
      arrow(ctx, ax, ay, pl.px(a[0] + g.gradScale * gx), pl.py(a[1] + g.gradScale * gy), { color: p.accent, width: 3, head: 11 });
      haloText(ctx, p, '∇f', pl.px(a[0] + g.gradScale * gx) + 12, pl.py(a[1] + g.gradScale * gy) - 8, { font: `700 13px ${p.fontUi}`, color: p.accent });
    }
    const al = (s.deg * Math.PI) / 180;
    const ux = pl.px(a[0] + U_LEN * Math.cos(al));
    const uy = pl.py(a[1] + U_LEN * Math.sin(al));
    openArrow(ctx, ax, ay, ux, uy, p.ink, 2);
    haloText(ctx, p, 'û', ux + 10 * Math.cos(al), uy - 10 * Math.sin(al), { font: `700 13px ${p.fontUi}` });
    dot(ctx, ax, ay, 5.6, p.ink, p.paper);
    ctx.restore();

    // right: θ ↦ D_û f(a)
    const mm = m > 1e-9 ? m : 1;
    const cp = makePlot(right, { min: 0, max: 360, label: 'θ (°)', ticks: [0, 90, 180, 270, 360], format: (v) => String(v) }, { min: -1.2 * mm, max: 1.2 * mm, label: 'D', ticks: [-mm, 0, mm], format: (v) => minus(sci(v, 3)) });
    hits.curve = cp;
    drawAxes(ctx, cp, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(cp.box.x, cp.box.y - 2, cp.box.w, cp.box.h + 4);
    ctx.clip();
    line(ctx, cp.box.x, cp.py(0), cp.box.x + cp.box.w, cp.py(0), withAlpha(p.ink2, 0.8), 1.2);
    for (const sg of [-1, 1]) line(ctx, cp.box.x, cp.py(sg * mm), cp.box.x + cp.box.w, cp.py(sg * mm), withAlpha(p.ink2, 0.9), 1.2, [6, 5]);
    const pts: [number, number][] = [];
    for (let d = 0; d <= 360; d += 2) pts.push([cp.px(d), cp.py(rate(s.f, a, d))]);
    polyline(ctx, pts, p.curve, 2.6);
    const ag = gradAngle(s.f, a);
    if (ag !== null) {
      for (const d of [ag, ag + 180]) line(ctx, cp.px(wrap360(d)), cp.box.y, cp.px(wrap360(d)), cp.box.y + cp.box.h, withAlpha(p.accent, 0.8), 1.2, d === ag ? [3, 4] : [1.5, 4]);
    }
    const cx = cp.px(s.deg);
    const cy = cp.py(rate(s.f, a, s.deg));
    line(ctx, cx, cp.box.y, cx, cp.box.y + cp.box.h, withAlpha(p.ink, 0.45), 1.1, [2, 4]);
    const near = ag !== null && angDiff(s.deg, ag) <= NEAR_DEG;
    if (near) dot(ctx, cx, cy, 6, p.accent, p.paper);
    else ring(ctx, cx, cy, 5.4, p.ink, p.paper, 2.2);
    ctx.restore();
    haloText(ctx, p, 'D_û f', cp.box.x + 6, cp.box.y + 9, { font: `700 12px ${p.fontUi}`, color: p.curve, align: 'left' });
    if (ag !== null) haloText(ctx, p, '∇f', clamp(cp.px(wrap360(ag)), cp.box.x + 12, cp.box.x + cp.box.w - 12), cp.box.y + cp.box.h - 9, { font: `700 12px ${p.fontUi}`, color: p.accent });
  };

  const drawField = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const g = GD[s.f];
    const box: Box = { x: 54, y: 10, w: Math.max(1, view.w - 54 - 14), h: Math.max(1, view.h - 46) };
    const pl = drawPlaneBase(ctx, p, box, s, s.start);
    hits.plane = pl;
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    const fg = fieldGrid(s.f);
    for (const q of fg.points) {
      const x1 = pl.px(q.x);
      const y1 = pl.py(q.y);
      const x2 = pl.px(q.x + fg.scale * q.gx);
      const y2 = pl.py(q.y + fg.scale * q.gy);
      if (Math.hypot(x2 - x1, y2 - y1) < 4) {
        dot(ctx, x1, y1, 1.8, p.accent, p.paper);
        continue;
      }
      arrow(ctx, x1, y1, x2, y2, { color: p.accent, width: 1.9, head: 7 });
    }
    if (s.path) {
      const ds = Math.min(g.window.x[1] - g.window.x[0], g.window.y[1] - g.window.y[0]) / 90;
      const pts = steepestPath(s.f, s.start, ds, 500).map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]);
      polyline(ctx, pts, p.paper, 5.5);
      polyline(ctx, pts, p.accent, 2.8, [7, 5]);
      if (pts.length > 8) {
        const m = pts[Math.floor(pts.length * 0.6)];
        haloText(ctx, p, 'חישוב נומרי', m[0] + 8, m[1] - 12, { font: `700 12px ${p.fontUi}`, color: p.accent, align: 'left' });
      }
    }
    dot(ctx, pl.px(s.start[0]), pl.py(s.start[1]), 6, p.ink, p.paper);
    ctx.restore();
  };

  const drawSurface = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const surf = levelSurface(s.s, s.aHyp);
    const box: Box = { x: 4, y: 4, w: Math.max(1, view.w - 8), h: Math.max(1, view.h - 8) };
    hits.three = box;
    const fr = makeProjector(camera(s.az, s.el), { cx: box.x + box.w / 2, cy: box.y + box.h / 2, scale: (0.46 * Math.min(box.w, box.h)) / R3 });
    const xy = (q: Vec3): [number, number] => {
      const r = fr(q);
      return [r[0], r[1]];
    };
    // axes
    for (const [to, name] of [[[3.6, 0, 0], 'x'], [[0, 3.6, 0], 'y'], [[0, 0, 3.4], 'z']] as [Vec3, string][]) {
      const [ox, oy] = xy([0, 0, 0]);
      const [tx, ty] = xy(to);
      arrow(ctx, ox, oy, tx, ty, { color: p.ink2, width: 1.3, head: 7, alpha: 0.75 });
      const l = Math.hypot(tx - ox, ty - oy) || 1;
      haloText(ctx, p, name, tx + ((tx - ox) / l) * 10, ty + ((ty - oy) / l) * 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    }
    // the wireframe: circles z = h and meridians θ = const, only where the surface exists
    const [h0, h1] = surf.hRange;
    const ints: [number, number][] = surf.hGap ? [[h0, surf.hGap[0]], [surf.hGap[1], h1]] : [[h0, h1]];
    const runs: Vec3[][] = [];
    for (const [lo, hi] of ints) {
      const n = Math.max(2, Math.round((11 * (hi - lo)) / (h1 - h0)));
      for (let i = 0; i <= n; i++) {
        const h = lo + ((hi - lo) * i) / n;
        const run: Vec3[] = [];
        for (let k = 0; k <= 72; k++) {
          const q = surf.param((TAU * k) / 72, h);
          if (q) run.push(q);
        }
        if (run.length > 1) runs.push(run);
      }
      for (let m = 0; m < 12; m++) {
        const run: Vec3[] = [];
        for (let k = 0; k <= 60; k++) {
          const q = surf.param((TAU * m) / 12, lo + ((hi - lo) * k) / 60);
          if (q) run.push(q);
        }
        if (run.length > 1) runs.push(run);
      }
    }
    drawWire(ctx, runs, fr, [-R3, R3], { color: p.curve, width: 1.1, alpha: 0.85, fade: 0.6 });
    const P = surf.param((s.theta * Math.PI) / 180, s.h);
    if (!P) return;
    const n: Vec3 = [surf.Fx(...P), surf.Fy(...P), surf.Fz(...P)];
    const nm = Math.hypot(...n);
    if (nm > 1e-9) {
      const [e1, e2] = orthoBasis(n);
      const at = (u: number, v: number): Vec3 => [P[0] + u * e1[0] + v * e2[0], P[1] + u * e1[1] + v * e2[1], P[2] + u * e1[2] + v * e2[2]];
      const Lh = PLANE_HALF;
      fillPoly(ctx, [at(-Lh, -Lh), at(Lh, -Lh), at(Lh, Lh), at(-Lh, Lh)], fr, p.accent, 0.22);
      const grid: Vec3[][] = [];
      for (let i = 0; i < 5; i++) {
        const c = -Lh + (2 * Lh * i) / 4;
        grid.push([at(c, -Lh), at(c, Lh)], [at(-Lh, c), at(Lh, c)]);
      }
      drawWire(ctx, grid, fr, [-R3, R3], { color: p.accent, width: 1.2, alpha: 0.95, fade: 0.35 });
      const k = ARROW_SCALE[s.s];
      const T = fr([P[0] + k * n[0], P[1] + k * n[1], P[2] + k * n[2]]);
      const Q = fr(P);
      arrow(ctx, Q[0], Q[1], T[0], T[1], { color: p.accent, width: 3, head: 11 });
      haloText(ctx, p, '∇F', T[0] + 12, T[1] - 8, { font: `700 13px ${p.fontUi}`, color: p.accent });
      dot(ctx, Q[0], Q[1], 5.6, p.ink, p.paper);
    } else {
      const Q = fr(P);
      ring(ctx, Q[0], Q[1], 9, p.accent, p.paper, 2.2);
      dot(ctx, Q[0], Q[1], 4.6, p.ink, p.paper);
      haloText(ctx, p, '∇F = 0', Q[0] + 14, Q[1] - 12, { font: `700 12px ${p.fontUi}`, color: p.accent, align: 'left' });
    }
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const hits: Hit = { plane: null, curve: null, three: null };
    hit.current = hits;
    if (s0.mode === 'steep') drawSteep(ctx, p, view, hits);
    else if (s0.mode === 'field') drawField(ctx, p, view, hits);
    else drawSurface(ctx, p, view, hits);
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
  const gw = GD[setup.f].window;
  const baseAspect = (gw.x[1] - gw.x[0]) / (gw.y[1] - gw.y[0]);
  const aspect =
    setup.mode === 'steep' ? (narrow ? 0.8 : 1.6) : setup.mode === 'field' ? (narrow ? clamp(baseAspect, 0.95, 1.5) : clamp(baseAspect * 1.12, 1.25, 2.2)) : narrow ? 1.0 : 1.35;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if ((patch.mode !== undefined && patch.mode !== prev.mode) || (patch.s !== undefined && patch.s !== prev.s)) base.current = { theta: next.theta, h: next.h };
    if ('f' in patch) bands.current = new Set();
    if ('start' in patch && next.mode === 'field') bands.current.add(levelBand(next.f, next.start[0], next.start[1]));
    if ('aPt' in patch && next.mode === 'steep') bands.current.add(levelBand(next.f, next.aPt[0], next.aPt[1]));
    if (('aHyp' in patch || 's' in patch) && next.s === 'hyper') kinds.current.add(hyperKind(next.aHyp));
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

  const setDeg = (d: number) => {
    const nv = fixDeg(d);
    if (nv !== cur.current.deg) apply({ deg: nv });
  };
  const setPoint = (q: Pt) => {
    const c = cur.current;
    const nv = fixPt(c.f, q);
    if (c.mode === 'field') {
      if (nv[0] !== c.start[0] || nv[1] !== c.start[1]) apply({ start: nv });
    } else if (nv[0] !== c.aPt[0] || nv[1] !== c.aPt[1]) apply({ aPt: nv });
  };
  const setTheta = (d: number) => {
    const nv = wrap360(Math.round(d));
    if (nv !== cur.current.theta) apply({ theta: nv });
  };
  const setH = (v: number) => {
    const c = cur.current;
    const nv = clampH(levelSurface(c.s, c.aHyp), roundTo(v, 0.05));
    if (nv !== c.h) apply({ h: nv });
  };
  const setA = (v: number) => {
    const c = cur.current;
    const nv = fixA(v);
    if (nv === c.aHyp) return;
    apply({ aHyp: nv, h: clampH(levelSurface(c.s, nv), c.h) });
  };
  const setView = (az: number, el: number) => {
    const naz = wrap360(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };

  /* ---------------------------------------------------------------- pointer */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const dragMove = (kind: 'point' | 'dir' | 'curve', e: PointerEvent) => {
    const h = hit.current;
    const c = cur.current;
    if (kind === 'curve' && h.curve) {
      setDeg(clamp(((e.offsetX - h.curve.box.x) / h.curve.box.w) * 360, 0, 359));
    } else if (kind === 'dir' && h.plane) {
      const w = worldOf(h.plane, e);
      setDeg((Math.atan2(w[1] - c.aPt[1], w[0] - c.aPt[0]) * 180) / Math.PI);
    } else if (kind === 'point' && h.plane) setPoint(worldOf(h.plane, e));
  };
  const onPointerDown = (e: PointerEvent) => {
    const h = hit.current;
    const c = cur.current;
    let kind: 'point' | 'dir' | 'curve' | 'rot' | null = null;
    if (c.mode === 'surface') kind = 'rot';
    else if (h.curve && inBox(h.curve.box, e.offsetX, e.offsetY)) kind = 'curve';
    else if (h.plane && inBox(h.plane.box, e.offsetX, e.offsetY)) {
      kind = 'point';
      if (c.mode === 'steep') {
        const al = (c.deg * Math.PI) / 180;
        const hx = h.plane.px(c.aPt[0] + U_LEN * Math.cos(al));
        const hy = h.plane.py(c.aPt[1] + U_LEN * Math.sin(al));
        if (Math.hypot(e.offsetX - hx, e.offsetY - hy) <= HEAD_HIT) kind = 'dir';
      }
    }
    if (!kind) return;
    drag.current = { kind, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (kind !== 'rot') dragMove(kind, e);
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'rot') {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      setView(cur.current.az - dx * 0.5, cur.current.el + dy * 0.4);
    } else dragMove(d.kind, e);
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const left = e.key === 'ArrowLeft';
    if (!left && e.key !== 'ArrowRight') return;
    if (c.mode === 'steep') setDeg(c.deg + (left ? -1 : 1) * (e.shiftKey ? 10 : 1));
    else if (c.mode === 'surface') setView(c.az + (left ? -5 : 5), c.el);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'surface') {
      const surf = levelSurface(s.s, s.aHyp);
      const P = surf.param((s.theta * Math.PI) / 180, s.h);
      if (!P) return 'הנקודה לא על המשטח.';
      const n = [surf.Fx(...P), surf.Fy(...P), surf.Fz(...P)];
      return `P = (${coord(P[0])}, ${coord(P[1])}, ${coord(P[2])}), ∇F = (${coord(n[0])}, ${coord(n[1])}, ${coord(n[2])}).`;
    }
    const q = s.mode === 'field' ? s.start : s.aPt;
    const [gx, gy] = grad(s.f, q[0], q[1]);
    if (s.mode === 'field') return `הנקודה (${coord(q[0])}, ${coord(q[1])}): ∇f = (${coord(gx)}, ${coord(gy)}).`;
    return `θ = ${s.deg}°: D_û f = ${fmt(rate(s.f, q, s.deg), 3)}, |∇f| = ${fmt(Math.hypot(gx, gy), 3)}.`;
  }

  const g = GD[setup.f];
  const surfNow = levelSurface(setup.s, setup.aHyp);
  const label =
    setup.mode === 'steep'
      ? `איור חי: קווי הגובה של f(x, y) = ${g.formula} בקנה מידה שווה בשני הצירים, הנקודה a, חץ הגרדיאנט ∇f בקו מלא עם ראש מלא, הכיוון û בחץ דק עם ראש פתוח והמשיק לקו הגובה בקו מקווקו. מימין הגרף של D_û f כפונקציה של זווית הכיוון, בין ${minus('±|∇f|')}.`
      : setup.mode === 'field'
        ? `איור חי: קווי הגובה של f(x, y) = ${g.formula} ועליהם חיצי הגרדיאנט בשבכה של 9 על 9, מוגדלים כולם באותו מקדם. נקודה הניתנת לגרירה, וכשהמסלול דולק עקום העלייה התלולה ממנה, מחושב נומרית, החותך את קווי הגובה בזוויות ישרות.`
        : `איור חי: משטח הגובה ${surfNow.text} כמסגרת של חתכים, נקודה P עליו, חץ הגרדיאנט ∇F בנקודה והמישור המשיק, הניצב ל-∇F.`;

  let readout: ComponentChildren;
  if (setup.mode === 'surface') {
    const P = surfNow.param((setup.theta * Math.PI) / 180, setup.h);
    const n: Vec3 | null = P ? [surfNow.Fx(...P), surfNow.Fy(...P), surfNow.Fz(...P)] : null;
    const zero = !n || Math.hypot(...n) < 1e-9;
    const tex = P ? tangentPlaneTex(setup.s, P, setup.aHyp) : null;
    const kind = hyperKind(setup.aHyp);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>F(x, y, z) = {surfNow.text}</M>
        </span>
        {setup.s === 'hyper' && (
          <span class="rtl-row" data-readout="kind">
            לפי <M>a = {minus(String(setup.aHyp))}</M> המשטח הוא <b>{HYPER_KIND_HE[kind]}</b>
          </span>
        )}
        <span class="rtl-row" data-readout="scale">
          חץ <M>∇F</M> בקנה מידה: יחידה אחת של גרדיאנט מצוירת באורך <M>{fmt(ARROW_SCALE[setup.s], 2)}</M> יחידות
        </span>
        {P && (
          <span class="q" data-readout="point">
            <M>
              P = (<b>{coord(P[0])}</b>, <b>{coord(P[1])}</b>, <b>{coord(P[2])}</b>)
            </M>
          </span>
        )}
        {n && (
          <span class="q" data-readout="grad">
            <M>
              ∇F(P) = (<b>{coord(n[0])}</b>, <b>{coord(n[1])}</b>, <b>{coord(n[2])}</b>)
            </M>
          </span>
        )}
        {zero ? (
          <span class="rtl-row" data-readout="noplane">
            <b>
              <M>∇F = 0</M>: אין מישור משיק כאן
            </b>
          </span>
        ) : (
          <span class="rtl-row" data-readout="plane">
            המישור המשיק: <M>{tex}</M>
          </span>
        )}
      </>
    );
  } else {
    const q = setup.mode === 'field' ? setup.start : setup.aPt;
    const [gx, gy] = grad(setup.f, q[0], q[1]);
    const m = Math.hypot(gx, gy);
    const fg = fieldGrid(setup.f);
    const scaleRow =
      setup.mode === 'steep' ? (
        <span class="rtl-row" data-readout="scale">
          חץ <M>∇f</M> בקנה מידה: יחידת גרדיאנט אחת מצוירת באורך <M>{fmt(g.gradScale, 2)}</M> יחידות; <M>û</M> הוא וקטור יחידה באורך <M>1</M>; קווי הגובה הם <M>f = k·{g.levelStep}</M>
        </span>
      ) : (
        <span class="rtl-row" data-readout="scale">
          כל החיצים מוגדלים באותו מקדם: יחידת גרדיאנט אחת מצוירת באורך <M>{fmt(fg.scale, 2)}</M> יחידות; קווי הגובה הם <M>f = k·{g.levelStep}</M>
        </span>
      );
    if (setup.mode === 'steep') {
      const al = (setup.deg * Math.PI) / 180;
      const ang = angleToGrad(setup.f, q, setup.deg);
      readout = (
        <>
          <span class="q" data-readout="fn">
            <M>f(x, y) = {g.formula}</M>
          </span>
          {scaleRow}
          <span class="q" data-readout="point">
            <M>
              a = (<b>{coord(q[0])}</b>, <b>{coord(q[1])}</b>), f(a) = <b>{coord(g.f(q[0], q[1]))}</b>
            </M>
          </span>
          <span class="q" data-readout="grad">
            <M>
              ∇f(a) = (<b>{coord(gx)}</b>, <b>{coord(gy)}</b>)
            </M>
          </span>
          <span class="q" data-readout="len">
            <M>
              |∇f(a)| = <b>{fmt(m, 4)}</b>
            </M>
          </span>
          <span class="q" data-readout="dir">
            <M>
              û = (cos {setup.deg}°, sin {setup.deg}°) = (<b>{coord(Math.cos(al))}</b>, <b>{coord(Math.sin(al))}</b>)
            </M>
          </span>
          <span class="q" data-readout="rate">
            <M>
              D<sub>û</sub>f(a) = ∇f·û = <b>{fmt(rate(setup.f, q, setup.deg), 4)}</b>
            </M>
          </span>
          {ang === null ? (
            <span class="rtl-row" data-readout="zero">
              <b>
                <M>∇f = 0</M>: אין כיוון של עלייה תלולה
              </b>
            </span>
          ) : (
            <span class="rtl-row" data-readout="angle">
              הזווית בין <M>û</M> לבין <M>∇f</M>: <M><b>{fmt(ang, 3)}°</b></M>
            </span>
          )}
        </>
      );
    } else {
      readout = (
        <>
          <span class="q" data-readout="fn">
            <M>f(x, y) = {g.formula}</M>
          </span>
          {scaleRow}
          <span class="q" data-readout="point">
            <M>
              (x, y) = (<b>{coord(q[0])}</b>, <b>{coord(q[1])}</b>), f = <b>{coord(g.f(q[0], q[1]))}</b>
            </M>
          </span>
          <span class="q" data-readout="grad">
            <M>
              ∇f = (<b>{coord(gx)}</b>, <b>{coord(gy)}</b>)
            </M>
          </span>
          <span class="q" data-readout="len">
            <M>
              |∇f| = <b>{fmt(m, 4)}</b>
            </M>
          </span>
          {setup.path && (
            <span class="rtl-row" data-readout="path">
              המסלול מחושב נומרית (צעדים קטנים לאורך <M>∇f/|∇f|</M>): בדיקה ולא הוכחה
            </span>
          )}
        </>
      );
    }
  }

  const hy = setup.s === 'hyper';

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'surface' ? 'grab' : 'crosshair'}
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
                <Toggle key={m} label={MODE_LABEL[m]} on={setup.mode === m} onChange={() => apply({ mode: m })} />
              ))}
            </div>
          )}
          {setup.mode === 'surface' ? (
            <label class="gdl-select" data-control="preset">
              <span class="gdl-lab">המשטח</span>
              <select
                dir="ltr"
                value={setup.s}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  const c = cur.current;
                  if (isLsId(id) && id !== c.s) {
                    apply({ s: id, h: clampH(levelSurface(id, c.aHyp), c.h) });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {LS_IDS.map((id) => (
                  <option key={id} value={id}>
                    {id === 'hyper' ? 'x² + y² − z² = a' : levelSurface(id).text}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label class="gdl-select" data-control="preset">
              <span class="gdl-lab">הפונקציה</span>
              <select
                dir="ltr"
                value={setup.f}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isGdId(id) && id !== cur.current.f) {
                    apply({ f: id, aPt: GD[id].a0, start: GD[id].a0 });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {GD_IDS.map((id) => (
                  <option key={id} value={id}>
                    {`f = ${GD[id].formula}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          {setup.mode === 'steep' && (
            <div class="gdl-ctl" data-control="deg">
              <Slider label="כיוון û" value={setup.deg} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={setDeg} />
            </div>
          )}
          {setup.mode === 'field' && (
            <div class="group" role="group" aria-label="שכבות">
              <Toggle label="מסלול העלייה התלולה" on={setup.path} swatch="var(--accent)" onChange={(on) => apply({ path: on })} />
            </div>
          )}
          {setup.mode === 'surface' && (
            <>
              <div class="gdl-ctl" data-control="theta">
                <Slider label="הזווית φ" value={setup.theta} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={setTheta} />
              </div>
              <div class="gdl-ctl" data-control="h">
                <Slider label="הגובה h" value={setup.h} min={surfNow.hRange[0]} max={surfNow.hRange[1]} step={0.05} format={(v) => coord(v)} onChange={setH} />
              </div>
              {hy && (
                <div class="gdl-ctl" data-control="a">
                  <Slider label="הערך a" value={setup.aHyp} min={A_MIN} max={A_MAX} step={A_STEP} format={(v) => minus(String(v))} onChange={setA} />
                </div>
              )}
              <div class="gdl-ctl" data-control="az">
                <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(v, cur.current.el)} />
              </div>
              <div class="gdl-ctl" data-control="el">
                <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(cur.current.az, v)} />
              </div>
            </>
          )}
        </>
      }
    />
  );
}

/** the printed arrow scale of ∇F per surface: plane-3D units of arrow per unit of gradient */
const ARROW_SCALE: Record<LsId, number> = { sphere: 0.2, ellipsoid: 0.15, hyper: 0.2 };
