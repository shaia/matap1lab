/**
 * ChainLab (chapter 10.5, the chain rule): three modes. Maths: src/math/chainrule.ts, whose STORED closed forms of f, f_x, f_y,
 * r and r′ give every number a readout shows (nothing here differentiates numerically). The plane views are math space: LTR,
 * x to the right, y up, EQUAL scales on both axes (a circle looks round, a gradient is drawn at its true angle to the level
 * curves); sliders for math quantities are `dir="ltr"`. ONE canvas holds two panels side by side (plane view on the left, a
 * graph on the right) and STACKED (plane view on top) when the canvas is narrower than 560 px; the tree mode draws an SVG.
 * Colour and shape code (never colour alone): the function's level curves = ink, thin, labelled with their value, the one
 * through the point bold; the point = ink, filled; the VELOCITY r′ = --limit, a DASHED shaft with an OPEN (chevron) head, and
 * the curve itself = --limit (dashed where not yet traced); the GRADIENT ∇f = accent, a SOLID shaft with a FILLED head; a unit
 * vector (e_r, e_θ) = ink, a thin solid shaft with an open head; a tangent line = accent, thin. Arrow scales are fixed per
 * pair (function, curve) and printed in the readout (data-readout="scale"): the figure never rescales an arrow by itself.
 *
 * mode 'curve' (button "לאורך עקום"): left, the contour map of f with the curve r(t), the point r(t), r′(t) and ∇f(r(t));
 *     right, φ(t) = f(r(t)) against t with the point and a short tangent of slope ∇f · r′ (= f_x x′ + f_y y′). Selects "הפונקציה"
 *     and "העקום"; t by the slider, by dragging on the plane view (the nearest parameter on the curve) or on the graph, ←/→
 *     (0.05), and play ("הפעלה" / "עצירה"). Where ∇f does not exist (√(x² + y²) at the origin of (t², t³), t = 0) the readout
 *     says so and the rule is not applied.
 * mode 'polar' (button "קואורדינטות קוטביות"): left, the contour map with a faint polar grid, the point (r, θ), the unit
 *     vectors e_r and e_θ (ink, open heads) and ∇f (accent); right, f along the RAY θ = const against r (`along` 'ray') or
 *     along the CIRCLE r = const against θ in radians (`along` 'circle') with the tangent of slope f_r (or f_θ). Sliders r
 *     (0.2…3, step 0.05) and θ (0…359°), drag on the plane view (r snapped to 0.05, θ to whole degrees), ←/→ turn θ by 5°.
 *     The select "לאורך" picks the ray or the circle.
 * mode 'tree' (button "עץ התלויות"): an SVG diagram of the dependency tree `tr`; the buttons "לפי t", "לפי s", "לפי r",
 *     "לפי θ" (those of the tree) highlight every path from the top variable to the target: accent bold edges, each path with
 *     its own NUMBER (a round badge on each of its edges) and its own dash pattern (solid, dashed, dotted); below, the sum, one
 *     product per path, each term with the same badge. "מסלול אחר מסלול" restarts the sum with the first path only, "המסלול
 *     הבא" adds the next one, "כל המסלולים" shows all (picking a target shows all). A second press of the target's button
 *     clears it. Select "העץ".
 *
 * Props (defaults): id (required); mode ('curve'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * f (a CF id: x2y, saddle, dist, mix; 'x2y'); curve (a CC id: circle, power, line, ellipse; 'circle'); t (the curve's t0,
 * clamped to its range, rounded to 0.01); r (1.5, 0.2…3, rounded to 0.05); theta (30, degrees, 0…359); along ('ray' | 'circle');
 * tr (a TR id: curve, thermo, polar, three; 'curve'); target (null; a target id of the tree: 't', 's', 'r', 'theta' (also 'θ')).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new `curve` without t puts t at
 * that curve's t0 (the same curve keeps t); a new `tr` without target clears the target (`target: null` clears it too). A step
 * and the reset button stop play. A state set by a step never ticks a task, and a state that already had a task's property when
 * a step or reset made it must be left and found again. The reset button "איפוס" is on the stage.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button or play):
 *   curve: ch-move (t has moved through at least a quarter of the range in total since the last step or reset),
 *          ch-perp (t at a point where r′ ⟂ ∇f within 2° and |∇f| > 0.1: dφ/dt = 0), ch-switch (the learner changes the curve)
 *   polar: po-theta (θ has moved by at least 90° in total), po-along (the learner switches `along`)
 *   tree:  tr-target (the learner picks a target), tr-three (tree `three`, the learner picks target t: three paths)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "לאורך עקום", "קואורדינטות קוטביות", "עץ התלויות"; tree: "לפי t", "לפי s",
 *     "לפי r", "לפי θ" (only those of the tree), "מסלול אחר מסלול", "המסלול הבא", "כל המסלולים"; curve and polar-free play
 *     (curve mode, when motion is allowed): "הפעלה" and, while playing, "עצירה"; "איפוס" (reset, on the stage)
 *   [data-control="fn"] select        the function "הפונקציה" (option values are the CF ids)
 *   [data-control="curve"] select     the curve "העקום" (option values are the CC ids)
 *   [data-control="along"] select     "לאורך" (values ray, circle)
 *   [data-control="tree"] select      "העץ" (values are the TR ids)
 *   [data-control="t"] input          t (the curve's range, step 0.01)
 *   [data-control="r"] input          r (0.2…3, step 0.05); [data-control="theta"] input  θ (0…359, step 1)
 *   canvas                            curve: drag on the plane view moves t to the nearest parameter, on the graph to the x
 *                                     under the pointer; polar: drag on the plane view sets (r, θ); ←/→ move t (0.05) or θ (5°)
 *   svg[data-tree]                    the tree diagram (data-tree = the tree id); g[data-node="<id>"] a node;
 *                                     g[data-edge="<k>"] an edge (k = its index), with data-path="<n>" (1-based) when it lies on
 *                                     the highlighted path n
 *   [data-readout=…]                  curve: fn, curve, scale, t, r, rprime, grad (or nograd), p1, p2, sum
 *                                     polar: fn, point, xy, grad, fr, ftheta, identity
 *                                     tree: situation, hint (no target yet), count (number of paths), formula (the sum; each
 *                                     term is a [data-term="<n>"])
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  CC,
  CC_IDS,
  CF,
  CF_IDS,
  TR,
  TR_IDS,
  angleGradVelocity,
  chain,
  clampT,
  isCcId,
  isCfId,
  isTrId,
  pathsTo,
  phi,
  polarRates,
  targetId,
  treeFormula,
  type CcId,
  type CfId,
  type TrId,
} from '~/math/chainrule';
import { motionAllowed } from '~/progress/settings';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines } from './core/contour';
import { sci } from './core/format';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './ChainLab.css';

export type ChainMode = 'curve' | 'polar' | 'tree';
type Along = 'ray' | 'circle';

export interface ChainLabProps {
  id: string;
  mode?: ChainMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: ChainMode[];
  /** a CF id */
  f?: string;
  /** a CC id */
  curve?: string;
  t?: number;
  r?: number;
  theta?: number;
  along?: Along;
  /** a TR id */
  tr?: string;
  target?: string | null;
  tasks?: string[];
}

