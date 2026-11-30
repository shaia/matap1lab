/**
 * MapLab (chapter 10.1, a function of two variables seen as a graph, a contour map, sections, a domain and limits along
 * paths): four modes. Maths: src/math/levels.ts, whose STORED closed forms (f, the level set of every graph preset as an
 * exact ellipse / circle / hyperbola / line, the section formulas, the domain conditions and boundaries, the limits along
 * y = m x and y = k x²) give every curve and every readout; nothing here is estimated, except the contour lines of the
 * `paths` map (marching squares, a drawing aid). Canvases are math space: LTR, x to the right, y up, EQUAL scales on both
 * axes in every plane view (a circle looks round); sliders for math quantities are `dir="ltr"`. The panels are laid out
 * inside ONE canvas (as in ParamLab), side by side on a desktop and stacked when the canvas is narrower than 560 px (a
 * phone), so nothing overflows sideways. The 3D views are an axonometric wireframe of real sections of the graph
 * (src/sims/core/graph3d.ts, no three.js), turned by dragging; the elevation stays within 5…80°.
 * Colour and shape code (never colour alone): the function's level curves = ink, thin (the level through the current c =
 * accent, bold, labelled); the graph's wireframe = --curve, faint with depth fading; the shading of the contour map is a
 * fixed grey tint, STRONGER where f is larger, and a few levels carry their value as a label; the plane z = c and the
 * section planes = accent, translucent; the level curve lifted onto the graph = accent, bold, solid; its drop onto the floor
 * = accent, dashed; the current point = ink, filled; a point outside the domain and the origin's hole = a hollow ring; the
 * domain = --delta-band fill with its boundary --delta, SOLID where the boundary belongs to the domain and DASHED where it
 * does not; the limit along a path = --limit, dashed.
 *
 * mode 'levels' (button "קווי גובה"): left the contour map of preset f of GR with the level f = c bold; right the 3D graph,
 *     the horizontal plane z = c, the level curve lifted onto the graph (bold) and dropped onto the floor z = 0 (dashed, with
 *     faint droplines). Readout: c, the level set's equation, its kind in Hebrew; for a point or an empty set the 3D panel
 *     says so. c by the slider, by dragging the round handle at the corner of the plane (vertical drag), or ↑/↓; dragging
 *     elsewhere on the 3D panel turns the view; ←/→ turn it by 5°.
 * mode 'slices' (button "חתכים"): left the contour map with the line y = at (axis 'y') or x = at (axis 'x'); right on top
 *     the 3D graph with the vertical section plane and the section curve (bold); right below (stacked on a phone) the section
 *     as a graph z = f(x, at) (or f(at, y)) on a fixed z scale. A select "החתך". Readout: the section's equation. `at` by the
 *     slider, by dragging on the map (the line follows the pointer) or ↑/↓ (0.1); ←/→ turn the 3D view.
 * mode 'domain' (button "תחום ההגדרה"): preset f of DM. The plane with the domain shaded, its boundary solid when included
 *     and dashed when not (also a removed chord), a draggable test point p (filled when inside, hollow when outside, snapped
 *     to 0.05) and the readout "בתחום" / "לא בתחום: …" naming the first failing condition, the conditions listed and the value
 *     f(p) inside. Sliders x and y move p too; the arrow keys move it by 0.05.
 * mode 'paths' (button "מסלולים"): preset f of LM at (0, 0). Left the contour map near the origin (window [−1, 1]²) with the
 *     path (a line y = mx or a parabola y = kx², select "המסלול") and a point moving on it at x; right f along the path against
 *     x with the limit along the path as a dashed line and the hole at x = 0 (hollow). Readout: the path, the value at x, the
 *     limit along the path (formula and number), and the preset's limit (or "אין גבול") with the bound where one is stored.
 *
 * Props (defaults): id (required); mode ('levels'); modes (the mode buttons shown; default the starting mode only);
 * tasks ([]). f (an id of GR for levels and slices, of DM for domain, of LM for paths; defaults 'bowl', 'disk', 'xy2' —
 * each mode keeps its own preset); c (the preset's c0; clamped to the preset's cRange); axis ('y'); at (0; clamped to the
 * window); az (35); el (28; clamped to 5…80); p ([x, y], the preset's default; clamped to the window); path ('line'); m (1;
 * −3…3); k (1; −3…3); x (0.8; −1…1).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; `f` is routed to the registry that
 * holds it; a new preset without `c` (or without `p`) puts c (or p) at that preset's default. A state set by a step never ticks
 * a task, and a state that already had a task's property when a step or reset made it must be left and found again (counters
 * such as the swept c range, the rotation and the travel of `at` start from the last step, reset or preset change). The learner
 * can also pick the preset from a select "הפונקציה".
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or button):
 *   levels:  lv-sweep (the learner has moved c over at least half of the preset's cRange since the last step / reset / preset
 *            change), lv-empty (preset bowl, c > 10), lv-rotate (the view azimuth or elevation differs by ≥ 30° from its value
 *            at the last step / reset / mode change)
 *   slices:  sl-switch (the learner switches `axis`), sl-move (the learner has moved `at` by ≥ 1 in total)
 *   domain:  dm-out (the learner drags p from inside to outside), dm-edge (preset lnparab or lnxy: p within 0.05 of the boundary)
 *   paths:   pt-two (preset xy2 or parab: the limits along the learner's own path choices include two that differ by ≥ 0.2),
 *            pt-lines (preset parab, path line: the learner moved m to three different values), pt-close (|x| ≤ 0.02)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "קווי גובה", "חתכים", "תחום ההגדרה", "מסלולים"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    the function "הפונקציה" (option values are the ids of the current mode's registry)
 *   [data-control="axis"] select      slices: "החתך" (values 'y', 'x')
 *   [data-control="path"] select      paths: "המסלול" (values 'line', 'parab')
 *   [data-control=…] input            c (levels; the preset's cRange, step cStep), at (slices; the window's range, step 0.1),
 *                                     px and py (domain; the window, step 0.05), m, k (paths; −3…3, step 0.1), x (paths; −1…1,
 *                                     step 0.01), az (0…359, step 1) and el (5…80, step 1) (levels, slices)
 *   canvas                            drag: levels moves c (the handle) or turns the view; slices moves `at` on the map or turns
 *                                     the view; domain moves p; paths moves x. Keys: see the modes above
 *   [data-readout=…]                  levels: fn, c, eq, kind, empty (only for an empty set), point (only for a point set)
 *                                     slices: fn, axis, at, eq
 *                                     domain: fn, text, conds, status (data-inside="true"|"false"), p, value (inside), area
 *                                     paths: fn, path, x, value, along, limit, bound (a stored bound)
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  DM,
  DM_IDS,
  GR,
  GR_IDS,
  LM,
  LM_IDS,
  alongPath,
  boundaryDistance,
  inDomain,
  isDmId,
  isGrId,
  isLmId,
  lineIn,
  pathLimit,
  section,
  texToText,
  type BoundaryCurve,
  type DmId,
  type GrId,
  type LmId,
  type PathKind,
  type Vec2,
  type Win,
} from '~/math/levels';
import type { Vec3 } from '~/math/vec';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines, type ContourLine } from './core/contour';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, drawCurve, makePlot, type Box, type Plot } from './core/plot';
import { drawWire, fillPoly, graphSection, graphWire, rectAt, type GraphBox } from './core/graph3d';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './MapLab.css';

export type MapMode = 'levels' | 'slices' | 'domain' | 'paths';

export interface MapLabProps {
  id: string;
  mode?: MapMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: MapMode[];
  /** an id of GR (levels, slices), DM (domain) or LM (paths) */
  f?: string;
  c?: number;
  axis?: 'x' | 'y';
  at?: number;
  az?: number;
  el?: number;
  p?: [number, number];
  path?: PathKind;
  m?: number;
  k?: number;
  x?: number;
  tasks?: string[];
}