interface Setup {
  mode: ChainMode;
  f: CfId;
  curve: CcId;
  t: number;
  r: number;
  theta: number;
  along: Along;
  tr: TrId;
  target: string | null;
  /** how many of the target's paths are highlighted and summed (a figure-internal state) */
  shown: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ch-move': `הזיזו את ${ltr('t')} לאורך רבע לפחות מהעקום. איך ${ltr('φ(t)')} משתנה כשהנקודה נעה?`,
  'ch-perp': `מצאו נקודה שבה ${ltr('r′')} ניצב ל-${ltr('∇f')} (והגרדיאנט לא אפס). מה קורה שם לשיפוע של ${ltr('φ')}?`,
  'ch-switch': 'החליפו את העקום. האם הכלל ממשיך לתת את אותה תוצאה כמו שיפוע הגרף?',
  'po-theta': `סובבו את ${ltr('θ')} ב-90° לפחות. איך ${ltr('f_r')} ו-${ltr('f_θ')} משתנים?`,
  'po-along': 'החליפו בין הקרן לבין המעגל ובדקו את שיפוע המשיק בכל אחד מהם.',
  'tr-target': 'בחרו משתנה ושימו לב לכל המסלולים מהמשתנה העליון אליו. כמה מסלולים יש?',
  'tr-three': `בחרו את העץ של ${ltr('w = f(x, y, z)')} ואת המשתנה ${ltr('t')}. כמה מסלולים מובילים אליו?`,
};

const MODE_LABEL: Record<ChainMode, string> = { curve: 'לאורך עקום', polar: 'קואורדינטות קוטביות', tree: 'עץ התלויות' };

const T_STEP = 0.01;
const R_MIN = 0.2;
const R_MAX = 3;
const POLAR_HALF = 4;
const PERP_TOL = 2;
const WIDE_ASPECT = 2.1;
const STACKED_ASPECT = 0.92;
const TREE_ASPECT = 1.5;
const TREE_W = 600;
const TREE_H = 400;
const DASHES: (number[] | undefined)[] = [undefined, [14, 7], [3, 7]];
const DASH_ATTR = ['', '14 7', '3 7'];

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const vec = (a: number, b: number, sig = 3) => `(${fmt(a, sig)}, ${fmt(b, sig)})`;
const fixT = (c: CcId, t: number) => clamp(roundTo(t, T_STEP), CC[c].range[0], CC[c].range[1]);
const fixR = (r: number) => clamp(roundTo(r, 0.05), R_MIN, R_MAX);
const fixTheta = (d: number) => ((Math.round(d) % 360) + 360) % 360;
const angDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const rad = (d: number) => (d * Math.PI) / 180;
/** a 1-2-5 number at or below x */
const nice125 = (x: number) => {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const m = 10 ** Math.floor(Math.log10(x));
  const f = x / m;
  return (f >= 5 ? 5 : f >= 2 ? 2 : 1) * m;
};
const nTargets = (tr: TrId, target: string | null) => (target ? pathsTo(tr, target).length : 0);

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
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
/** a dashed shaft with an OPEN head (two strokes): the velocity's shape */
function dashArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (L < 1) return;
  const ux = dx / L;
  const uy = dy / L;
  const head = Math.min(10, L * 0.5);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2 - ux * head - uy * head * 0.5, y2 - uy * head + ux * head * 0.5);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2 - ux * head + uy * head * 0.5, y2 - uy * head - ux * head * 0.5);
  ctx.stroke();
  ctx.restore();
}
/** a thin solid shaft with an OPEN head: a unit vector */
function openArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.6) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width);
  chevron(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(9, L * 0.5), color);
}
/** a label with a real subscript, centred at (x, y) */
function subLabel(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, base: string, sub: string, color: string, size = 13) {
  const fb = `700 ${size}px ${p.fontUi}`;
  const fsub = `700 ${Math.round(size * 0.72)}px ${p.fontUi}`;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = fb;
  const wb = ctx.measureText(base).width;
  ctx.font = fsub;
  const ws = ctx.measureText(sub).width;
  ctx.restore();
  let cx = x - (wb + ws) / 2;
  haloText(ctx, p, base, cx, y, { font: fb, color, align: 'left' });
  cx += wb;
  haloText(ctx, p, sub, cx, y + size * 0.3, { font: fsub, color, align: 'left' });
}

/** the plot of a window drawn at EQUAL scales on both axes inside `box`, centred */
function equalPlot(box: Box, win: { x: [number, number]; y: [number, number] }): Plot {
  const wx = win.x[1] - win.x[0];
  const wy = win.y[1] - win.y[0];
  const sc = Math.min(box.w / wx, box.h / wy);
  const cx = (win.x[0] + win.x[1]) / 2;
  const cy = (win.y[0] + win.y[1]) / 2;
  return makePlot(box, { min: cx - box.w / (2 * sc), max: cx + box.w / (2 * sc) }, { min: cy - box.h / (2 * sc), max: cy + box.h / (2 * sc) });
}

/** the two panels of the canvas: A (the plane view) and B (the graph) */
function panels(w: number, h: number, narrow: boolean): [Box, Box] {
  if (narrow) {
    const ha = Math.round(h * 0.6);
    return [
      { x: 0, y: 0, w, h: ha },
      { x: 0, y: ha + 6, w, h: Math.max(1, h - ha - 6) },
    ];
  }
  const wa = Math.min(h, w * 0.48);
  return [
    { x: 0, y: 0, w: wa, h },
    { x: wa + 8, y: 0, w: Math.max(1, w - wa - 8), h },
  ];
}

/** the part of the plane the curve occupies, padded: the window of curve mode (the origin is kept when the curve is near it) */
function curveWindow(c: CcId): { x: [number, number]; y: [number, number] } {
  const C = CC[c];
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const [x, y] = C.r(C.range[0] + ((C.range[1] - C.range[0]) * i) / 200);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const span = Math.max(x1 - x0, y1 - y0, 1.6);
  const pad = 0.3 * span;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hx = Math.max((x1 - x0) / 2, span / 2) + pad;
  const hy = Math.max((y1 - y0) / 2, span / 2) + pad;
  return { x: [cx - hx, cx + hx], y: [cy - hy, cy + hy] };
}