interface Setup {
  mode: MapMode;
  g: GrId;
  dm: DmId;
  lm: LmId;
  c: number;
  axis: 'x' | 'y';
  at: number;
  az: number;
  el: number;
  p: Vec2;
  path: PathKind;
  m: number;
  k: number;
  x: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'lv-sweep': `הזיזו את ${ltr('c')} על פני חצי מהטווח לפחות. איך משתנה הצורה של קו הגובה, ומה קורה לריווח בין הקווים?`,
  'lv-empty': `בחרו את הגבעה והעלו את ${ltr('c')} מעל ${ltr('10')}. מה קורה לקו הגובה, ולמה?`,
  'lv-rotate': 'סובבו את המבט בגרירה על הלוח התלת-ממדי ב-30 מעלות לפחות. איפה נמצא קו הגובה המורם ביחס לקו המקווקו על הרצפה?',
  'sl-switch': `החליפו בין "${ltr('y')} קבוע" לבין "${ltr('x')} קבוע". מה משתנה בגרף החתך, ומה נשאר?`,
  'sl-move': `הזיזו את החתך ביחידה אחת לפחות. איך משתנה גרף החתך כשהקו על המפה זז?`,
  'dm-out': 'גררו את הנקודה מתוך התחום אל מחוצה לו. איזה תנאי מפר הקריאה?',
  'dm-edge': 'בחרו את הלוגריתם של y − x² או של xy וקרבו את הנקודה לשפה, עד מרחק 0.05. מה קורה על השפה עצמה?',
  'pt-two': 'בחרו את xy/(x² + y²) או את x²y/(x⁴ + y²) והראו שני מסלולים שהגבול לאורכם שונה (שינוי m, k או סוג המסלול). מה זה אומר על הגבול בראשית?',
  'pt-lines': `בחרו את ${ltr('x²y/(x⁴ + y²)')} ובמסלול הישר העבירו את ${ltr('m')} לשלושה ערכים שונים לפחות. מה הגבול לאורך כל ישר? האם זה מוכיח שיש גבול?`,
  'pt-close': `קרבו את ${ltr('x')} אל 0, עד 0.02. מה קורה לערך של הפונקציה ליד הנקודה שחסרה?`,
};

const MODE_LABEL: Record<MapMode, string> = { levels: 'קווי גובה', slices: 'חתכים', domain: 'תחום ההגדרה', paths: 'מסלולים' };

const DEFAULT_AZ = 35;
const DEFAULT_EL = 28;
const EL_MIN = 5;
const EL_MAX = 80;
const ROTATE_TASK = 30;
const NARROW_W = 560;
const P_STEP = 0.05;
const X_STEP = 0.01;
const EDGE_TOL = 0.05;
const CLOSE_TOL = 0.02;
const TAU = 2 * Math.PI;