/** the arrow scales of a pair (f, curve): the screen length of one unit of r′ and of ∇f, in world units (1-2-5 numbers) */
function pairScales(f: CfId, c: CcId): { kv: number; kg: number } {
  const C = CC[c];
  const win = curveWindow(c);
  const span = Math.min(win.x[1] - win.x[0], win.y[1] - win.y[0]);
  let mv = 0;
  let mg = 0;
  for (let i = 0; i <= 200; i++) {
    const t = C.range[0] + ((C.range[1] - C.range[0]) * i) / 200;
    const ch = chain(f, c, t);
    mv = Math.max(mv, Math.hypot(ch.dr[0], ch.dr[1]));
    if (ch.defined) mg = Math.max(mg, ch.gradLen);
  }
  return { kv: nice125((0.22 * span) / (mv || 1)), kg: nice125((0.22 * span) / (mg || 1)) };
}
function polarScale(f: CfId): number {
  let mg = 0;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 24; j++) {
    const p = polarRates(f, R_MIN + ((R_MAX - R_MIN) * i) / 12, (2 * Math.PI * j) / 24);
    if (Number.isFinite(p.fx)) mg = Math.max(mg, Math.hypot(p.fx, p.fy));
  }
  return nice125(1 / (mg || 1));
}

interface Level {
  c: number;
  lines: { points: [number, number][]; closed: boolean }[];
}
/** the level curves of f over a rectangle at about 7 round values: the contour map */
function levelSet(f: CfId, x0: number, x1: number, y0: number, y1: number): Level[] {
  const F = CF[f].f;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) {
    const v = F(x0 + ((x1 - x0) * i) / 30, y0 + ((y1 - y0) * j) / 30);
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  if (!(hi > lo)) return [];
  const out: Level[] = [];
  for (const c of niceTicks(lo, hi, 7)) {
    if (c <= lo || c >= hi) continue;
    out.push({ c, lines: oneLevel(f, c, x0, x1, y0, y1) });
  }
  return out;
}
function oneLevel(f: CfId, c: number, x0: number, x1: number, y0: number, y1: number) {
  const big = 1e6;
  const ls = contourLines(CF[f].f, { xmin: x0, xmax: x1, ymin: y0, ymax: y1 }, { nx: 80, ny: 80, step: big, offset: c / big, maxLevelsPerCell: 2 });
  return ls.filter((l) => l.k === 0).map((l) => ({ points: l.points as [number, number][], closed: l.closed }));
}