export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
export const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
export const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
export const minus = (s: string) => s.replace(/-/g, '−');
export const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
/** a coordinate: three decimals at most, trailing zeros dropped, never scientific */
export const coord = (x: number) => (Number.isNaN(x) ? '—' : Math.abs(x) < 5e-4 ? '0' : minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')));
const wrapAz = (a: number) => ((a % 360) + 360) % 360;
const azDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const clampEl = (e: number) => clamp(e, EL_MIN, EL_MAX);
const inBox = (b: Box, x: number, y: number, pad = 0) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;

/* ---- canvas helpers (SliceLab imports the ones that are exported) */
export function haloText(ctx: CanvasRenderingContext2D, p: Palette, s: string, x: number, y: number, o: { font: string; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline }) {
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
export function seg(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.3, dash: number[] = []) {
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
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string) {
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
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string, width = 2.2) {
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
/** a polyline through screen points */
export function poly(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, width: number, dash: number[] = []) {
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

/** the plane panel: a plot whose two axes have the same scale, centred in `area` (room is left for the tick numbers) */
export function mapPlot(area: Box, win: Win): Plot {
  const box: Box = { x: area.x + 34, y: area.y + 8, w: Math.max(1, area.w - 34 - 10), h: Math.max(1, area.h - 8 - 22) };
  const xs = win[1] - win[0];
  const ys = win[3] - win[2];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  return makePlot(b, { min: win[0], max: win[1] }, { min: win[2], max: win[3] });
}
/** the axes of a plane panel: ticks and grid, and the two coordinate axes through the origin */
export function axisLines(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot) {
  drawAxes(ctx, pl, p);
  if (pl.y.min < 0 && pl.y.max > 0) seg(ctx, pl.box.x, pl.py(0), pl.box.x + pl.box.w, pl.py(0), withAlpha(p.ink2, 0.75), 1.2);
  if (pl.x.min < 0 && pl.x.max > 0) seg(ctx, pl.px(0), pl.box.y, pl.px(0), pl.box.y + pl.box.h, withAlpha(p.ink2, 0.75), 1.2);
  haloText(ctx, p, 'x', pl.box.x + pl.box.w - 8, pl.y.min < 0 && pl.y.max > 0 ? pl.py(0) - 9 : pl.box.y + pl.box.h - 9, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
  haloText(ctx, p, 'y', pl.x.min < 0 && pl.x.max > 0 ? pl.px(0) + 9 : pl.box.x + 9, pl.box.y + 9, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
}
/** a screen position in a plane panel to the world point */
export const toWorldXY = (pl: Plot, ex: number, ey: number): Vec2 => [pl.x.min + ((ex - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((ey - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];

/** the fixed shading of a contour map: a grey tint that is STRONGER where f is larger; `z` is f, [lo, hi] its range */
export function shadeMap(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, z: (x: number, y: number) => number, lo: number, hi: number) {
  const cell = 9;
  const nx = Math.max(1, Math.round(pl.box.w / cell));
  const ny = Math.max(1, Math.round(pl.box.h / cell));
  const cw = pl.box.w / nx;
  const ch = pl.box.h / ny;
  ctx.save();
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = toWorldXY(pl, pl.box.x + (i + 0.5) * cw, pl.box.y + (j + 0.5) * ch);
      const v = z(x, y);
      if (!Number.isFinite(v)) continue;
      const t = clamp((v - lo) / (hi - lo || 1), 0, 1);
      ctx.fillStyle = withAlpha(p.ink, 0.025 + 0.2 * t);
      ctx.fillRect(pl.box.x + i * cw - 0.3, pl.box.y + j * ch - 0.3, cw + 0.6, ch + 0.6);
    }
  }
  ctx.restore();
}
/** exact level runs on a plane panel (a single point is a small dot) */
export function drawRuns(ctx: CanvasRenderingContext2D, pl: Plot, runs: readonly (readonly Vec2[])[], color: string, width: number, dash: number[] = []) {
  for (const run of runs) {
    if (run.length === 1) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pl.px(run[0][0]), pl.py(run[0][1]), width + 1.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else poly(ctx, run.map((q): [number, number] => [pl.px(q[0]), pl.py(q[1])]), color, width, dash);
  }
}
/** a number as a label on a contour line: three figures, U+2212 */
export const levelLabel = (v: number) => minus(String(Number(v.toPrecision(3))));
/** the longest run's point at fraction `at` of its length, as a world point */
export function pointAt(runs: readonly (readonly Vec2[])[], at: number): Vec2 | null {
  let best: readonly Vec2[] | null = null;
  for (const r of runs) if (!best || r.length > best.length) best = r;
  if (!best) return null;
  return best[Math.min(best.length - 1, Math.floor(best.length * at))];
}

/** the 3D scene of a graph over a window: the projector of the centred box, the z scale that makes the box roughly cubic */
export interface Scene {
  pr: (q: Vec3) => [number, number, number];
  zs: number;
  scale: number;
  depth: [number, number];
  gbox: GraphBox;
  win: Win;
}
export function makeScene(box: Box, win: Win, zr: readonly [number, number], az: number, el: number): Scene {
  const xs = win[1] - win[0];
  const ys = win[3] - win[2];
  const zs = (0.8 * Math.max(xs, ys)) / (zr[1] - zr[0]);
  const lo: Vec3 = [win[0], win[2], zr[0] * zs];
  const hi: Vec3 = [win[1], win[3], zr[1] * zs];
  const centre: Vec3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const R = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
  const scale = (0.46 * Math.min(box.w, box.h)) / R;
  const f = makeProjector(camera(az, el), { cx: box.x + box.w / 2, cy: box.y + box.h / 2, scale });
  return {
    pr: (q) => f([q[0] - centre[0], q[1] - centre[1], q[2] - centre[2]]),
    zs,
    scale,
    depth: [-R, R],
    gbox: { x0: win[0], x1: win[1], y0: win[2], y1: win[3], zMin: zr[0], zMax: zr[1] },
    win,
  };
}
/** the floor (the xy-plane), its grid, the three axes and the graph's wireframe */
export function drawGraph3D(ctx: CanvasRenderingContext2D, p: Palette, sc: Scene, f: (x: number, y: number) => number, zr: readonly [number, number]) {
  const { pr, zs, win } = sc;
  const P2 = (q: Vec3): [number, number] => {
    const r = pr(q);
    return [r[0], r[1]];
  };
  fillPoly(ctx, rectAt({ x0: win[0], x1: win[1], y0: win[2], y1: win[3] }, 0), pr, p.ink2, 0.07);
  const gx = Math.max(1, Math.round((win[1] - win[0]) / 6));
  for (let x = Math.ceil(win[0]); x <= win[1] + 1e-9; x += gx) poly(ctx, [P2([x, win[2], 0]), P2([x, win[3], 0])], withAlpha(p.ink2, 0.22), 1);
  for (let y = Math.ceil(win[2]); y <= win[3] + 1e-9; y += gx) poly(ctx, [P2([win[0], y, 0]), P2([win[1], y, 0])], withAlpha(p.ink2, 0.22), 1);
  const floor = rectAt({ x0: win[0], x1: win[1], y0: win[2], y1: win[3] }, 0);
  poly(ctx, [...floor, floor[0]].map(P2), withAlpha(p.ink2, 0.6), 1.1);
  const axes: [Vec3, Vec3, string][] = [
    [[win[0], 0, 0], [win[1], 0, 0], 'x'],
    [[0, win[2], 0], [0, win[3], 0], 'y'],
    [[0, 0, Math.min(0, zr[0]) * zs], [0, 0, zr[1] * zs], 'z'],
  ];
  const wire = graphWire(f, sc.gbox, { lines: 13, samples: 80, zScale: zs });
  drawWire(ctx, wire.flatMap((l) => l.runs), pr, sc.depth, { color: p.curve, width: 1, alpha: 0.6, fade: 0.65 });
  for (const [from, to, name] of axes) {
    const [fx, fy] = P2(from);
    const [tx, ty] = P2(to);
    arrow(ctx, fx, fy, tx, ty, { color: p.ink2, width: 1.4, head: 7 });
    const l = Math.hypot(tx - fx, ty - fy) || 1;
    haloText(ctx, p, name, tx + ((tx - fx) / l) * 10, ty + ((ty - fy) / l) * 10, { font: `700 13px ${p.fontUi}`, color: p.ink });
  }
}
/** a path of world points on a 3D scene */
const run3 = (sc: Scene, pts: readonly Vec3[]): [number, number][] => pts.map((q) => {
  const r = sc.pr(q);
  return [r[0], r[1]];
});

/** the y range of a function over [x0, x1], its finite values padded (a drawing aid) */
export function autoRange(f: (x: number) => number, x0: number, x1: number, extra: number[] = [], minSpan = 0.2): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 160; i++) {
    const v = f(x0 + ((x1 - x0) * i) / 160);
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  for (const v of extra) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  if (!Number.isFinite(lo)) return [-1, 1];
  const span = Math.max(hi - lo, minSpan);
  const mid = (hi + lo) / 2;
  return [mid - span * 0.58, mid + span * 0.58];
}

/** the polylines of a domain boundary curve over the window (exact points of the curve) */
function boundaryRuns(curve: BoundaryCurve, win: Win): Vec2[][] {
  if (curve.kind === 'circle') {
    const out: Vec2[] = [];
    for (let i = 0; i <= 240; i++) out.push([curve.r * Math.cos((TAU * i) / 240), curve.r * Math.sin((TAU * i) / 240)]);
    return [out];
  }
  if (curve.kind === 'parabola') {
    const out: Vec2[] = [];
    for (let i = 0; i <= 200; i++) {
      const x = win[0] + ((win[1] - win[0]) * i) / 200;
      out.push([x, x * x]);
    }
    return [out];
  }
  return lineIn(curve.a, curve.b, curve.d, win);
}

/* ---- contour lines near the origin of an LM preset (marching squares, a drawing aid) and the range of f there */
interface LmMap {
  lines: ContourLine[];
  lo: number;
  hi: number;
}
const LM_CACHE = new Map<LmId, LmMap>();
function lmMap(id: LmId): LmMap {
  let m = LM_CACHE.get(id);
  if (m) return m;
  const f = LM[id].f;
  const lines = contourLines(f, { xmin: -1, xmax: 1, ymin: -1, ymax: 1 }, { nx: 100, ny: 100, step: LM[id].step, offset: 0.5 });
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 40; i++)
    for (let j = 0; j <= 40; j++) {
      const v = f(-1 + i / 20 + 0.0123, -1 + j / 20 + 0.0071);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  m = { lines, lo, hi };
  LM_CACHE.set(id, m);
  return m;
}

interface Lay {
  map?: Box;
  three?: Box;
  graph?: Box;
}
function layout(mode: MapMode, w: number, h: number): Lay {
  const narrow = w < NARROW_W;
  const full: Box = { x: 0, y: 0, w, h };
  if (mode === 'domain') return { map: full };
  if (mode === 'levels') return narrow ? { map: { x: 0, y: 0, w, h: h * 0.5 }, three: { x: 0, y: h * 0.5, w, h: h * 0.5 } } : { map: { x: 0, y: 0, w: w * 0.5, h }, three: { x: w * 0.5, y: 0, w: w * 0.5, h } };
  if (mode === 'slices') {
    return narrow
      ? { map: { x: 0, y: 0, w, h: h * 0.38 }, three: { x: 0, y: h * 0.38, w, h: h * 0.34 }, graph: { x: 0, y: h * 0.72, w, h: h * 0.28 } }
      : { map: { x: 0, y: 0, w: w * 0.45, h }, three: { x: w * 0.45, y: 0, w: w * 0.55, h: h * 0.6 }, graph: { x: w * 0.45, y: h * 0.6, w: w * 0.55, h: h * 0.4 } };
  }
  return narrow ? { map: { x: 0, y: 0, w, h: h * 0.55 }, graph: { x: 0, y: h * 0.55, w, h: h * 0.45 } } : { map: { x: 0, y: 0, w: w * 0.46, h }, graph: { x: w * 0.46, y: 0, w: w * 0.54, h } };
}

/** the 1D plot panel: a plot box inside `area`, with axes; returns the plot */
export function graphPlot(ctx: CanvasRenderingContext2D, p: Palette, area: Box, xr: [number, number], yr: [number, number]): Plot {
  const box: Box = { x: area.x + 40, y: area.y + 12, w: Math.max(1, area.w - 40 - 14), h: Math.max(1, area.h - 12 - 26) };
  const pl = makePlot(box, { min: xr[0], max: xr[1] }, { min: yr[0], max: yr[1] });
  drawAxes(ctx, pl, p);
  if (pl.y.min < 0 && pl.y.max > 0) seg(ctx, box.x, pl.py(0), box.x + box.w, pl.py(0), withAlpha(p.ink2, 0.75), 1.2);
  if (pl.x.min < 0 && pl.x.max > 0) seg(ctx, pl.px(0), box.y, pl.px(0), box.y + box.h, withAlpha(p.ink2, 0.75), 1.2);
  return pl;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

interface Hit {
  map: { area: Box; plot: Plot } | null;
  three: Box | null;
  graph: Plot | null;
  /** the screen position of the plane's handle (levels) */
  handle: [number, number] | null;
  /** the screen pixels per unit of c at the handle (levels) */
  cPx: number;
}

export default function MapLab(props: MapLabProps) {
  const startMode: MapMode = props.mode ?? 'levels';
  const modes: MapMode[] = props.modes ?? [startMode];
  const fixC = (g: GrId, c: number) => clamp(Number(c.toPrecision(10)), GR[g].cRange[0], GR[g].cRange[1]);
  const fixAt = (g: GrId, axis: 'x' | 'y', at: number) => {
    const w = GR[g].window;
    return axis === 'y' ? clamp(Number(at.toPrecision(10)), w[2], w[3]) : clamp(Number(at.toPrecision(10)), w[0], w[1]);
  };
  const fixP = (d: DmId, q: readonly number[]): Vec2 => {
    const w = DM[d].window;
    return [clamp(q[0], w[0], w[1]), clamp(q[1], w[2], w[3])];
  };
  const initial = (): Setup => {
    const g: GrId = isGrId(props.f) ? props.f : 'bowl';
    const dm: DmId = isDmId(props.f) ? props.f : 'disk';
    const lm: LmId = isLmId(props.f) ? props.f : 'xy2';
    const axis = props.axis === 'x' ? 'x' : 'y';
    return {
      mode: startMode,
      g,
      dm,
      lm,
      c: fixC(g, props.c ?? GR[g].c0),
      axis,
      at: fixAt(g, axis, props.at ?? 0),
      az: wrapAz(props.az ?? DEFAULT_AZ),
      el: clampEl(props.el ?? DEFAULT_EL),
      p: Array.isArray(props.p) && props.p.length === 2 && props.p.every((v) => Number.isFinite(v)) ? fixP(dm, props.p) : [...DM[dm].p0],
      path: props.path === 'parab' ? 'parab' : 'line',
      m: clamp(roundTo(props.m ?? 1, 0.001), -3, 3),
      k: clamp(roundTo(props.k ?? 1, 0.001), -3, 3),
      x: clamp(roundTo(props.x ?? 0.8, 0.001), -1, 1),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const hit = useRef<Hit>({ map: null, three: null, graph: null, handle: null, cPx: 1 });
  const drag = useRef<{ kind: 'rot' | 'handle' | 'map' | 'graph'; x: number; y: number; c0: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const trk = useRef({ az0: setup.az, el0: setup.el, cmin: setup.c, cmax: setup.c, atTravel: 0, limits: [] as number[], mSet: new Set<number>() });

  const insideOf = (s: Setup, q: Vec2) => inDomain(s.dm, q[0], q[1]).inside;
  const RULES: Record<string, Rule> = {
    'lv-sweep': { needs: ['c'], event: true, state: (s) => s.mode === 'levels' && trk.current.cmax - trk.current.cmin >= (GR[s.g].cRange[1] - GR[s.g].cRange[0]) / 2 - 1e-9 },
    'lv-empty': { needs: ['c', 'g'], state: (s) => s.mode === 'levels' && s.g === 'bowl' && s.c > 10 + 1e-9 },
    'lv-rotate': { needs: ['az', 'el'], event: true, state: (s) => s.mode === 'levels' && (azDiff(s.az, trk.current.az0) >= ROTATE_TASK || Math.abs(s.el - trk.current.el0) >= ROTATE_TASK) },
    'sl-switch': { needs: ['axis'], event: true, state: (s, p, prev) => s.mode === 'slices' && p.axis !== undefined && p.axis !== prev.axis },
    'sl-move': { needs: ['at'], event: true, state: (s) => s.mode === 'slices' && trk.current.atTravel >= 1 - 1e-9 },
    'dm-out': { needs: ['p'], event: true, state: (s, p, prev) => s.mode === 'domain' && p.p !== undefined && insideOf(prev, prev.p) && !insideOf(s, s.p) },
    'dm-edge': { needs: ['p', 'dm'], state: (s) => s.mode === 'domain' && (s.dm === 'lnparab' || s.dm === 'lnxy') && boundaryDistance(s.dm, s.p[0], s.p[1]) <= EDGE_TOL + 1e-9 },
    'pt-two': {
      needs: ['path', 'm', 'k', 'lm'],
      event: true,
      state: (s) => {
        const L = trk.current.limits;
        return s.mode === 'paths' && (s.lm === 'xy2' || s.lm === 'parab') && L.length > 1 && Math.max(...L) - Math.min(...L) >= 0.2 - 1e-9;
      },
    },
    'pt-lines': { needs: ['m', 'path', 'lm'], event: true, state: (s) => s.mode === 'paths' && s.lm === 'parab' && s.path === 'line' && trk.current.mSet.size >= 3 },
    'pt-close': { needs: ['x'], state: (s) => s.mode === 'paths' && Math.abs(s.x) <= CLOSE_TOL + 1e-9 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    trk.current = { az0: s.az, el0: s.el, cmin: s.c, cmax: s.c, atTravel: 0, limits: [], mSet: new Set() };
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as MapMode) ? (st.mode as MapMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        let newG = false;
        let newD = false;
        if (isGrId(st.f)) {
          newG = st.f !== prev.g;
          next.g = st.f;
        }
        if (isDmId(st.f)) {
          newD = st.f !== prev.dm;
          next.dm = st.f;
        }
        if (isLmId(st.f)) next.lm = st.f;
        if (st.axis === 'x' || st.axis === 'y') next.axis = st.axis;
        const sc = num(st.c);
        next.c = fixC(next.g, sc ?? (newG ? GR[next.g].c0 : prev.c));
        next.at = fixAt(next.g, next.axis, num(st.at) ?? prev.at);
        const saz = num(st.az);
        if (saz !== null) next.az = wrapAz(saz);
        const sel = num(st.el);
        if (sel !== null) next.el = clampEl(sel);
        if (Array.isArray(st.p) && st.p.length === 2 && st.p.every((v) => typeof v === 'number' && Number.isFinite(v))) next.p = fixP(next.dm, st.p as number[]);
        else next.p = newD ? [...DM[next.dm].p0] : fixP(next.dm, prev.p);
        if (st.path === 'line' || st.path === 'parab') next.path = st.path;
        const sm = num(st.m);
        if (sm !== null) next.m = clamp(sm, -3, 3);
        const sk = num(st.k);
        if (sk !== null) next.k = clamp(sk, -3, 3);
        const sx = num(st.x);
        if (sx !== null) next.x = clamp(sx, -1, 1);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* ---------------------------------------------------------------- drawing */
  /** the contour map of a GR preset: shading, exact level lines with a few labels, the level f = c bold */
  const drawGrMap = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, g: (typeof GR)[GrId], c: number | null) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    shadeMap(ctx, p, pl, g.f, g.zWindow[0], g.zWindow[1]);
    ctx.restore();
    axisLines(ctx, p, pl);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    g.levels.forEach((lv, i) => {
      if (c !== null && Math.abs(lv - c) < 1e-6) return;
      const runs = g.levelSet(lv);
      drawRuns(ctx, pl, runs, withAlpha(p.ink, 0.7), 1.1);
      if (i % 2 === 0) {
        const q = pointAt(runs, 0.12 + 0.16 * (i % 3));
        if (q) haloText(ctx, p, levelLabel(lv), pl.px(q[0]), pl.py(q[1]), { font: `600 10px ${p.fontUi}`, color: p.ink2 });
      }
    });
    if (c !== null) {
      const runs = g.levelSet(c);
      drawRuns(ctx, pl, runs, p.accent, 3);
      const q = pointAt(runs, 0.38);
      if (q) haloText(ctx, p, `c = ${levelLabel(c)}`, pl.px(q[0]) + 4, pl.py(q[1]) - 11, { font: `700 12px ${p.fontUi}`, color: p.accent, align: 'left' });
    }
    ctx.restore();
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const lay = layout(s.mode, view.w, view.h);
    const h: Hit = { map: null, three: null, graph: null, handle: null, cPx: 1 };
    hit.current = h;
    const fnt = (w8: number, size = 12) => `${w8} ${size}px ${p.fontUi}`;

    if (s.mode === 'levels' || s.mode === 'slices') {
      const g = GR[s.g];
      const pl = mapPlot(lay.map!, g.window);
      h.map = { area: lay.map!, plot: pl };
      drawGrMap(ctx, p, pl, g, s.mode === 'levels' ? s.c : null);
      const sc = makeScene(lay.three!, g.window, g.zWindow, s.az, s.el);
      h.three = lay.three!;
      ctx.save();
      ctx.beginPath();
      ctx.rect(lay.three!.x, lay.three!.y, lay.three!.w, lay.three!.h);
      ctx.clip();
      drawGraph3D(ctx, p, sc, g.f, g.zWindow);
      const win = g.window;
      if (s.mode === 'levels') {
        const zc = s.c * sc.zs;
        fillPoly(ctx, rectAt({ x0: win[0], x1: win[1], y0: win[2], y1: win[3] }, zc), sc.pr, p.accent, 0.13);
        const plane = rectAt({ x0: win[0], x1: win[1], y0: win[2], y1: win[3] }, zc);
        poly(ctx, run3(sc, [...plane, plane[0]]), withAlpha(p.accent, 0.7), 1.2);
        const runs = g.levelSet(s.c);
        for (const run of runs) {
          if (run.length === 1) {
            const [qx, qy] = sc.pr([run[0][0], run[0][1], zc]);
            const [fx, fy] = sc.pr([run[0][0], run[0][1], 0]);
            seg(ctx, qx, qy, fx, fy, withAlpha(p.accent, 0.8), 1.3, [2, 4]);
            ring(ctx, fx, fy, 4.5, p.accent, p.paper, 2);
            dot(ctx, qx, qy, 5, p.accent, p.paper);
            continue;
          }
          const lifted = run.map((q): Vec3 => [q[0], q[1], zc]);
          const floor = run.map((q): Vec3 => [q[0], q[1], 0]);
          for (let i = 0; i < run.length; i += Math.max(1, Math.round(run.length / 14))) {
            const a = sc.pr(lifted[i]);
            const b = sc.pr(floor[i]);
            seg(ctx, a[0], a[1], b[0], b[1], withAlpha(p.accent, 0.3), 1, [2, 4]);
          }
          poly(ctx, run3(sc, floor), p.accent, 2, [6, 4]);
          poly(ctx, run3(sc, lifted), p.accent, 3.4);
        }
        // the handle at the corner of the plane: drag it up and down to change c
        const hp = sc.pr([win[1], win[3], zc]);
        h.handle = [hp[0], hp[1]];
        h.cPx = sc.scale * sc.zs * Math.cos((s.el * Math.PI) / 180);
        ctx.save();
        ctx.fillStyle = p.paper;
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(hp[0], hp[1], 8, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = p.accent;
        for (const d of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(hp[0], hp[1] + d * 6.5);
          ctx.lineTo(hp[0] - 3.2, hp[1] + d * 2.4);
          ctx.lineTo(hp[0] + 3.2, hp[1] + d * 2.4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        haloText(ctx, p, `z = ${levelLabel(s.c)}`, hp[0] - 12, hp[1], { font: fnt(700), color: p.accent, align: 'right' });
        if (runs.length === 0) haloText(ctx, p, 'אין נקודות על הגרף בגובה הזה', lay.three!.x + lay.three!.w / 2, lay.three!.y + 16, { font: fnt(700, 12), color: p.accent });
      } else {
        // the vertical section plane and the section curve
        const [zlo, zhi] = [g.zWindow[0] * sc.zs, g.zWindow[1] * sc.zs];
        const quad: Vec3[] =
          s.axis === 'y'
            ? [[win[0], s.at, zlo], [win[1], s.at, zlo], [win[1], s.at, zhi], [win[0], s.at, zhi]]
            : [[s.at, win[2], zlo], [s.at, win[3], zlo], [s.at, win[3], zhi], [s.at, win[2], zhi]];
        fillPoly(ctx, quad, sc.pr, p.accent, 0.12);
        poly(ctx, run3(sc, [...quad, quad[0]]), withAlpha(p.accent, 0.7), 1.2);
        for (const run of graphSection(g.f, sc.gbox, s.axis === 'y' ? 'y' : 'x', s.at, 240, sc.zs)) poly(ctx, run3(sc, run), p.accent, 3.4);
      }
      ctx.restore();

      if (s.mode === 'slices') {
        // the section line on the map
        ctx.save();
        ctx.beginPath();
        ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
        ctx.clip();
        if (s.axis === 'y') seg(ctx, pl.box.x, pl.py(s.at), pl.box.x + pl.box.w, pl.py(s.at), p.accent, 3);
        else seg(ctx, pl.px(s.at), pl.box.y, pl.px(s.at), pl.box.y + pl.box.h, p.accent, 3);
        ctx.restore();
        haloText(ctx, p, s.axis === 'y' ? `y = ${coord(s.at)}` : `x = ${coord(s.at)}`, s.axis === 'y' ? pl.box.x + 6 : pl.px(s.at) + 6, s.axis === 'y' ? pl.py(s.at) - 10 : pl.box.y + 14, { font: fnt(700), color: p.accent, align: 'left' });
        // the section as a graph on a fixed z scale
        const sec = section(s.g, s.axis, s.at);
        const xr: [number, number] = s.axis === 'y' ? [win[0], win[1]] : [win[2], win[3]];
        const gp = graphPlot(ctx, p, lay.graph!, xr, [g.zWindow[0], g.zWindow[1]]);
        h.graph = gp;
        drawCurve(ctx, gp, sec, { color: p.accent, width: 3, samples: 240 });
        haloText(ctx, p, 'z', gp.box.x + 8, gp.box.y + 9, { font: fnt(700, 13), color: p.ink2 });
        haloText(ctx, p, s.axis === 'y' ? 'x' : 'y', gp.box.x + gp.box.w - 8, gp.box.y + gp.box.h - 9, { font: fnt(700, 13), color: p.ink2 });
      }
    } else if (s.mode === 'domain') {
      const d = DM[s.dm];
      const pl = mapPlot(lay.map!, d.window);
      h.map = { area: lay.map!, plot: pl };
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      const cell = 6;
      const nx = Math.max(1, Math.round(pl.box.w / cell));
      const ny = Math.max(1, Math.round(pl.box.h / cell));
      const cw = pl.box.w / nx;
      const ch = pl.box.h / ny;
      ctx.fillStyle = p.deltaBand;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const [x, y] = toWorldXY(pl, pl.box.x + (i + 0.5) * cw, pl.box.y + (j + 0.5) * ch);
          if (inDomain(s.dm, x, y).inside) ctx.fillRect(pl.box.x + i * cw - 0.3, pl.box.y + j * ch - 0.3, cw + 0.6, ch + 0.6);
        }
      ctx.restore();
      axisLines(ctx, p, pl);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      for (const b of d.boundary) drawRuns(ctx, pl, boundaryRuns(b.curve, d.window), p.delta, b.included ? 2.6 : 2.2, b.included ? [] : [7, 5]);
      const inside = inDomain(s.dm, s.p[0], s.p[1]).inside;
      const [qx, qy] = [pl.px(s.p[0]), pl.py(s.p[1])];
      if (inside) dot(ctx, qx, qy, 6.2, p.ink, p.paper);
      else ring(ctx, qx, qy, 6.2, p.ink, p.paper, 2.6);
      ctx.restore();
      haloText(ctx, p, `(${coord(s.p[0])}, ${coord(s.p[1])})`, clamp(qx + 10, pl.box.x + 4, pl.box.x + pl.box.w - 60), clamp(qy - 12, pl.box.y + 10, pl.box.y + pl.box.h - 8), { font: fnt(700), align: 'left' });
    } else {
      const lp = LM[s.lm];
      const mp = lmMap(s.lm);
      const win: Win = [-1, 1, -1, 1];
      const pl = mapPlot(lay.map!, win);
      h.map = { area: lay.map!, plot: pl };
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      shadeMap(ctx, p, pl, lp.f, mp.lo, mp.hi);
      ctx.restore();
      axisLines(ctx, p, pl);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      const labelled = new Map<number, ContourLine>();
      for (const ln of mp.lines) {
        poly(ctx, ln.points.map((q): [number, number] => [pl.px(q[0]), pl.py(q[1])]), withAlpha(p.ink, 0.7), 1.1);
        const best = labelled.get(ln.k);
        if (ln.k % 2 === 0 && (!best || ln.points.length > best.points.length)) labelled.set(ln.k, ln);
      }
      for (const [k, ln] of labelled) {
        const q = ln.points[Math.floor(ln.points.length * 0.5)];
        haloText(ctx, p, levelLabel((k + 0.5) * lp.step), pl.px(q[0]), pl.py(q[1]), { font: `600 10px ${p.fontUi}`, color: p.ink2 });
      }
      // the path
      const par = s.path === 'line' ? s.m : s.k;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const x = -1 + (2 * i) / 200;
        pts.push([pl.px(x), pl.py(s.path === 'line' ? par * x : par * x * x)]);
      }
      poly(ctx, pts, p.accent, 2.8);
      const py = s.path === 'line' ? par * s.x : par * s.x * s.x;
      ring(ctx, pl.px(0), pl.py(0), 5, p.ink, p.paper, 2);
      if (Math.abs(py) <= 1) dot(ctx, pl.px(s.x), pl.py(py), 5.6, p.ink, p.paper);
      ctx.restore();
      // the values along the path
      const along = (x: number) => alongPath(s.lm, s.path, par, x);
      const lim = pathLimit(s.lm, s.path, par).value;
      const yr = autoRange((x) => (x === 0 ? NaN : along(x)), -1, 1, [lim], 0.4);
      const gp = graphPlot(ctx, p, lay.graph!, [-1, 1], yr);
      h.graph = gp;
      seg(ctx, gp.box.x, gp.py(lim), gp.box.x + gp.box.w, gp.py(lim), p.limit, 2, [7, 5]);
      for (const [a, b] of [[-1, -1e-9], [1e-9, 1]] as const) drawCurveRange(ctx, gp, along, a, b, p.curve);
      ring(ctx, gp.px(0), gp.py(lim), 5, p.limit, p.paper, 2.2);
      const val = along(s.x);
      if (Number.isFinite(val)) dot(ctx, gp.px(s.x), gp.py(val), 5.6, p.ink, p.paper);
      else ring(ctx, gp.px(0), gp.py(lim), 5, p.ink, p.paper, 2.4);
      haloText(ctx, p, 'f', gp.box.x + 8, gp.box.y + 9, { font: fnt(700, 13), color: p.ink2 });
      haloText(ctx, p, 'x', gp.box.x + gp.box.w - 8, gp.box.y + gp.box.h - 9, { font: fnt(700, 13), color: p.ink2 });
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.6, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => setNarrow(el.getBoundingClientRect().width < NARROW_W);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspect = setup.mode === 'levels' ? (narrow ? 0.52 : 2.0) : setup.mode === 'slices' ? (narrow ? 0.44 : 1.55) : setup.mode === 'domain' ? (narrow ? 1.0 : 1.7) : narrow ? 0.6 : 1.9;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    const t = trk.current;
    if (patch.mode !== undefined && patch.mode !== prev.mode) {
      t.az0 = next.az;
      t.el0 = next.el;
    }
    if ('g' in patch && patch.g !== prev.g) {
      t.cmin = next.c;
      t.cmax = next.c;
    }
    if ('c' in patch) {
      t.cmin = Math.min(t.cmin, next.c);
      t.cmax = Math.max(t.cmax, next.c);
    }
    if ('at' in patch) t.atTravel += Math.abs(next.at - prev.at);
    if ('lm' in patch && patch.lm !== prev.lm) {
      t.limits = [];
      t.mSet = new Set();
    }
    if (next.mode === 'paths') {
      const par = next.path === 'line' ? next.m : next.k;
      if ('path' in patch || ('m' in patch && next.path === 'line') || ('k' in patch && next.path === 'parab')) t.limits.push(pathLimit(next.lm, next.path, par).value);
      if (next.lm === 'parab' && next.path === 'line') {
        if ('m' in patch) t.mSet.add(next.m);
      } else t.mSet = new Set();
    }
    commit(next);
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

  const setC = (v: number) => {
    const c = cur.current;
    const nv = fixC(c.g, roundTo(v, GR[c.g].cStep));
    if (nv !== c.c) apply({ c: nv });
  };
  const setAt = (v: number, snap = 0.1) => {
    const c = cur.current;
    const nv = fixAt(c.g, c.axis, roundTo(v, snap));
    if (nv !== c.at) apply({ at: nv });
  };
  const setAz = (v: number) => {
    const nv = wrapAz(Math.round(v * 10) / 10);
    if (nv !== cur.current.az) apply({ az: nv });
  };
  const setEl = (v: number) => {
    const nv = clampEl(Math.round(v * 10) / 10);
    if (nv !== cur.current.el) apply({ el: nv });
  };
  const setView = (az: number, el: number) => {
    const a = wrapAz(Math.round(az * 10) / 10);
    const e = clampEl(Math.round(el * 10) / 10);
    if (a !== cur.current.az || e !== cur.current.el) apply({ az: a, el: e });
  };
  const setP = (q: readonly number[]) => {
    const c = cur.current;
    const np = fixP(c.dm, [roundTo(q[0], P_STEP), roundTo(q[1], P_STEP)]);
    if (np[0] !== c.p[0] || np[1] !== c.p[1]) apply({ p: np });
  };
  const setX = (v: number) => {
    const nv = clamp(roundTo(v, X_STEP), -1, 1);
    if (nv !== cur.current.x) apply({ x: nv });
  };
  const setM = (v: number) => {
    const nv = clamp(roundTo(v, 0.1), -3, 3);
    if (nv !== cur.current.m) apply({ m: nv });
  };
  const setK = (v: number) => {
    const nv = clamp(roundTo(v, 0.1), -3, 3);
    if (nv !== cur.current.k) apply({ k: nv });
  };

  /* ---------------------------------------------------------------- pointer */
  const onPointerDown = (e: PointerEvent) => {
    const c = cur.current;
    const h = hit.current;
    let d: NonNullable<typeof drag.current> | null = null;
    if (h.three && inBox(h.three, e.offsetX, e.offsetY)) {
      if (c.mode === 'levels' && h.handle && Math.hypot(e.offsetX - h.handle[0], e.offsetY - h.handle[1]) <= 20) d = { kind: 'handle', x: e.clientX, y: e.clientY, c0: c.c };
      else d = { kind: 'rot', x: e.clientX, y: e.clientY, c0: c.c };
    } else if (h.map && inBox(h.map.plot.box, e.offsetX, e.offsetY, 6) && c.mode !== 'levels') d = { kind: 'map', x: e.clientX, y: e.clientY, c0: c.c };
    else if (h.graph && c.mode === 'paths' && inBox(h.graph.box, e.offsetX, e.offsetY, 6)) d = { kind: 'graph', x: e.clientX, y: e.clientY, c0: c.c };
    if (!d) return;
    drag.current = d;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    fromPointer(e, d);
  };
  const fromPointer = (e: PointerEvent, d: NonNullable<typeof drag.current>) => {
    const c = cur.current;
    const h = hit.current;
    if (d.kind === 'map' && h.map) {
      const [wx, wy] = toWorldXY(h.map.plot, e.offsetX, e.offsetY);
      if (c.mode === 'slices') setAt(c.axis === 'y' ? wy : wx);
      else if (c.mode === 'domain') setP([wx, wy]);
      else if (c.mode === 'paths') setX(wx);
    } else if (d.kind === 'graph' && h.graph) setX(h.graph.x.min + ((e.offsetX - h.graph.box.x) / h.graph.box.w) * (h.graph.x.max - h.graph.x.min));
    else if (d.kind === 'handle') {
      const dy = e.clientY - d.y;
      setC(d.c0 - dy / Math.max(1e-6, h.cPx));
    }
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
    } else fromPointer(e, d);
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const key = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    const sgnH = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    const sgnV = key === 'ArrowUp' ? 1 : key === 'ArrowDown' ? -1 : 0;
    if (c.mode === 'levels') {
      if (sgnH) setAz(c.az + sgnH * 5);
      else setC(c.c + sgnV * GR[c.g].cStep);
    } else if (c.mode === 'slices') {
      if (sgnH) setAz(c.az + sgnH * 5);
      else setAt(c.at + sgnV * 0.1);
    } else if (c.mode === 'domain') setP([c.p[0] + sgnH * P_STEP, c.p[1] + sgnV * P_STEP]);
    else if (sgnH) setX(c.x + sgnH * X_STEP);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'levels') {
      const g = GR[s.g];
      return `c = ${fmt(s.c, 3)}: ${g.levelEq(s.c).text}, ${g.levelKind(s.c)}.`;
    }
    if (s.mode === 'slices') return `${s.axis === 'y' ? 'y' : 'x'} = ${coord(s.at)}: ${GR[s.g].sectionEq(s.axis === 'y' ? 'y' : 'x', s.at).text}.`;
    if (s.mode === 'domain') {
      const r = inDomain(s.dm, s.p[0], s.p[1]);
      return `(${coord(s.p[0])}, ${coord(s.p[1])}): ${r.inside ? 'בתחום' : `לא בתחום, ${DM[s.dm].conditions[r.failing ?? 0].text} לא מתקיים`}.`;
    }
    const par = s.path === 'line' ? s.m : s.k;
    return `x = ${coord(s.x)}: f = ${fmt(alongPath(s.lm, s.path, par, s.x), 4)}, הגבול לאורך המסלול ${fmt(pathLimit(s.lm, s.path, par).value, 4)}.`;
  }

  const label = (() => {
    if (setup.mode === 'levels')
      return `איור חי: מפת קווי גובה של הפונקציה ${texToText(GR[setup.g].tex)} ומשמאלה (בטלפון: מתחתיה) הגרף שלה במרחב כשלד של חתכים. ככל שהגוון האפור חזק יותר, ערך הפונקציה גדול יותר. המישור האופקי z = c חותך את הגרף בעקום מודגש, שמוטל מטה על הרצפה במקווקו והוא קו הגובה f = c במפה.`;
    if (setup.mode === 'slices')
      return `איור חי: מפת קווי גובה של ${texToText(GR[setup.g].tex)} עם הקו ${setup.axis === 'y' ? 'y' : 'x'} = ${coord(setup.at)}, הגרף במרחב עם מישור החתך האנכי והעקום שבו הוא חותך את הגרף, ומתחת גרף החתך כפונקציה של משתנה אחד.`;
    if (setup.mode === 'domain')
      return `איור חי: תחום ההגדרה של ${texToText(DM[setup.dm].tex)} במישור: ${DM[setup.dm].text}. אזור התחום מוצלל; שפה שייכת לתחום בקו מלא ושפה שאינה שייכת בקו מקווקו. נקודת בדיקה ניתנת לגרירה, מלאה כשהיא בתחום וחלולה כשהיא מחוצה לו.`;
    return `איור חי: מפת קווי גובה של ${texToText(LM[setup.lm].tex)} בסביבת הראשית, מסלול (ישר או פרבולה) והנקודה עליו, ומימין הערכים של הפונקציה לאורך המסלול מול x, עם הגבול לאורך המסלול בקו מקווקו והחור בראשית.`;
  })();

  let readout: ComponentChildren;
  if (setup.mode === 'levels') {
    const g = GR[setup.g];
    const runs = g.levelSet(setup.c);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {texToText(g.tex)}</M>
        </span>
        <span class="q" data-readout="c">
          <M>
            c = <b>{fmt(setup.c, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="eq">
          <M>{g.levelEq(setup.c).text}</M>
        </span>
        <span class="rtl-row" data-readout="kind">
          קו הגובה: <b>{g.levelKind(setup.c)}</b>
        </span>
        {runs.length === 0 && (
          <span class="rtl-row" data-readout="empty">
            אין נקודות עם <M>f = {fmt(setup.c, 3)}</M>: המישור אינו חותך את הגרף
          </span>
        )}
        {runs.length === 1 && runs[0].length === 1 && (
          <span class="rtl-row" data-readout="point">
            המישור נוגע בגרף בנקודה אחת, בראשית
          </span>
        )}
      </>
    );
  } else if (setup.mode === 'slices') {
    const g = GR[setup.g];
    const ax = setup.axis === 'y' ? 'y' : 'x';
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {texToText(g.tex)}</M>
        </span>
        <span class="rtl-row" data-readout="axis">
          החתך: <b>{ax} קבוע</b>
        </span>
        <span class="q" data-readout="at">
          <M>
            {ax} = <b>{coord(setup.at)}</b>
          </M>
        </span>
        <span class="q" data-readout="eq">
          <M>{g.sectionEq(ax, setup.at).text}</M>
        </span>
      </>
    );
  } else if (setup.mode === 'domain') {
    const d = DM[setup.dm];
    const r = inDomain(setup.dm, setup.p[0], setup.p[1]);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {texToText(d.tex)}</M>
        </span>
        <span class="rtl-row" data-readout="text">
          התחום: {d.text}
        </span>
        <span class="rtl-row" data-readout="conds">
          התנאים:{' '}
          {d.conditions.map((cd, i) => (
            <span key={cd.tex}>
              {i > 0 && ' ו-'}
              <M>{cd.text}</M>
            </span>
          ))}
        </span>
        <span class="q" data-readout="p">
          <M>
            p = (<b>{coord(setup.p[0])}</b>, <b>{coord(setup.p[1])}</b>)
          </M>
        </span>
        <span class="rtl-row" data-readout="status" data-inside={r.inside ? 'true' : 'false'}>
          {r.inside ? (
            <b>בתחום</b>
          ) : (
            <>
              <b>לא בתחום</b>: התנאי <M>{d.conditions[r.failing ?? 0].text}</M> לא מתקיים
            </>
          )}
        </span>
        {r.inside && (
          <span class="q" data-readout="value">
            <M>
              f(p) = <b>{fmt(d.f(setup.p[0], setup.p[1]), 4)}</b>
            </M>
          </span>
        )}
        {d.area && (
          <span class="rtl-row" data-readout="area">
            שטח התחום: <M>{texToText(d.area.tex)} ≈ {fmt(d.area.value, 4)}</M>
          </span>
        )}
      </>
    );
  } else {
    const lp = LM[setup.lm];
    const par = setup.path === 'line' ? setup.m : setup.k;
    const pn = setup.path === 'line' ? 'm' : 'k';
    const pt = pathLimit(setup.lm, setup.path, par);
    const val = alongPath(setup.lm, setup.path, par, setup.x);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {texToText(lp.tex)}</M>
        </span>
        <span class="q" data-readout="path">
          <M>
            {setup.path === 'line' ? 'y = mx' : 'y = kx²'}, {pn} = <b>{fmt(par, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="x">
          <M>
            x = <b>{coord(setup.x)}</b>
          </M>
        </span>
        <span class="q" data-readout="value">
          <M>
            f = <b>{Number.isFinite(val) ? fmt(val, 4) : 'לא מוגדר'}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="along">
          הגבול לאורך המסלול: <M>{pt.text} = <b>{fmt(pt.value, 4)}</b></M>
        </span>
        <span class="rtl-row" data-readout="limit">
          {lp.limit === null ? (
            <>
              <b>אין גבול</b> בראשית: יש שני מסלולים עם גבולות שונים
            </>
          ) : (
            <>
              הגבול בראשית: <M>{texToText(lp.limitTex)}</M>
            </>
          )}
        </span>
        {lp.bound && (
          <span class="rtl-row" data-readout="bound">
            חסם לפי <M>r = √(x² + y²)</M>: <M>{texToText(lp.bound)}</M>
          </span>
        )}
      </>
    );
  }

  const presetIds: readonly string[] = setup.mode === 'domain' ? DM_IDS : setup.mode === 'paths' ? LM_IDS : GR_IDS;
  const presetText = (id: string) => (isGrId(id) ? `f(x, y) = ${texToText(GR[id].tex)}` : isDmId(id) ? `f(x, y) = ${texToText(DM[id].tex)}` : isLmId(id) ? `f(x, y) = ${texToText(LM[id].tex)}` : id);
  const chosen = setup.mode === 'domain' ? setup.dm : setup.mode === 'paths' ? setup.lm : setup.g;
  const gw = GR[setup.g].window;
  const dw = DM[setup.dm].window;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'levels' || setup.mode === 'slices' ? 'grab' : 'pointer'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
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
                    apply({ mode: m });
                  }}
                />
              ))}
            </div>
          )}
          <label class="ml-select" data-control="preset">
            <span class="ml-lab">הפונקציה</span>
            <select
              dir="ltr"
              value={chosen}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                const c = cur.current;
                if (c.mode === 'domain' && isDmId(id) && id !== c.dm) apply({ dm: id, p: [...DM[id].p0] });
                else if (c.mode === 'paths' && isLmId(id) && id !== c.lm) apply({ lm: id });
                else if ((c.mode === 'levels' || c.mode === 'slices') && isGrId(id) && id !== c.g) apply({ g: id, c: GR[id].c0, at: fixAt(id, c.axis, c.at) });
                else return;
                setLive(describe(cur.current));
              }}
            >
              {presetIds.map((id) => (
                <option key={id} value={id}>
                  {presetText(id)}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'slices' && (
            <label class="ml-select" data-control="axis">
              <span class="ml-lab">החתך</span>
              <select
                value={setup.axis}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value === 'x' ? 'x' : 'y';
                  if (v !== cur.current.axis) {
                    apply({ axis: v, at: fixAt(cur.current.g, v, cur.current.at) });
                    setLive(describe(cur.current));
                  }
                }}
              >
                <option value="y">y קבוע</option>
                <option value="x">x קבוע</option>
              </select>
            </label>
          )}
          {setup.mode === 'paths' && (
            <label class="ml-select" data-control="path">
              <span class="ml-lab">המסלול</span>
              <select
                value={setup.path}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value === 'parab' ? 'parab' : 'line';
                  if (v !== cur.current.path) {
                    apply({ path: v });
                    setLive(describe(cur.current));
                  }
                }}
              >
                <option value="line">ישר: y = mx</option>
                <option value="parab">פרבולה: y = kx²</option>
              </select>
            </label>
          )}
          {setup.mode === 'levels' && (
            <div class="ml-ctl" data-control="c">
              <Slider label="הגובה c" value={setup.c} min={GR[setup.g].cRange[0]} max={GR[setup.g].cRange[1]} step={GR[setup.g].cStep} format={(x) => fmt(x, 3)} onChange={setC} />
            </div>
          )}
          {setup.mode === 'slices' && (
            <div class="ml-ctl" data-control="at">
              <Slider
                label={setup.axis === 'y' ? 'מקום החתך y' : 'מקום החתך x'}
                value={setup.at}
                min={setup.axis === 'y' ? gw[2] : gw[0]}
                max={setup.axis === 'y' ? gw[3] : gw[1]}
                step={0.1}
                format={(x) => coord(x)}
                onChange={(v) => setAt(v)}
              />
            </div>
          )}
          {setup.mode === 'domain' && (
            <>
              <div class="ml-ctl" data-control="px">
                <Slider label="x של הנקודה" value={setup.p[0]} min={dw[0]} max={dw[1]} step={P_STEP} format={coord} onChange={(v) => setP([v, cur.current.p[1]])} />
              </div>
              <div class="ml-ctl" data-control="py">
                <Slider label="y של הנקודה" value={setup.p[1]} min={dw[2]} max={dw[3]} step={P_STEP} format={coord} onChange={(v) => setP([cur.current.p[0], v])} />
              </div>
            </>
          )}
          {setup.mode === 'paths' && (
            <>
              {setup.path === 'line' ? (
                <div class="ml-ctl" data-control="m">
                  <Slider label="השיפוע m" value={setup.m} min={-3} max={3} step={0.1} format={(x) => fmt(x, 3)} onChange={setM} />
                </div>
              ) : (
                <div class="ml-ctl" data-control="k">
                  <Slider label="המקדם k" value={setup.k} min={-3} max={3} step={0.1} format={(x) => fmt(x, 3)} onChange={setK} />
                </div>
              )}
              <div class="ml-ctl" data-control="x">
                <Slider label="הנקודה x" value={setup.x} min={-1} max={1} step={X_STEP} format={coord} onChange={setX} />
              </div>
            </>
          )}
          {(setup.mode === 'levels' || setup.mode === 'slices') && (
            <>
              <div class="ml-ctl" data-control="az">
                <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={setAz} />
              </div>
              <div class="ml-ctl" data-control="el">
                <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(x) => `${Math.round(x)}°`} onChange={setEl} />
              </div>
            </>
          )}
        </>
      }
    />
  );
}

/** f(x) drawn over the interval [a, b] only (the plot's drawCurve spans the whole axis): used to leave out the hole at x = 0 */
export function drawCurveRange(ctx: CanvasRenderingContext2D, pl: Plot, f: (x: number) => number, a: number, b: number, color: string) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 200; i++) {
    const x = a + ((b - a) * i) / 200;
    const y = f(x);
    if (Number.isFinite(y)) pts.push([pl.px(x), pl.py(y)]);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(pl.box.x, pl.box.y - 2, pl.box.w, pl.box.h + 4);
  ctx.clip();
  poly(ctx, pts, color, 2.8);
  ctx.restore();
}