/** the contour map: thin ink lines labelled with their value; `bold` = the level through the point */
function drawContours(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, levels: Level[], fs: number) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const lv of levels) {
    ctx.strokeStyle = withAlpha(p.ink, 0.42);
    ctx.lineWidth = 1;
    let longest: [number, number][] | null = null;
    for (const l of lv.lines) {
      ctx.beginPath();
      l.points.forEach(([x, y], i) => (i ? ctx.lineTo(pl.px(x), pl.py(y)) : ctx.moveTo(pl.px(x), pl.py(y))));
      if (l.closed) ctx.closePath();
      ctx.stroke();
      if (!longest || l.points.length > longest.length) longest = l.points;
    }
    if (longest && longest.length > 6) {
      const [x, y] = longest[Math.floor(longest.length / 2)];
      const sx = pl.px(x);
      const sy = pl.py(y);
      if (sx > pl.box.x + 14 && sx < pl.box.x + pl.box.w - 14 && sy > pl.box.y + 8 && sy < pl.box.y + pl.box.h - 8) {
        haloText(ctx, p, minus(sci(lv.c, 2)), sx, sy, { font: `600 ${fs - 1}px ${p.fontUi}`, color: p.ink2 });
      }
    }
  }
  ctx.restore();
}
function drawBoldLevel(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, lines: Level['lines']) {
  ctx.save();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  for (const l of lines) {
    ctx.beginPath();
    l.points.forEach(([x, y], i) => (i ? ctx.lineTo(pl.px(x), pl.py(y)) : ctx.moveTo(pl.px(x), pl.py(y))));
    if (l.closed) ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

interface TravelRule {
  key: 'ch' | 'po';
  cond: (s: Setup) => boolean;
  need: (s: Setup) => number;
}
const TRAVEL: Record<string, TravelRule> = {
  'ch-move': { key: 'ch', cond: (s) => s.mode === 'curve', need: (s) => (CC[s.curve].range[1] - CC[s.curve].range[0]) / 4 - 1e-9 },
  'po-theta': { key: 'po', cond: (s) => s.mode === 'polar', need: () => 90 - 1e-9 },
};

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function ChainLab(props: ChainLabProps) {
  const startMode: ChainMode = props.mode ?? 'curve';
  const modes: ChainMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const curve: CcId = isCcId(props.curve) ? props.curve : 'circle';
    const tr: TrId = isTrId(props.tr) ? props.tr : 'curve';
    const target = targetId(tr, props.target);
    return {
      mode: startMode,
      f: isCfId(props.f) ? props.f : 'x2y',
      curve,
      t: fixT(curve, props.t ?? CC[curve].t0),
      r: fixR(props.r ?? 1.5),
      theta: fixTheta(props.theta ?? 30),
      along: props.along === 'circle' ? 'circle' : 'ray',
      tr,
      target,
      shown: nTargets(tr, target),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mounted = useMounted();
  const dragging = useRef<'A' | 'B' | null>(null);
  const geom = useRef<{ A: Plot | null; B: Plot | null; boxA: Box; boxB: Box }>({ A: null, B: null, boxA: { x: 0, y: 0, w: 1, h: 1 }, boxB: { x: 0, y: 0, w: 1, h: 1 } });
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const travel = useRef({ ch: 0, po: 0 });
  const mapCache = useRef<{ key: string; levels: Level[] }>({ key: '', levels: [] });
  const root = useRef<HTMLDivElement>(null);

  const RULES: Record<string, Rule> = {
    'ch-move': { needs: ['t'], event: true, state: (s) => TRAVEL['ch-move'].cond(s) && travel.current.ch >= TRAVEL['ch-move'].need(s) },
    'ch-perp': {
      needs: ['t', 'f', 'curve'],
      state: (s) => {
        if (s.mode !== 'curve') return false;
        const ch = chain(s.f, s.curve, s.t);
        if (!ch.defined || ch.gradLen <= 0.1 || Math.hypot(ch.dr[0], ch.dr[1]) < 1e-9) return false;
        const a = angleGradVelocity(s.f, s.curve, s.t);
        return a !== null && Math.abs(a - 90) <= PERP_TOL;
      },
    },
    'ch-switch': { needs: ['curve'], event: true, state: (s, p, prev) => s.mode === 'curve' && p.curve !== undefined && p.curve !== prev.curve },
    'po-theta': { needs: ['theta'], event: true, state: (s) => TRAVEL['po-theta'].cond(s) && travel.current.po >= TRAVEL['po-theta'].need(s) },
    'po-along': { needs: ['along'], event: true, state: (s, p, prev) => s.mode === 'polar' && p.along !== undefined && p.along !== prev.along },
    'tr-target': { needs: ['target'], event: true, state: (s, p) => s.mode === 'tree' && p.target !== undefined && p.target !== null },
    'tr-three': { needs: ['target', 'tr'], state: (s) => s.mode === 'tree' && s.tr === 'three' && s.target === 't' },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    travel.current = { ch: 0, po: 0 };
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as ChainMode) ? (st.mode as ChainMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isCfId(st.f)) next.f = st.f;
        const newCurve = isCcId(st.curve) && st.curve !== prev.curve;
        if (isCcId(st.curve)) next.curve = st.curve;
        next.t = fixT(next.curve, num(st.t) ?? (newCurve ? CC[next.curve].t0 : prev.t));
        const sr = num(st.r);
        if (sr !== null) next.r = fixR(sr);
        const sth = num(st.theta);
        if (sth !== null) next.theta = fixTheta(sth);
        if (st.along === 'ray' || st.along === 'circle') next.along = st.along;
        const newTr = isTrId(st.tr) && st.tr !== prev.tr;
        if (isTrId(st.tr)) next.tr = st.tr;
        if ('target' in st) next.target = targetId(next.tr, st.target);
        else if (newTr) next.target = null;
        else next.target = targetId(next.tr, prev.target);
        next.shown = nTargets(next.tr, next.target);
        setPlaying(false);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const info = useMemo(() => {
    const win = curveWindow(s0.curve);
    return { win, ...pairScales(s0.f, s0.curve) };
  }, [s0.f, s0.curve]);
  const kp = useMemo(() => polarScale(s0.f), [s0.f]);

  /* ---------------------------------------------------------------- drawing */
  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'tree') return;
    const nar = view.w < 560;
    const fs = nar ? 11 : 12;
    const font = (w8: number, size = fs) => `${w8} ${size}px ${p.fontUi}`;
    const [boxA, boxB] = panels(view.w, view.h, nar);
    const inA: Box = { x: boxA.x + 34, y: boxA.y + 8, w: Math.max(1, boxA.w - 34 - 10), h: Math.max(1, boxA.h - 8 - 24) };
    const win = s0.mode === 'curve' ? info.win : { x: [-POLAR_HALF, POLAR_HALF] as [number, number], y: [-POLAR_HALF, POLAR_HALF] as [number, number] };
    const pl = equalPlot(inA, win);
    geom.current.A = pl;
    geom.current.boxA = boxA;
    const inB: Box = { x: boxB.x + 56, y: boxB.y + 12, w: Math.max(1, boxB.w - 56 - 14), h: Math.max(1, boxB.h - 12 - 46) };

    // ---- plane view: axes, contour map
    drawAxes(ctx, pl, p);
    const key = `${s0.f}|${pl.x.min.toFixed(3)}|${pl.x.max.toFixed(3)}|${pl.y.min.toFixed(3)}|${pl.y.max.toFixed(3)}`;
    if (mapCache.current.key !== key) mapCache.current = { key, levels: levelSet(s0.f, pl.x.min, pl.x.max, pl.y.min, pl.y.max) };
    ctx.save();
    ctx.beginPath();
    ctx.rect(inA.x, inA.y, inA.w, inA.h);
    ctx.clip();
    if (pl.y.min < 0 && pl.y.max > 0) line(ctx, inA.x, pl.py(0), inA.x + inA.w, pl.py(0), withAlpha(p.ink2, 0.7), 1.1);
    if (pl.x.min < 0 && pl.x.max > 0) line(ctx, pl.px(0), inA.y, pl.px(0), inA.y + inA.h, withAlpha(p.ink2, 0.7), 1.1);
    drawContours(ctx, p, pl, mapCache.current.levels, fs);

    if (s0.mode === 'curve') {
      const C = CC[s0.curve];
      const ch = chain(s0.f, s0.curve, s0.t);
      const P = (u: readonly [number, number]): [number, number] => [pl.px(u[0]), pl.py(u[1])];
      const trace = (t0: number, t1: number, dash: number[], width: number) => {
        ctx.save();
        ctx.strokeStyle = p.limit;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const n = Math.max(2, Math.ceil(300 * Math.abs(t1 - t0) / (C.range[1] - C.range[0])));
        for (let i = 0; i <= n; i++) {
          const [sx, sy] = P(C.r(t0 + ((t1 - t0) * i) / n));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      };
      if (s0.t < C.range[1]) trace(s0.t, C.range[1], [2, 5], 1.6);
      if (s0.t > C.range[0]) trace(C.range[0], s0.t, [], 2.8);
      drawBoldLevel(ctx, p, pl, oneLevel(s0.f, phi(s0.f, s0.curve, s0.t), pl.x.min, pl.x.max, pl.y.min, pl.y.max));
      const [rx, ry] = P(ch.r);
      const vT = P([ch.r[0] + info.kv * ch.dr[0], ch.r[1] + info.kv * ch.dr[1]]);
      if (Math.hypot(ch.dr[0], ch.dr[1]) > 1e-9) {
        dashArrow(ctx, rx, ry, vT[0], vT[1], p.limit, 2.4);
        haloText(ctx, p, 'r′', vT[0] + 8, vT[1] - 9, { font: font(700, 13), color: p.limit });
      }
      if (ch.defined && ch.gradLen > 1e-9) {
        const gT = P([ch.r[0] + info.kg * ch.fx, ch.r[1] + info.kg * ch.fy]);
        arrow(ctx, rx, ry, gT[0], gT[1], { color: p.accent, width: 2.8, head: 10 });
        haloText(ctx, p, '∇f', gT[0] + 9, gT[1] + 10, { font: font(700, 13), color: p.accent });
      }
      dot(ctx, rx, ry, 5.6, p.ink, p.paper);
    } else {
      // polar: the grid, the unit vectors, the gradient
      for (const R of [1, 2, 3]) {
        ctx.save();
        ctx.strokeStyle = withAlpha(p.ink3, 0.55);
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.arc(pl.px(0), pl.py(0), R * (pl.px(1) - pl.px(0)), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      for (let d = 0; d < 360; d += 30) {
        line(ctx, pl.px(0), pl.py(0), pl.px(R_MAX * Math.cos(rad(d))), pl.py(R_MAX * Math.sin(rad(d))), withAlpha(p.ink3, 0.45), 1, [2, 4]);
      }
      const th = rad(s0.theta);
      const x = s0.r * Math.cos(th);
      const y = s0.r * Math.sin(th);
      const [px0, py0] = [pl.px(x), pl.py(y)];
      const pol = polarRates(s0.f, s0.r, th);
      // the ray from the origin and the angle's arc
      line(ctx, pl.px(0), pl.py(0), px0, py0, withAlpha(p.ink, 0.7), 1.3);
      ctx.save();
      ctx.strokeStyle = withAlpha(p.ink, 0.7);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pl.px(0), pl.py(0), 0.45 * (pl.px(1) - pl.px(0)), 0, -th, true);
      ctx.stroke();
      ctx.restore();
      drawBoldLevel(ctx, p, pl, oneLevel(s0.f, CF[s0.f].f(x, y), pl.x.min, pl.x.max, pl.y.min, pl.y.max));
      const L = 0.8;
      const er = [pl.px(x + L * Math.cos(th)), pl.py(y + L * Math.sin(th))] as const;
      const et = [pl.px(x - L * Math.sin(th)), pl.py(y + L * Math.cos(th))] as const;
      openArrow(ctx, px0, py0, er[0], er[1], p.ink, 1.8);
      openArrow(ctx, px0, py0, et[0], et[1], p.ink, 1.8);
      subLabel(ctx, p, er[0] + 11 * Math.cos(th) + 4, er[1] - 11 * Math.sin(th), 'e', 'r', p.ink);
      subLabel(ctx, p, et[0] - 11 * Math.sin(th) - 4, et[1] - 11 * Math.cos(th), 'e', 'θ', p.ink);
      if (Number.isFinite(pol.fx) && Math.hypot(pol.fx, pol.fy) > 1e-9) {
        const gT = [pl.px(x + kp * pol.fx), pl.py(y + kp * pol.fy)] as const;
        arrow(ctx, px0, py0, gT[0], gT[1], { color: p.accent, width: 2.8, head: 10 });
        haloText(ctx, p, '∇f', gT[0] + 9, gT[1] + 10, { font: font(700, 13), color: p.accent });
      }
      dot(ctx, px0, py0, 5.6, p.ink, p.paper);
    }
    ctx.restore();
    haloText(ctx, p, 'x', inA.x + inA.w - 8, pl.y.min < 0 && pl.y.max > 0 ? pl.py(0) - 9 : inA.y + inA.h - 9, { font: font(700), color: p.ink2 });
    haloText(ctx, p, 'y', pl.x.min < 0 && pl.x.max > 0 ? pl.px(0) + 9 : inA.x + 9, inA.y + 9, { font: font(700), color: p.ink2 });

    // ---- graph panel
    drawGraph(ctx, p, inB, boxB);
  };

  /** the graph of the right (or lower) panel: φ(t) in curve mode, f along the ray or the circle in polar mode */
  const drawGraph = (ctx: CanvasRenderingContext2D, p: Palette, inB: Box, boxB: Box) => {
    geom.current.boxB = boxB;
    let g: (u: number) => number;
    let x0: number;
    let x1: number;
    let xlab: string;
    let ylab: string;
    let u0: number;
    let slopeV: number;
    let ok = true;
    if (s0.mode === 'curve') {
      g = (u) => phi(s0.f, s0.curve, u);
      [x0, x1] = CC[s0.curve].range;
      xlab = 't';
      ylab = 'φ(t)';
      u0 = s0.t;
      const ch = chain(s0.f, s0.curve, s0.t);
      slopeV = ch.sum;
      ok = ch.defined;
    } else {
      const th = rad(s0.theta);
      const pol = polarRates(s0.f, s0.r, th);
      if (s0.along === 'ray') {
        g = (u) => CF[s0.f].f(u * Math.cos(th), u * Math.sin(th));
        x0 = 0;
        x1 = R_MAX;
        xlab = 'r';
        ylab = 'f';
        u0 = s0.r;
        slopeV = pol.fr;
      } else {
        g = (u) => CF[s0.f].f(s0.r * Math.cos(u), s0.r * Math.sin(u));
        x0 = 0;
        x1 = 2 * Math.PI;
        xlab = 'θ';
        ylab = 'f';
        u0 = th;
        slopeV = pol.ftheta;
      }
      ok = Number.isFinite(slopeV);
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 160; i++) {
      const v = g(x0 + ((x1 - x0) * i) / 160);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    // a constant (or constant up to rounding: √(x² + y²) along a circle) graph gets a unit window around its value
    if (!(hi - lo > 1e-9 * Math.max(1, Math.abs(lo), Math.abs(hi)))) {
      const mid = (lo + hi) / 2;
      lo = mid - 1;
      hi = mid + 1;
    }
    const pad = 0.12 * (hi - lo);
    const pl = makePlot(inB, { min: x0, max: x1, label: xlab }, { min: lo - pad, max: hi + pad, label: ylab });
    geom.current.B = pl;
    drawAxes(ctx, pl, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(inB.x, inB.y - 2, inB.w, inB.h + 4);
    ctx.clip();
    if (pl.y.min < 0 && pl.y.max > 0) line(ctx, inB.x, pl.py(0), inB.x + inB.w, pl.py(0), withAlpha(p.ink2, 0.6), 1);
    ctx.strokeStyle = p.curve;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 320; i++) {
      const u = x0 + ((x1 - x0) * i) / 320;
      const v = g(u);
      if (!Number.isFinite(v)) {
        started = false;
        continue;
      }
      if (started) ctx.lineTo(pl.px(u), pl.py(v));
      else ctx.moveTo(pl.px(u), pl.py(v));
      started = true;
    }
    ctx.stroke();
    const v0 = g(u0);
    const sx = pl.px(u0);
    const sy = pl.py(v0);
    line(ctx, sx, inB.y, sx, inB.y + inB.h, withAlpha(p.ink3, 0.8), 1, [3, 4]);
    if (ok) {
      // a short tangent of slope f_r / f_θ / dφ/dt in data units, drawn at a fixed share of the axis
      const half = 0.14 * (x1 - x0);
      const a = u0 - half;
      const b = u0 + half;
      line(ctx, pl.px(a), pl.py(v0 + slopeV * (a - u0)), pl.px(b), pl.py(v0 + slopeV * (b - u0)), p.accent, 2.2);
    }
    if (Number.isFinite(v0)) dot(ctx, sx, sy, 5.4, p.ink, p.paper);
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.6, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setNarrow(w < 560);
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>, moved?: { t?: number; theta?: number }) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    const dt = moved?.t ?? ('t' in patch && !('curve' in patch) ? Math.abs(next.t - prev.t) : 0);
    const dth = moved?.theta ?? ('theta' in patch ? angDiff(next.theta, prev.theta) : 0);
    for (const id of props.tasks ?? []) {
      const tr = TRAVEL[id];
      if (!tr) continue;
      travel.current[tr.key] = tr.cond(next) ? travel.current[tr.key] + (tr.key === 'ch' ? dt : dth) : 0;
    }
    for (const id of props.tasks ?? []) {
      const rule = RULES[id];
      if (!rule) continue;
      if (!rule.state(next, patch, prev)) {
        held.current.delete(id);
        continue;
      }
      if (!rule.needs.some((k) => k in patch)) continue;
      if (!rule.event && held.current.has(id)) continue;
      done(id);
    }
  };

  const setT = (v: number) => {
    const c = cur.current;
    const nv = fixT(c.curve, v);
    if (nv !== c.t) apply({ t: nv });
  };
  const userT = (v: number) => {
    setPlaying(false);
    setT(v);
  };
  const setPolar = (r: number, theta: number) => {
    const c = cur.current;
    const patch: Partial<Setup> = {};
    const nr = fixR(r);
    const nth = fixTheta(theta);
    if (nr !== c.r) patch.r = nr;
    if (nth !== c.theta) patch.theta = nth;
    if (Object.keys(patch).length) apply(patch);
  };
  const pickTarget = (id: string | null) => {
    const c = cur.current;
    apply({ target: id, shown: nTargets(c.tr, id) });
    setLive(id ? `${treeFormula(c.tr, id).text}. ${pathsTo(c.tr, id).length} מסלולים.` : 'אין משתנה נבחר.');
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
      const sp = CC[c.curve];
      const [t0, t1] = sp.range;
      const step = (dt * (t1 - t0)) / sp.seconds;
      let t = c.t + step;
      if (t >= t1) t = t0 + (t - t1);
      apply({ t: clamp(t, t0, t1) }, { t: step });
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
    setPlaying(true);
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const inBox = (b: Box, e: PointerEvent) => e.offsetX >= b.x && e.offsetX <= b.x + b.w && e.offsetY >= b.y && e.offsetY <= b.y + b.h;
  const toWorldA = (e: PointerEvent): [number, number] | null => {
    const pl = geom.current.A;
    if (!pl) return null;
    return [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  };
  const xOfB = (e: PointerEvent): number | null => {
    const pl = geom.current.B;
    if (!pl) return null;
    return clamp(pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.x.min, pl.x.max);
  };
  const nearestT = (e: PointerEvent) => {
    const pl = geom.current.A;
    const sp = CC[cur.current.curve];
    if (!pl) return cur.current.t;
    let best = sp.range[0];
    let bd = Infinity;
    for (let i = 0; i <= 600; i++) {
      const t = sp.range[0] + ((sp.range[1] - sp.range[0]) * i) / 600;
      const q = sp.r(t);
      const d = (pl.px(q[0]) - e.offsetX) ** 2 + (pl.py(q[1]) - e.offsetY) ** 2;
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  };
  const dragTo = (e: PointerEvent, panel: 'A' | 'B') => {
    const c = cur.current;
    if (c.mode === 'curve') {
      if (panel === 'A') userT(nearestT(e));
      else {
        const x = xOfB(e);
        if (x !== null) userT(x);
      }
    } else if (c.mode === 'polar') {
      if (panel === 'A') {
        const w = toWorldA(e);
        if (w) setPolar(Math.hypot(w[0], w[1]), (Math.atan2(w[1], w[0]) * 180) / Math.PI);
      } else {
        const x = xOfB(e);
        if (x === null) return;
        if (c.along === 'ray') setPolar(x, c.theta);
        else setPolar(c.r, (x * 180) / Math.PI);
      }
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    const panel = inBox(geom.current.boxA, e) ? 'A' : inBox(geom.current.boxB, e) ? 'B' : null;
    if (!panel || cur.current.mode === 'tree') return;
    dragging.current = panel;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragTo(e, panel);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) dragTo(e, dragging.current);
  };
  const onPointerUp = () => {
    if (dragging.current) setLive(describe(cur.current));
    dragging.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const sgn = e.key === 'ArrowLeft' ? -1 : 1;
    const c = cur.current;
    if (c.mode === 'curve') userT(c.t + 0.05 * sgn);
    else if (c.mode === 'polar') setPolar(c.r, c.theta + 5 * sgn);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'curve') {
      const ch = chain(s.f, s.curve, s.t);
      return ch.defined ? `t = ${fmt(s.t, 3)}: dφ/dt = ${fmt(ch.p1, 3)} + ${fmt(ch.p2, 3)} = ${fmt(ch.sum, 3)}.` : `t = ${fmt(s.t, 3)}: ∇f לא קיים בנקודה.`;
    }
    if (s.mode === 'polar') {
      const pl = polarRates(s.f, s.r, rad(s.theta));
      return `r = ${fmt(s.r, 3)}, θ = ${s.theta}°: f_r = ${fmt(pl.fr, 3)}, f_θ = ${fmt(pl.ftheta, 3)}.`;
    }
    return s.target ? treeFormula(s.tr, s.target).text : 'עץ התלויות.';
  }

  const label =
    setup.mode === 'curve'
      ? `איור חי: מפת קווי גובה של ${CF[setup.f].text}, העקום ${CC[setup.curve].text} והנקודה עליו. החץ המקווקו הוא המהירות r′ והחץ המלא הוא הגרדיאנט ∇f. מימין או למטה: הגרף של φ(t) = f(r(t)) עם משיק שהשיפוע שלו ∇f · r′.`
      : setup.mode === 'polar'
        ? `איור חי: מפת קווי גובה של ${CF[setup.f].text} עם רשת קוטבית, הנקודה (r, θ), וקטורי היחידה e_r ו-e_θ והגרדיאנט ∇f. בצד: הערך של f לאורך ${setup.along === 'ray' ? 'הקרן' : 'המעגל'} עם משיק.`
        : `איור חי: עץ התלויות, ${TR[setup.tr].text}.${setup.target ? ` מסומנים כל המסלולים מהמשתנה העליון אל ${setup.target === 'theta' ? 'θ' : setup.target}.` : ''}`;

  const sp = CC[setup.curve];
  const scaleText = (k: number) => fmt(k, 2);
  let readout: ComponentChildren;
  if (setup.mode === 'curve') {
    const ch = chain(setup.f, setup.curve, setup.t);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {CF[setup.f].text}</M>
        </span>
        <span class="q" data-readout="curve">
          <M>r(t) = {sp.text}</M>
        </span>
        <span class="rtl-row" data-readout="scale">
          חץ המהירות: יחידת מהירות אחת מצוירת באורך <M>{scaleText(info.kv)}</M>; חץ הגרדיאנט: יחידת גרדיאנט אחת באורך <M>{scaleText(info.kg)}</M>
        </span>
        <span class="q" data-readout="t">
          <M>
            t = <b>{fmt(setup.t, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="r">
          <M>
            r(t) = <b>{vec(ch.r[0], ch.r[1])}</b>
          </M>
        </span>
        <span class="q" data-readout="rprime">
          <M>
            r′(t) = <b>{vec(ch.dr[0], ch.dr[1])}</b>
          </M>
        </span>
        {ch.defined ? (
          <>
            <span class="q" data-readout="grad">
              <M>
                ∇f = (f<sub>x</sub>, f<sub>y</sub>) = <b>{vec(ch.fx, ch.fy)}</b>
              </M>
            </span>
            <span class="q" data-readout="p1">
              <M>
                f<sub>x</sub>·x′ = <b>{fmt(ch.p1, 3)}</b>
              </M>
            </span>
            <span class="q" data-readout="p2">
              <M>
                f<sub>y</sub>·y′ = <b>{fmt(ch.p2, 3)}</b>
              </M>
            </span>
            <span class="q" data-readout="sum">
              <M>
                dφ/dt = f<sub>x</sub>x′ + f<sub>y</sub>y′ = <b>{fmt(ch.sum, 3)}</b>
              </M>
            </span>
          </>
        ) : (
          <span class="rtl-row" data-readout="nograd">
            <b>
              <M>∇f</M> לא קיים בנקודה הזאת
            </b>
            : הכלל לא חל כאן
          </span>
        )}
      </>
    );
  } else if (setup.mode === 'polar') {
    const th = rad(setup.theta);
    const pol = polarRates(setup.f, setup.r, th);
    const x = setup.r * Math.cos(th);
    const y = setup.r * Math.sin(th);
    const lhs = pol.fr ** 2 + (pol.ftheta / setup.r) ** 2;
    const rhs = pol.fx ** 2 + pol.fy ** 2;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {CF[setup.f].text}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            (r, θ) = (<b>{fmt(setup.r, 3)}</b>, <b>{setup.theta}°</b>)
          </M>
        </span>
        <span class="q" data-readout="xy">
          <M>
            (x, y) = <b>{vec(x, y)}</b>
          </M>
        </span>
        <span class="q" data-readout="grad">
          <M>
            ∇f = <b>{vec(pol.fx, pol.fy)}</b>
          </M>
        </span>
        <span class="q" data-readout="fr">
          <M>
            f<sub>r</sub> = f<sub>x</sub> cos θ + f<sub>y</sub> sin θ = <b>{fmt(pol.fr, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="ftheta">
          <M>
            f<sub>θ</sub> = −f<sub>x</sub> r sin θ + f<sub>y</sub> r cos θ = <b>{fmt(pol.ftheta, 3)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="identity">
          בדיקה: <M>f<sub>r</sub>² + f<sub>θ</sub>²/r² = <b>{fmt(lhs, 4)}</b></M> ו-<M>f<sub>x</sub>² + f<sub>y</sub>² = <b>{fmt(rhs, 4)}</b></M>: שווים
        </span>
      </>
    );
  } else {
    const T = TR[setup.tr];
    const fo = setup.target ? treeFormula(setup.tr, setup.target) : null;
    readout = (
      <>
        <span class="rtl-row" data-readout="situation">
          <M>{T.option}</M>
        </span>
        {fo && setup.target ? (
          <>
            <span class="rtl-row" data-readout="count">
              מספר המסלולים: <M>{pathsTo(setup.tr, setup.target).length}</M>
            </span>
            <span class="q cl-formula" data-readout="formula">
              <M>
                {T.targets.find((x) => x.id === setup.target)?.lhs} ={' '}
                {fo.terms.slice(0, setup.shown).map((term, i) => (
                  <span key={i} data-term={i + 1}>
                    {i > 0 && ' + '}
                    <span class="cl-badge">{i + 1}</span> {term.text}
                  </span>
                ))}
              </M>
            </span>
          </>
        ) : (
          <span class="rtl-row" data-readout="hint">
            בחרו משתנה בכפתורים: האיור יסמן את כל המסלולים אליו ויכתוב את הסכום.
          </span>
        )}
      </>
    );
  }

  /* ---------------------------------------------------------------- the tree */
  const treeSvg = (() => {
    const T = TR[setup.tr];
    const pos = (id: string): [number, number] => {
      const n = T.nodes.find((q) => q.id === id)!;
      return [40 + n.x * (TREE_W - 80), 50 + n.layer * 150];
    };
    const paths = setup.target ? pathsTo(setup.tr, setup.target).slice(0, setup.shown) : [];
    const pathOf = (k: number) => paths.findIndex((p) => p.includes(k));
    return (
      <svg
        class="cl-tree"
        data-tree={setup.tr}
        viewBox={`0 0 ${TREE_W} ${TREE_H}`}
        preserveAspectRatio="xMidYMid meet"
        dir="ltr"
        role="img"
        aria-label={label}
      >
        {T.edges.map((ed, k) => {
          const [x1, y1] = pos(ed.from);
          const [x2, y2] = pos(ed.to);
          const pi = pathOf(k);
          const on = pi >= 0;
          // the label sits 60% of the way down its edge, not at the midpoint: crossing edges meet near their midpoints
          const mx = x1 + (x2 - x1) * 0.6;
          const my = y1 + (y2 - y1) * 0.6;
          const L = Math.hypot(x2 - x1, y2 - y1) || 1;
          const nx = -(y2 - y1) / L;
          const ny = (x2 - x1) / L;
          const side = mx < TREE_W / 2 - 1 ? (nx < 0 ? 1 : -1) : nx > 0 ? 1 : -1;
          const lx = mx + nx * side * 24;
          const ly = my + ny * side * 24;
          const bx = x1 + (x2 - x1) * 0.3;
          const by = y1 + (y2 - y1) * 0.3;
          return (
            <g key={k} data-edge={k} data-path={on ? pi + 1 : undefined}>
              <line class={`cl-edge${on ? ' on' : ''}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke-dasharray={on ? DASH_ATTR[pi] || undefined : undefined} />
              <text class={`cl-elab${on ? ' on' : ''}`} x={lx} y={ly} text-anchor="middle" dominant-baseline="middle">
                {ed.text}
              </text>
              {on && (
                <g class="cl-bdg" transform={`translate(${bx} ${by})`}>
                  <circle r="11" />
                  <text text-anchor="middle" dominant-baseline="central">
                    {pi + 1}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {T.nodes.map((n) => {
          const [x, y] = pos(n.id);
          const isTarget = n.id === setup.target;
          return (
            <g key={n.id} data-node={n.id} class={`cl-node${isTarget ? ' target' : ''}`}>
              <circle cx={x} cy={y} r="24" />
              {isTarget && <circle cx={x} cy={y} r="29" class="cl-ring" />}
              <text x={x} y={y} text-anchor="middle" dominant-baseline="central">
                {n.text}
              </text>
            </g>
          );
        })}
      </svg>
    );
  })();

  const showPlay = mounted && setup.mode === 'curve' && motionAllowed();
  const done0 = mounted ? progress.value.tasks : {};
  const toggleFull = () => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const reset = () => {
    const init = initial();
    setPlaying(false);
    commit(init);
    rebase(init);
    setLive('האיור חזר למצב ההתחלה.');
  };
  const treeTargets = TR[setup.tr].targets;
  const nPaths = nTargets(setup.tr, setup.target);

  return (
    <div class="sim" ref={root}>
      <div class="sim-stage ltr-space" style={{ aspectRatio: String(setup.mode === 'tree' ? TREE_ASPECT : narrow ? STACKED_ASPECT : WIDE_ASPECT) }}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={label}
          style={{ cursor: 'pointer', display: setup.mode === 'tree' ? 'none' : undefined }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        {setup.mode === 'tree' && treeSvg}
        <div class="sim-tools">
          <button type="button" class="tool" onClick={reset} title="איפוס" aria-label="איפוס">
            ↺
          </button>
          <button type="button" class="tool" onClick={toggleFull} title="מסך מלא" aria-label="מסך מלא">
            ⛶
          </button>
        </div>
      </div>
      <div class="sim-readout">
        <div class="rtl-q">{readout}</div>
      </div>
      <div class="sim-controls">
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
        {setup.mode !== 'tree' && (
          <label class="cl-select" data-control="fn">
            <span class="cl-lab">הפונקציה</span>
            <select
              dir="ltr"
              value={setup.f}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isCfId(id) && id !== cur.current.f) {
                  apply({ f: id });
                  setLive(describe(cur.current));
                }
              }}
            >
              {CF_IDS.map((id) => (
                <option key={id} value={id}>
                  {`f(x, y) = ${CF[id].text}`}
                </option>
              ))}
            </select>
          </label>
        )}
        {setup.mode === 'curve' && (
          <>
            <label class="cl-select" data-control="curve">
              <span class="cl-lab">העקום</span>
              <select
                dir="ltr"
                value={setup.curve}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isCcId(id) && id !== cur.current.curve) {
                    setPlaying(false);
                    apply({ curve: id, t: CC[id].t0 });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {CC_IDS.map((id) => (
                  <option key={id} value={id}>
                    {`r(t) = ${CC[id].text}`}
                  </option>
                ))}
              </select>
            </label>
            <div class="cl-ctl" data-control="t">
              <Slider label="הפרמטר t" value={setup.t} min={sp.range[0]} max={sp.range[1]} step={T_STEP} format={(x) => fmt(x, 3)} onChange={userT} />
            </div>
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
          </>
        )}
        {setup.mode === 'polar' && (
          <>
            <label class="cl-select" data-control="along">
              <span class="cl-lab">לאורך</span>
              <select
                value={setup.along}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value === 'circle' ? 'circle' : 'ray';
                  if (v !== cur.current.along) apply({ along: v });
                }}
              >
                <option value="ray">הקרן (θ קבוע)</option>
                <option value="circle">המעגל (r קבוע)</option>
              </select>
            </label>
            <div class="cl-ctl" data-control="r">
              <Slider label="הרדיוס r" value={setup.r} min={R_MIN} max={R_MAX} step={0.05} format={(x) => fmt(x, 3)} onChange={(v) => setPolar(v, cur.current.theta)} />
            </div>
            <div class="cl-ctl" data-control="theta">
              <Slider label="הזווית θ" value={setup.theta} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={(v) => setPolar(cur.current.r, v)} />
            </div>
          </>
        )}
        {setup.mode === 'tree' && (
          <>
            <label class="cl-select" data-control="tree">
              <span class="cl-lab">העץ</span>
              <select
                dir="ltr"
                value={setup.tr}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isTrId(id) && id !== cur.current.tr) apply({ tr: id, target: null, shown: 0 });
                }}
              >
                {TR_IDS.map((id) => (
                  <option key={id} value={id}>
                    {TR[id].option}
                  </option>
                ))}
              </select>
            </label>
            <div class="group" role="group" aria-label="המשתנה שגוזרים לפיו">
              {treeTargets.map((tg) => (
                <Toggle key={tg.id} label={tg.label} on={setup.target === tg.id} swatch="var(--accent)" onChange={(on) => pickTarget(on ? tg.id : null)} />
              ))}
            </div>
            {setup.target && (
              <div class="group" role="group" aria-label="בניית הסכום">
                <button type="button" class="toggle" onClick={() => apply({ shown: 1 })}>
                  מסלול אחר מסלול
                </button>
                <button type="button" class="toggle" disabled={setup.shown >= nPaths} onClick={() => apply({ shown: Math.min(nPaths, cur.current.shown + 1) })}>
                  המסלול הבא
                </button>
                <button type="button" class="toggle" disabled={setup.shown >= nPaths} onClick={() => apply({ shown: nPaths })}>
                  כל המסלולים
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {tasks.length > 0 && (
        <ol class="sim-tasks" aria-label="משימות">
          {tasks.map((t) => {
            const ok = !!done0[`${props.id}:${t.id}`];
            return (
              <li class={ok ? 'done' : ''} key={t.id}>
                <span class="tick" aria-hidden="true">
                  {ok ? '✓' : ''}
                </span>
                <span>{t.label}</span>
                {ok && <span class="sr-only"> (הושלם)</span>}
              </li>
            );
          })}
        </ol>
      )}
      <p class="sr-only" aria-live="polite">
        {live}
      </p>
    </div>
  );
}
