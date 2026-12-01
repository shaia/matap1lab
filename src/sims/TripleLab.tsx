/**
 * TripleLab (lessons 12.4 and 12.5, triple integrals): two modes. Maths: src/math/tripleint.ts, whose STORED closed forms
 * (every column's ends, every shadow's description, the iterated integrals, the CS limits and the volumes, each with its
 * TeX) give every exact value a readout shows; the TeX is rendered at build time by TripleLab.astro (`texHtml`). Numbers
 * at a point are rounded to 3 decimals ("≈" says so). TWO PANELS, each its own canvas in a `minmax(0, 1fr)` grid: side by
 * side on desktop, stacked on a phone (≤ 640 px, the 3D panel on top). Left: the solid in an axonometric view
 * (src/sims/core/axo.ts, wireframes drawn with graph3d.ts's drawWire / fillPoly, no three.js), turned by dragging it, by
 * ←/→ (azimuth, 5°) and ↑/↓ (elevation, 5°) when it has focus, or by the view sliders. Right: a plane panel, math space,
 * LTR, EQUAL scales on both axes. Nothing moves by itself (no animation, so no motionAllowed() gate).
 * Colour and shape code (never colour alone): the solid's bounding surfaces = --curve, faint thin lines fading with depth;
 * the edges where two surfaces meet = ink, bold; the shadow D / the profile region = --delta-band fill with a --delta
 * boundary; the column (and the strip through p) = accent, bold; the column's (strip's) ends = --limit filled dots with
 * LTR labels of their formulas; the point p = ink filled dot; the coordinate cell = translucent accent faces with accent
 * edges, the three edges at its corner bolder and labelled; guides (the cylinder r = r₀, the cone θ = θ₀, the spheres
 * r = const) = ink, faint, dashed.
 *
 * mode 'column' (button "עמודות", lesson 12.4): left, the solid's wireframe, its shadow D on the coordinate plane ⟂ the
 *     order's axis (z = 0 for order z, y = 0 for order y, x = 0 for order x), the column through p from the inner lower
 *     limit to the inner upper one (with a dashed connector from p on the shadow when the column does not start there);
 *     right, the shadow D in its two variables (s, t) = (x, y) for order z, (x, z) for order y, (y, z) for order x, with p
 *     and the strip s = p_s (from t = g₁(s) to t = g₂(s), its ends labelled). The toggle group "עמודות בכיוון" (buttons
 *     "z", "y", "x") is shown when the solid has several orders (box, tetra).
 * mode 'coords' (button "קואורדינטות גליליות וכדוריות", lesson 12.5): left, the solid of revolution (meridians and
 *     parallels, the circles where two surfaces meet bold), the half-plane through the z-axis at the azimuth (cyl θ₀, sph
 *     φ₀) with the profile filled, the coordinate column (cyl: the vertical segment at (r₀, θ₀) from z_lo(r₀) to z_hi(r₀);
 *     sph: the segment of the ray at (θ₀, φ₀) from r_lo to r_hi) and the coordinate cell on it (one side d for r, z and,
 *     in radians, the angles): CENTRED on the column's middle point (cyl (r₀, θ₀, z_mid), sph (r_mid, θ₀, φ₀)) where it
 *     fits, else shifted inward (tripleint.cellCorner) so that the whole cell lies inside the solid: cyl r within
 *     [0, R] and z within the solid at every r of the cell (near the rim of bowl / paraboloids the cell moves toward
 *     the axis); sph θ within the solid's θ range (it never crosses a pole or the cone θ = π/4 of cone-ice) and r within
 *     [r_lo, r_hi]; the azimuth is never shifted. Its corner (the smallest r, θ, z or r, θ, φ) carries the labelled edges
 *     Δr, rΔθ, Δz (cyl) or Δr, rΔθ, r sin θ Δφ (sph), and the readouts use that corner; right, the profile in
 *     (distance from the z-axis, z) with the column (cyl, a vertical segment) or the ray at the angle θ₀ from the z-axis
 *     (sph), the cell's cross-section, and the guides. A sph ray outside the solid's θ range is drawn dashed and the
 *     readout says it misses the solid.
 *
 * Props (defaults): id (required); mode ('column'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]); texHtml (set by TripleLab.astro). f (a TS id for column: box, tetra, wedge, paraboloids, bowl, default 'tetra'; a
 * CS id for coords: cylinder, bowl, paraboloids, ball-cyl, ball, hemisphere, cone-ice, shell, default 'bowl'; a prop f
 * sets the starting mode's solid); order ('z'; 'y' and 'x' only on box and tetra); p (the point [s, t] of the shadow in
 * the order's variables; default per preset and order: box z [1, 2], y [1, 1], x [2, 1]; tetra [0.3, 0.2] in every order;
 * wedge [1.5, 1]; paraboloids [0.3, 0.2]; bowl [0.8, 0.5]; clamped into the shadow); showVolume (false); pt (the column's
 * position: cyl [r₀, θ₀ in degrees], sph [θ₀, φ₀ in degrees]; default cylinder [1.5, 120], bowl [1, 120], paraboloids
 * [0.5, 120], ball-cyl [0.5, 120], ball [60, 120], hemisphere [50, 120], cone-ice [30, 120], shell [60, 120]; clamped: cyl
 * r₀ into [0.1, R] (R the solid's radius: 3, 2, 1, 1), θ₀ into [0, 355]; sph θ₀ into [0, 180], φ₀ into [0, 355]); d (0.3,
 * within 0.05 … 0.5); az (120), el (22; 5 … 80).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), as is `mode`; a key left out keeps its value. A step's f
 * applies to the step's mode (its `mode` if it has one, else the current mode) and is ignored when it is not in that mode's
 * registry; a new f without p (column) puts p at the preset's default for the order (the step's order if it is available
 * on the new solid, else the current order if available, else 'z'); a new order without p puts p at that order's default;
 * a new f without pt (coords) puts pt at the preset's default. The learner's choice of solid or order does the same. Only
 * the learner's own input is snapped (p to 0.05, r₀ to 0.05, angles to 1°), then clamped; props and step values are
 * clamped, never snapped. A step and the reset button ("איפוס") end any drag. A state set by a step never ticks a task,
 * and a state that already had a task's property when a step or reset made it must be left and found again.
 * The learner picks the solid from the select "הגוף" (the presets of the current mode).
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or button):
 *   column: co-move (since the last step / reset / choice of solid or order, the learner's moves of p span ≥ ½ of the
 *           shadow's width in s, or ≥ ½ of its height in t), co-order (on box or tetra, the learner presses an order button
 *           other than the current one), co-rotate (the learner's turns of the view add up to ≥ 30°, azimuth and elevation
 *           together)
 *   coords: cd-sweep (since the last step / reset / choice of solid, cyl: the learner's r₀ values span ≥ ½ of r₀'s range
 *           [0.1, R]; sph: the learner's θ₀ values span ≥ 45°), cd-switch (the learner selects a solid of the other
 *           system: cyl ↔ sph), cd-shrink (d ≤ 0.1)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "עמודות", "קואורדינטות גליליות וכדוריות"; the order buttons "z", "y", "x"
 *     (column, box and tetra only; inside [data-control="order"]); the toggle "הצגת הנפח"; "איפוס" (reset) and "מסך מלא"
 *     (on the 3D panel)
 *   [data-control="preset"] select    the solid "הגוף" (option values are the TS ids in column, the CS ids in coords)
 *   [data-control="order"]            column: the group of order buttons (each button also has data-order="z" | "y" | "x")
 *   [data-control="pt0"] input        coords: cyl r₀ (0.1 … R, step 0.05); sph θ₀ (0 … 180, step 1, degrees)
 *   [data-control="pt1"] input        coords: cyl θ₀ (0 … 355, step 1, degrees); sph φ₀ (0 … 355, step 1, degrees)
 *   [data-control="d"] input          coords: the cell's side d (0.05 … 0.5, step 0.01)
 *   [data-control="az"] input         the view's azimuth (0 … 359); [data-control="el"] input  its elevation (5 … 80)
 *   [data-panel="space"] canvas       the 3D view: a drag turns it; ←/→ turn the azimuth by 5°, ↑/↓ the elevation by 5°
 *   [data-panel="plane"] canvas       column: the shadow; a drag (pointer down inside the plot) moves p, snapped to 0.05;
 *                                     ←/→ move s and ↑/↓ move t by 0.05 (with Shift by 0.25)
 *                                     coords: the profile; a drag sets cyl r₀ (the pointer's distance from the z-axis,
 *                                     snapped to 0.05) or sph θ₀ (the pointer's angle from the z-axis, snapped to 1°);
 *                                     ←/→ change cyl r₀ by 0.05 / sph θ₀ by 1° (with Shift ×5)
 *   [data-readout=…]                  column: solid, iter (the iterated integral of 1 in the current order), point (p),
 *                                     strip (the strip of the shadow through p), column (the inner limits as TeX and their
 *                                     values at p), length (the column's length), volume (with showVolume)
 *                                     coords: solid, dv (the system's dV), iter (the iterated integral with its factor),
 *                                     column (the inner limits and their values, or "misses the solid"), edges (the cell's
 *                                     three edge lengths), product (their product), exact (the cell's exact volume), ratio
 *                                     (product / exact), volume (with showVolume)
 *   How Playwright ticks each task:   co-move: focus [data-panel="plane"], press ArrowRight 10 times on tetra (x 0.3 → 0.8;
 *                                     the shadow is 1 wide) or Shift+ArrowRight 6 times on box (x 1 → 2.5; 3 wide);
 *                                     co-order: click the button "y" (or "x") on box or tetra;
 *                                     co-rotate: focus [data-panel="space"], press ArrowRight 6 times (or fill
 *                                     [data-control="az"] 30° away); cd-sweep: fill [data-control="pt0"] (cyl: from r₀ to a
 *                                     value ½·(R − 0.1) away, e.g. bowl 1 → 1.95; sph: 45° away, e.g. ball 60 → 10);
 *                                     cd-switch: select a solid of the other system (e.g. 'ball' while on 'bowl');
 *                                     cd-shrink: fill [data-control="d"] with 0.1
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  CELL_TEXT,
  CS,
  CS_IDS,
  D0,
  D_MAX,
  D_MIN,
  EDGE_NAMES,
  TS,
  TS_IDS,
  cColumn,
  cellCorner,
  cellDims,
  cellVolume,
  clampToShadow,
  columnAt,
  csBox,
  cylCellEdges,
  cylCellFaces,
  cylPt,
  embed,
  hasOrder,
  isCsId,
  isTsId,
  orderOf,
  revolveWire,
  shadowBoundary,
  shadowStrip,
  sphCellEdges,
  sphCellFaces,
  sphPt,
  texTable,
  type Axis,
  type Box3,
  type CsId,
  type Pt,
  type TsId,
} from '~/math/tripleint';
import type { Vec3 } from '~/math/vec';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawWire, fillPoly } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './TripleLab.css';

export type TripleMode = 'column' | 'coords';

export interface TripleLabProps {
  id: string;
  mode?: TripleMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: TripleMode[];
  /** a TS id (column) or a CS id (coords) */
  f?: string;
  order?: string;
  p?: readonly [number, number];
  showVolume?: boolean;
  pt?: readonly [number, number];
  d?: number;
  az?: number;
  el?: number;
  tasks?: string[];
  /** the KaTeX of every formula, by texTable() key (set by TripleLab.astro) */
  texHtml?: Record<string, string>;
}

interface Setup {
  mode: TripleMode;
  fT: TsId;
  order: Axis;
  p: Pt;
  fC: CsId;
  pt: Pt;
  d: number;
  showVolume: boolean;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'co-move': 'גררו את הנקודה בצל (או הזיזו אותה בחצים) לאורך חצי מהרוחב שלו לפחות. אילו גבולות של העמודה משתנים כשהנקודה זזה, ואילו נשארים קבועים?',
  'co-order': `בתיבה או בארבעון, החליפו את כיוון העמודות. על איזה מישור נופל הצל עכשיו, ואיך השתנו הגבולות של האינטגרל הנשנה?`,
  'co-rotate': 'סובבו את התמונה התלת-ממדית ב-30 מעלות לפחות. מאיזה כיוון רואים הכי טוב איפה העמודה נכנסת לגוף ואיפה היא יוצאת ממנו?',
  'cd-sweep': `הזיזו את העמודה: בקואורדינטות גליליות את ${ltr('r₀')} על פני חצי מהתחום שלו, בכדוריות את ${ltr('θ₀')} ב-45 מעלות לפחות. מה קורה לצלע ${ltr('rΔθ')} של התא, ולמה?`,
  'cd-switch': 'בחרו גוף של המערכת האחרת (מגליליות לכדוריות או להפך). מה השתנה באלמנט הנפח, ומה משמעות r בכל אחת מהן?',
  'cd-shrink': `הקטינו את גודל התא עד ${ltr('d ≤ 0.1')}. למה מתקרב היחס בין מכפלת הצלעות לבין הנפח המדויק של התא?`,
};

const MODE_LABEL: Record<TripleMode, string> = { column: 'עמודות', coords: 'קואורדינטות גליליות וכדוריות' };
const SYSTEM_HE: Record<'cyl' | 'sph', string> = { cyl: 'קואורדינטות גליליות', sph: 'קואורדינטות כדוריות' };

const TEX = texTable();
const DEFAULT_AZ = 120;
const DEFAULT_EL = 22;
const EL_MIN = 5;
const EL_MAX = 80;
const P_STEP = 0.05;
const R_STEP = 0.05;
const ROTATE_MIN = 30;
const SWEEP_DEG = 45;
const SHRINK = 0.1;
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const wrap360 = (a: number) => ((a % 360) + 360) % 360;
const angDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const ptOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const minus = (s: string) => s.replace(/-/g, '−');
/** a number to 3 decimals, trailing zeros dropped, U+2212 for minus */
const dec = (x: number) => {
  if (!Number.isFinite(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
/** "=" when 3 decimals show x exactly, else "≈" */
const eq = (x: number) => (Math.abs(x - Number(x.toFixed(3))) < 1e-9 ? '=' : '≈');
/** four significant digits (a small cell's volume in the exam style a·10ⁿ) */
const sig = (x: number) => (Number.isFinite(x) ? (x === 0 ? '0' : minus(sci(x, 4))) : '—');
const fixEl = (v: number) => clamp(v, EL_MIN, EL_MAX);
const fixD = (v: number) => clamp(v, D_MIN, D_MAX);
function fixPt(id: CsId, v: Pt): Pt {
  const s = CS[id];
  if (s.system === 'cyl') return [clamp(v[0], s.range0[0], s.range0[1]), clamp(wrap360(v[1]), 0, 355)];
  return [clamp(v[0], 0, 180), clamp(wrap360(v[1]), 0, 355)];
}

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
function polyline(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, width: number, dash: number[] = [], alpha = 1) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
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
/** a closed polygon (screen points): fill and / or stroke */
function polygon(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], o: { fill?: string; alpha?: number; stroke?: string; width?: number; dash?: number[] }) {
  if (pts.length < 3) return;
  ctx.save();
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
  if (o.fill) {
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.fillStyle = o.fill;
    ctx.fill('nonzero');
    ctx.globalAlpha = 1;
  }
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.width ?? 1.5;
    ctx.lineJoin = 'round';
    ctx.setLineDash(o.dash ?? []);
    ctx.stroke();
  }
  ctx.restore();
}

const padWin = (r: readonly [number, number], f = 0.08): [number, number] => {
  const span = r[1] - r[0] || 1;
  return [r[0] - f * span, r[1] + f * span];
};

/** a plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }, xl: string, yl: string): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: xl, ticks: niceTicks(win.x[0], win.x[1], 5), format }, { min: win.y[0], max: win.y[1], label: yl, ticks: niceTicks(win.y[0], win.y[1], 5), format });
}

/** the 3D frame of a scene: the window (with the axes' tips) centred in the panel */
function frame3D(view: { w: number; h: number }, win: Box3, az: number, el: number) {
  const tip = (r: readonly [number, number]) => Math.max(r[1], 0) + 0.18 * (r[1] - r[0] || 1);
  const ax: Vec3 = [tip(win.x), tip(win.y), tip(win.z)];
  const lo: Vec3 = [Math.min(win.x[0], 0), Math.min(win.y[0], 0), Math.min(win.z[0], 0)];
  const hi: Vec3 = [Math.max(win.x[1], ax[0]), Math.max(win.y[1], ax[1]), Math.max(win.z[1], ax[2])];
  const c: Vec3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const R = 0.5 * Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  const fr0 = makeProjector(camera(az, el), { cx: view.w / 2, cy: view.h / 2, scale: (0.47 * Math.min(view.w, view.h)) / R });
  const fr = (q: Vec3) => fr0([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
  const xy = (q: Vec3): [number, number] => {
    const r = fr(q);
    return [r[0], r[1]];
  };
  const depth: [number, number] = [-R, R];
  return { fr, xy, depth, ax };
}

function drawAxes3D(ctx: CanvasRenderingContext2D, p: Palette, xy: (q: Vec3) => [number, number], ax: Vec3) {
  const [ox, oy] = xy([0, 0, 0]);
  for (const [to, name] of [[[ax[0], 0, 0], 'x'], [[0, ax[1], 0], 'y'], [[0, 0, ax[2]], 'z']] as [Vec3, string][]) {
    const [tx, ty] = xy(to);
    arrow(ctx, ox, oy, tx, ty, { color: p.ink2, width: 1.3, head: 7, alpha: 0.75 });
    const l = Math.hypot(tx - ox, ty - oy) || 1;
    haloText(ctx, p, name, tx + ((tx - ox) / l) * 10, ty + ((ty - oy) / l) * 10, { font: `italic 700 13px ${p.fontUi}`, color: p.ink2 });
  }
}

/** labels at the two ends of a segment (screen points), each pushed beyond its end, away from the other end */
function endLabels(ctx: CanvasRenderingContext2D, p: Palette, A: [number, number], B: [number, number], la: string, lb: string, bounds: Box) {
  let ux = B[0] - A[0];
  let uy = B[1] - A[1];
  const L = Math.hypot(ux, uy);
  if (L < 1e-6) {
    ux = 0;
    uy = -1;
  } else {
    ux /= L;
    uy /= L;
  }
  const font = `700 12px ${p.fontUi}`;
  ctx.save();
  ctx.font = font;
  const place = (Q: [number, number], s: string, sx: number, sy: number) => {
    const w = ctx.measureText(s).width;
    // beyond the end along the segment, and a little to the side so a vertical segment's label does not sit on it
    let x = Q[0] + sx * 16 + (Math.abs(sy) > Math.abs(sx) ? w / 2 + 8 : 0);
    let y = Q[1] + sy * 14;
    x = clamp(x, bounds.x + w / 2 + 3, bounds.x + bounds.w - w / 2 - 3);
    y = clamp(y, bounds.y + 9, bounds.y + bounds.h - 9);
    haloText(ctx, p, s, x, y, { font, color: p.limit });
  };
  place(A, la, -ux, -uy);
  place(B, lb, ux, uy);
  ctx.restore();
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function TripleLab(props: TripleLabProps) {
  const startMode: TripleMode = props.mode ?? 'column';
  const modes: TripleMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const fT: TsId = startMode === 'column' && isTsId(props.f) ? props.f : 'tetra';
    const fC: CsId = startMode === 'coords' && isCsId(props.f) ? props.f : 'bowl';
    const order: Axis = hasOrder(fT, props.order) ? props.order : TS[fT].orderList[0];
    const pp = ptOf(props.p);
    const ppt = ptOf(props.pt);
    return {
      mode: startMode,
      fT,
      order,
      p: pp ? clampToShadow(fT, order, pp) : orderOf(fT, order).p0,
      fC,
      pt: fixPt(fC, ppt ?? CS[fC].pt0),
      d: fixD(num(props.d) ?? D0),
      showVolume: props.showVolume ?? false,
      az: wrap360(num(props.az) ?? DEFAULT_AZ),
      el: fixEl(num(props.el) ?? DEFAULT_EL),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const mounted = useMounted();
  const root = useRef<HTMLDivElement>(null);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef<{ kind: 'plane' | 'rot'; x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** the ranges of s and t the learner's p has covered since the last step / reset / choice of solid or order */
  const spanP = useRef({ s0: 0, s1: 0, t0: 0, t1: 0 });
  /** the range of pt[0] the learner has covered since the last step / reset / choice of solid */
  const spanPt = useRef({ a: 0, b: 0 });
  const turned = useRef(0);

  const resetSpans = (s: Setup) => {
    spanP.current = { s0: s.p[0], s1: s.p[0], t0: s.p[1], t1: s.p[1] };
    spanPt.current = { a: s.pt[0], b: s.pt[0] };
  };
  const moveOK = (s: Setup) => {
    const [a, b, c, d] = orderOf(s.fT, s.order).box;
    const m = spanP.current;
    return m.s1 - m.s0 >= 0.5 * (b - a) - 1e-9 || m.t1 - m.t0 >= 0.5 * (d - c) - 1e-9;
  };
  const sweepOK = (s: Setup) => {
    const c = CS[s.fC];
    const m = spanPt.current;
    return c.system === 'cyl' ? m.b - m.a >= 0.5 * (c.range0[1] - c.range0[0]) - 1e-9 : m.b - m.a >= SWEEP_DEG - 1e-9;
  };

  const RULES: Record<string, Rule> = {
    'co-move': { needs: ['p'], event: true, state: (s) => s.mode === 'column' && moveOK(s) },
    'co-order': { needs: ['order'], event: true, state: (s, patch, prev) => s.mode === 'column' && (s.fT === 'box' || s.fT === 'tetra') && patch.order !== undefined && patch.order !== prev.order },
    'co-rotate': { needs: ['az', 'el'], event: true, state: (s) => s.mode === 'column' && turned.current >= ROTATE_MIN - 1e-9 },
    'cd-sweep': { needs: ['pt'], event: true, state: (s) => s.mode === 'coords' && sweepOK(s) },
    'cd-switch': { needs: ['fC'], event: true, state: (s, patch, prev) => s.mode === 'coords' && patch.fC !== undefined && CS[s.fC].system !== CS[prev.fC].system },
    'cd-shrink': { needs: ['d'], state: (s) => s.mode === 'coords' && s.d <= SHRINK + 1e-12 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const rebase = (s: Setup) => {
    turned.current = 0;
    resetSpans(s);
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as TripleMode) ? (st.mode as TripleMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        // column
        let fT = prev.fT;
        let fC = prev.fC;
        if (mode === 'column' && isTsId(st.f)) fT = st.f;
        if (mode === 'coords' && isCsId(st.f)) fC = st.f;
        let order = prev.order;
        if (typeof st.order === 'string' && hasOrder(fT, st.order)) order = st.order;
        else if (!hasOrder(fT, order)) order = 'z';
        const sp = ptOf(st.p);
        if (sp) next.p = clampToShadow(fT, order, sp);
        else if (fT !== prev.fT || order !== prev.order) next.p = orderOf(fT, order).p0;
        next.fT = fT;
        next.order = order;
        // coords
        const spt = ptOf(st.pt);
        if (spt) next.pt = fixPt(fC, spt);
        else if (fC !== prev.fC) next.pt = CS[fC].pt0;
        next.fC = fC;
        const sd = num(st.d);
        if (sd !== null) next.d = fixD(sd);
        next.showVolume = bool(st.showVolume) ?? prev.showVolume;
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

  /* ---------------------------------------------------------------- the 3D panel */
  const drawColumn3D = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const solid = TS[s.fT];
    const spec = orderOf(s.fT, s.order);
    const { fr, xy, depth, ax } = frame3D(view, solid.window, s.az, s.el);
    drawAxes3D(ctx, p, xy, ax);
    // the shadow on the coordinate plane ⟂ the order's axis
    const B = shadowBoundary(s.fT, s.order).map(([a, b]) => embed(s.order, a, b, 0));
    fillPoly(ctx, B, fr, p.deltaBand, 1);
    polyline(ctx, [...B, B[0]].map(xy), p.delta, 1.6);
    // the solid
    drawWire(ctx, solid.wire, fr, depth, { color: p.curve, width: 1, alpha: 0.5, fade: 0.7 });
    drawWire(ctx, solid.edges, fr, depth, { color: p.ink, width: 2.2, alpha: 1, fade: 0.55 });
    // the column through p
    const [a, b] = s.p;
    const c = columnAt(s.fT, s.order, a, b);
    const P0 = xy(embed(s.order, a, b, 0));
    if (c) {
      const A = xy(embed(s.order, a, b, c.lo));
      const Bt = xy(embed(s.order, a, b, c.hi));
      if (Math.abs(c.lo) > 1e-9) line(ctx, P0[0], P0[1], A[0], A[1], withAlpha(p.ink2, 0.85), 1.3, [4, 4]);
      line(ctx, A[0], A[1], Bt[0], Bt[1], p.accent, 4);
      dot(ctx, A[0], A[1], 5.2, p.limit, p.paper);
      dot(ctx, Bt[0], Bt[1], 5.2, p.limit, p.paper);
      endLabels(ctx, p, A, Bt, `${s.order} = ${spec.lo.text}`, `${s.order} = ${spec.hi.text}`, { x: 0, y: 0, w: view.w, h: view.h });
    }
    dot(ctx, P0[0], P0[1], 5, p.ink, p.paper);
  };

  const drawCoords3D = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const solid = CS[s.fC];
    const { fr, xy, depth, ax } = frame3D(view, csBox(s.fC), s.az, s.el);
    drawAxes3D(ctx, p, xy, ax);
    const { wire, edges } = revolveWire(s.fC);
    drawWire(ctx, wire, fr, depth, { color: p.curve, width: 1, alpha: 0.45, fade: 0.7 });
    drawWire(ctx, edges, fr, depth, { color: p.ink, width: 2, alpha: 1, fade: 0.55 });
    // the half-plane through the z-axis at the azimuth, with the profile
    const alpha = s.pt[1] * DEG;
    const half = solid.profile.map(([rho, z]) => [rho * Math.cos(alpha), rho * Math.sin(alpha), z] as Vec3);
    fillPoly(ctx, half, fr, p.deltaBand, 1);
    polyline(ctx, [...half, half[0]].map(xy), p.delta, 1.3, [5, 4]);
    // the column
    const col = cColumn(s.fC, s.pt);
    const cyl = solid.system === 'cyl';
    const end = (w: number): Vec3 => (cyl ? cylPt(s.pt[0], alpha, w) : sphPt(w, s.pt[0] * DEG, alpha));
    const A = xy(end(col.lo));
    const Bt = xy(end(col.hi));
    line(ctx, A[0], A[1], Bt[0], Bt[1], p.accent, col.inside ? 4 : 2, col.inside ? [] : [6, 5]);
    // the cell at the column's middle
    const k = cellCorner(s.fC, s.pt, s.d);
    const faces = cyl ? cylCellFaces(k[0], k[1], k[2], s.d) : sphCellFaces(k[0], k[1], k[2], s.d);
    const E = cyl ? cylCellEdges(k[0], k[1], k[2], s.d) : sphCellEdges(k[0], k[1], k[2], s.d);
    for (const f of faces) fillPoly(ctx, f, fr, p.accent, 0.16);
    drawWire(ctx, E.slice(3), fr, depth, { color: p.accent, width: 1.5, alpha: 1, fade: 0.4 });
    drawWire(ctx, E.slice(0, 3), fr, depth, { color: p.accent, width: 3, alpha: 1, fade: 0.15 });
    if (col.inside) {
      dot(ctx, A[0], A[1], 5.2, p.limit, p.paper);
      dot(ctx, Bt[0], Bt[1], 5.2, p.limit, p.paper);
      const inner = solid.limits[2];
      endLabels(ctx, p, A, Bt, `${inner.vText} = ${inner.lo.text}`, `${inner.vText} = ${inner.hi.text}`, { x: 0, y: 0, w: view.w, h: view.h });
    }
    // the corner edges' names, outward from the cell's centre, pushed until they collide with nothing
    const names = EDGE_NAMES[solid.system];
    const ctr = E.flat().reduce((acc, q) => [acc[0] + q[0], acc[1] + q[1], acc[2] + q[2]] as Vec3, [0, 0, 0] as Vec3);
    const n = E.flat().length;
    const [zx, zy] = xy([ctr[0] / n, ctr[1] / n, ctr[2] / n]);
    const font = `700 12px ${p.fontUi}`;
    ctx.save();
    ctx.font = font;
    const placed: Box[] = [];
    const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    E.slice(0, 3).forEach((run, i) => {
      const mid: Vec3 = run.length === 2 ? [(run[0][0] + run[1][0]) / 2, (run[0][1] + run[1][1]) / 2, (run[0][2] + run[1][2]) / 2] : run[Math.floor(run.length / 2)];
      const [qx, qy] = xy(mid);
      let ux = qx - zx;
      let uy = qy - zy;
      const l = Math.hypot(ux, uy);
      if (l < 1) {
        ux = i === 0 ? 1 : i === 1 ? -1 : 0;
        uy = i === 2 ? -1 : 0;
      } else {
        ux /= l;
        uy /= l;
      }
      const w = ctx.measureText(names[i]).width + 8;
      const h = 16;
      let b: Box = { x: qx - w / 2, y: qy - h / 2, w, h };
      for (let t = 22; t <= 140; t += 6) {
        b = { x: clamp(qx + ux * t - w / 2, 4, view.w - w - 4), y: clamp(qy + uy * t - h / 2, 4, view.h - h - 4), w, h };
        if (!placed.some((o) => overlaps(o, b))) break;
      }
      placed.push(b);
      line(ctx, qx, qy, clamp(qx, b.x, b.x + b.w), clamp(qy, b.y, b.y + b.h), withAlpha(p.ink2, 0.85), 1);
      haloText(ctx, p, names[i], b.x + b.w / 2, b.y + b.h / 2, { font, color: p.ink });
    });
    ctx.restore();
  };

  const drawSpace = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'column') drawColumn3D(ctx, p, view);
    else drawCoords3D(ctx, p, view);
  };

  /* ---------------------------------------------------------------- the plane panel */
  const plotBox = (view: { w: number; h: number }): Box => ({ x: 48, y: 14, w: Math.max(1, view.w - 48 - 16), h: Math.max(1, view.h - 14 - 48) });

  const drawShadow = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const spec = orderOf(s.fT, s.order);
    const [sa, sb, ta, tb] = spec.box;
    const pl = planePlot(plotBox(view), { x: padWin([Math.min(sa, 0), sb]), y: padWin([Math.min(ta, 0), tb]) }, spec.vars[0], spec.vars[1]);
    plotRef.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const to = (q: Pt): [number, number] => [pl.px(q[0]), pl.py(q[1])];
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    // the coordinate axes through the origin
    line(ctx, pl.px(pl.x.min), pl.py(0), pl.px(pl.x.max), pl.py(0), withAlpha(p.ink2, 0.5), 1);
    line(ctx, pl.px(0), pl.py(pl.y.min), pl.px(0), pl.py(pl.y.max), withAlpha(p.ink2, 0.5), 1);
    polygon(ctx, shadowBoundary(s.fT, s.order).map(to), { fill: p.deltaBand, stroke: p.delta, width: 1.8 });
    // a breakpoint between two pieces of the description
    for (let i = 1; i < spec.shadow.length; i++) {
      const x = pl.px(spec.shadow[i].a.value);
      line(ctx, x, pl.box.y, x, pl.box.y + pl.box.h, withAlpha(p.ink2, 0.8), 1.2, [5, 4]);
    }
    ctx.restore();
    // the strip through p and its ends
    const st = shadowStrip(s.fT, s.order, s.p[0]);
    if (st) {
      const A = to([s.p[0], st.lo]);
      const B = to([s.p[0], st.hi]);
      line(ctx, A[0], A[1], B[0], B[1], p.accent, 2);
      dot(ctx, A[0], A[1], 5, p.limit, p.paper);
      dot(ctx, B[0], B[1], 5, p.limit, p.paper);
      const t = spec.vars[1];
      endLabels(ctx, p, A, B, `${t} = ${st.loF.text}`, `${t} = ${st.hiF.text}`, pl.box);
    }
    const P = to(s.p);
    dot(ctx, P[0], P[1], 6, p.ink, p.paper);
  };

  const drawProfile = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const solid = CS[s.fC];
    const w = solid.window;
    const rmax = w.rho[1];
    const pl = planePlot(plotBox(view), { x: [-0.12 * rmax, rmax * 1.12 + 0.05], y: padWin(w.z) }, 'המרחק מציר z', 'z');
    plotRef.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const to = (q: Pt): [number, number] => [pl.px(q[0]), pl.py(q[1])];
    const cyl = solid.system === 'cyl';
    const col = cColumn(s.fC, s.pt);
    const k = cellCorner(s.fC, s.pt, s.d);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    // the z-axis (the axis of revolution)
    line(ctx, pl.px(0), pl.py(pl.y.min), pl.px(0), pl.py(pl.y.max), withAlpha(p.ink2, 0.7), 1.2);
    polygon(ctx, solid.profile.map(to), { fill: p.deltaBand, stroke: p.delta, width: 1.8 });
    const guide = withAlpha(p.ink2, 0.6);
    let A: [number, number];
    let B: [number, number];
    if (cyl) {
      // the cylinder r = r₀ (its trace), the column, the cell's cross-section
      const x = pl.px(s.pt[0]);
      line(ctx, x, pl.box.y, x, pl.box.y + pl.box.h, guide, 1, [4, 4]);
      A = to([s.pt[0], col.lo]);
      B = to([s.pt[0], col.hi]);
      polygon(ctx, [to([k[0], k[2]]), to([k[0] + s.d, k[2]]), to([k[0] + s.d, k[2] + s.d]), to([k[0], k[2] + s.d])], { fill: p.accent, alpha: 0.28, stroke: p.accent, width: 2 });
    } else {
      // the cone θ = θ₀ (its trace, the whole ray), the spheres r = r_lo, r_hi, the ray's segment, the cell's cross-section
      const th = s.pt[0] * DEG;
      const far = 3 * Math.hypot(rmax, Math.max(Math.abs(w.z[0]), Math.abs(w.z[1])));
      line(ctx, pl.px(0), pl.py(0), pl.px(far * Math.sin(th)), pl.py(far * Math.cos(th)), guide, 1, [4, 4]);
      for (const r of [col.lo, col.hi]) if (r > 1e-9) polyline(ctx, Array.from({ length: 65 }, (_, i) => to([r * Math.sin((Math.PI * i) / 64), r * Math.cos((Math.PI * i) / 64)])), guide, 1, [4, 4]);
      A = to([col.lo * Math.sin(th), col.lo * Math.cos(th)]);
      B = to([col.hi * Math.sin(th), col.hi * Math.cos(th)]);
      const sec: [number, number][] = [];
      for (let i = 0; i <= 12; i++) sec.push(to([k[0] * Math.sin(k[1] + (s.d * i) / 12), k[0] * Math.cos(k[1] + (s.d * i) / 12)]));
      for (let i = 12; i >= 0; i--) sec.push(to([(k[0] + s.d) * Math.sin(k[1] + (s.d * i) / 12), (k[0] + s.d) * Math.cos(k[1] + (s.d * i) / 12)]));
      polygon(ctx, sec, { fill: p.accent, alpha: 0.28, stroke: p.accent, width: 2 });
      // the angle θ₀ from the z-axis
      const ra = 0.22 * Math.max(rmax, w.z[1]);
      polyline(ctx, Array.from({ length: 25 }, (_, i) => to([ra * Math.sin((th * i) / 24), ra * Math.cos((th * i) / 24)])), p.ink2, 1.3);
      if (th > 0.12) haloText(ctx, p, 'θ₀', pl.px(1.45 * ra * Math.sin(th / 2)), pl.py(1.45 * ra * Math.cos(th / 2)), { font: `italic 700 12px ${p.fontUi}`, color: p.ink2 });
    }
    line(ctx, A[0], A[1], B[0], B[1], p.accent, col.inside ? 3.4 : 2, col.inside ? [] : [6, 5]);
    ctx.restore();
    if (col.inside) {
      dot(ctx, A[0], A[1], 5, p.limit, p.paper);
      dot(ctx, B[0], B[1], 5, p.limit, p.paper);
      const inner = solid.limits[2];
      endLabels(ctx, p, A, B, `${inner.vText} = ${inner.lo.text}`, `${inner.vText} = ${inner.hi.text}`, pl.box);
    }
  };

  const drawPlane = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'column') drawShadow(ctx, p, view);
    else drawProfile(ctx, p, view);
  };

  const cSpace = useFigureCanvas(drawSpace, { worldWidth: 1, worldHeight: 1, animate: false });
  const cPlane = useFigureCanvas(drawPlane, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(() => {
    cSpace.invalidate();
    cPlane.invalidate();
  }, [setup]);

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    // a new solid or order puts p (pt) at its default: that jump is not the learner's move
    if (patch.fT !== undefined || patch.order !== undefined) spanP.current = { s0: next.p[0], s1: next.p[0], t0: next.p[1], t1: next.p[1] };
    else if (patch.p) {
      const m = spanP.current;
      spanP.current = { s0: Math.min(m.s0, next.p[0]), s1: Math.max(m.s1, next.p[0]), t0: Math.min(m.t0, next.p[1]), t1: Math.max(m.t1, next.p[1]) };
    }
    if (patch.fC !== undefined) spanPt.current = { a: next.pt[0], b: next.pt[0] };
    else if (patch.pt) spanPt.current = { a: Math.min(spanPt.current.a, next.pt[0]), b: Math.max(spanPt.current.b, next.pt[0]) };
    if (patch.az !== undefined || patch.el !== undefined) turned.current += angDiff(next.az, prev.az) + Math.abs(next.el - prev.el);
    for (const id of props.tasks ?? []) {
      const rule = RULES[id];
      if (!rule) continue;
      if (!rule.state(next, patch, prev)) {
        held.current.delete(id);
        continue;
      }
      if (!rule.needs.some((key) => key in patch)) continue;
      if (!rule.event && held.current.has(id)) continue;
      markTask(`${props.id}:${id}`);
    }
  };

  const setP = (q: Pt, snap = true) => {
    const c = cur.current;
    const v = clampToShadow(c.fT, c.order, snap ? [roundTo(q[0], P_STEP), roundTo(q[1], P_STEP)] : q);
    if (v[0] !== c.p[0] || v[1] !== c.p[1]) apply({ p: v });
  };
  const setPt0 = (x: number) => {
    const c = cur.current;
    const v = fixPt(c.fC, [CS[c.fC].system === 'cyl' ? roundTo(x, R_STEP) : Math.round(x), c.pt[1]]);
    if (v[0] !== c.pt[0]) apply({ pt: v });
  };
  const setPt1 = (x: number) => {
    const c = cur.current;
    const v = fixPt(c.fC, [c.pt[0], Math.round(x)]);
    if (v[1] !== c.pt[1]) apply({ pt: v });
  };
  const setD = (x: number) => {
    const v = fixD(roundTo(x, 0.01));
    if (v !== cur.current.d) apply({ d: v });
  };
  const setView = (az: number, el: number) => {
    const naz = wrap360(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };
  const setOrder = (o: Axis) => {
    const c = cur.current;
    if (o === c.order || !hasOrder(c.fT, o)) return;
    apply({ order: o, p: orderOf(c.fT, o).p0 });
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const planeAt = (q: Pt) => {
    const c = cur.current;
    if (c.mode === 'column') setP(q);
    else if (CS[c.fC].system === 'cyl') setPt0(q[0]);
    else setPt0(Math.atan2(Math.max(0, q[0]), q[1]) / DEG);
  };
  const onPlaneDown = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl) return;
    const b = pl.box;
    if (e.offsetX < b.x - 8 || e.offsetX > b.x + b.w + 8 || e.offsetY < b.y - 8 || e.offsetY > b.y + b.h + 8) return;
    drag.current = { kind: 'plane', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    planeAt(worldOf(pl, e));
  };
  const onSpaceDown = (e: PointerEvent) => {
    drag.current = { kind: 'rot', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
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
    } else if (plotRef.current) planeAt(worldOf(plotRef.current, e));
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onPlaneKey = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    const big = e.shiftKey ? 5 : 1;
    if (c.mode === 'column') {
      const st = P_STEP * big;
      const ds = k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0;
      const dt = k === 'ArrowDown' ? -st : k === 'ArrowUp' ? st : 0;
      if (!ds && !dt) return;
      setP([c.p[0] + ds, c.p[1] + dt]);
    } else {
      const sgn = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
      if (!sgn) return;
      setPt0(c.pt[0] + sgn * big * (CS[c.fC].system === 'cyl' ? R_STEP : 1));
    }
    e.preventDefault();
    setLive(describe(cur.current));
  };
  const onSpaceKey = (e: KeyboardEvent) => {
    const c = cur.current;
    if (e.key === 'ArrowLeft') setView(c.az - 5, c.el);
    else if (e.key === 'ArrowRight') setView(c.az + 5, c.el);
    else if (e.key === 'ArrowUp') setView(c.az, c.el + 5);
    else if (e.key === 'ArrowDown') setView(c.az, c.el - 5);
    else return;
    e.preventDefault();
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  /** a formula by its texTable() key: the build-time KaTeX, or its plain text */
  const T = (q: { k: string }) => {
    const html = props.texHtml?.[q.k];
    return html ? <span class="tl-tex" dir="ltr" dangerouslySetInnerHTML={{ __html: html }} /> : <M>{TEX[q.k]?.text ?? q.k}</M>;
  };
  /** Hebrew text with math runs between $…$ as LTR isolates */
  const rich = (s: string) => s.split('$').map((part, i) => (i % 2 ? <M key={i}>{part}</M> : part));

  function describe(s: Setup): string {
    if (s.mode === 'column') {
      const spec = orderOf(s.fT, s.order);
      const c = columnAt(s.fT, s.order, s.p[0], s.p[1]);
      const [u, v] = spec.vars;
      const head = `(${u}, ${v}) = (${dec(s.p[0])}, ${dec(s.p[1])})`;
      return c ? `${head}: העמודה מ-${s.order} ${eq(c.lo)} ${dec(c.lo)} עד ${s.order} ${eq(c.hi)} ${dec(c.hi)}, אורכה ${dec(c.length)}.` : `${head}.`;
    }
    const solid = CS[s.fC];
    const k = cellCorner(s.fC, s.pt, s.d);
    const dims = cellDims(solid.system, k, s.d);
    const ratio = (dims[0] * dims[1] * dims[2]) / cellVolume(solid.system, k, s.d);
    const at = solid.system === 'cyl' ? `r₀ = ${dec(s.pt[0])}, θ₀ = ${s.pt[1]}°` : `θ₀ = ${s.pt[0]}°, φ₀ = ${s.pt[1]}°`;
    return `${at}, d = ${dec(s.d)}: היחס ${sig(ratio)}.`;
  }

  const rows: ComponentChildren[] = [];
  if (setup.mode === 'column') {
    const solid = TS[setup.fT];
    const spec = orderOf(setup.fT, setup.order);
    const [u, v] = spec.vars;
    const o = setup.order;
    const c = columnAt(setup.fT, o, setup.p[0], setup.p[1]);
    const st = shadowStrip(setup.fT, o, setup.p[0]);
    const key = `ts:${setup.fT}:${o}`;
    rows.push(
      <span class="rtl-row" data-readout="solid" key="solid">
        {rich(solid.text)}
      </span>,
      <span class="rtl-row" data-readout="iter" key="iter">
        הנפח כאינטגרל נשנה (עמודות בכיוון <M>{o}</M>): <T k={`${key}:iter`} />
      </span>,
      <span class="q" data-readout="point" key="point">
        <M>
          p = ({u}, {v}) = (<b>{dec(setup.p[0])}</b>, <b>{dec(setup.p[1])}</b>)
        </M>
      </span>,
    );
    if (st)
      rows.push(
        <span class="rtl-row" data-readout="strip" key="strip">
          הרצועה בצל דרך <M>p</M>: <M>{`${u} = ${dec(setup.p[0])}`}</M>, מ-<M>{`${v} = ${st.loF.text}`}</M> עד <M>{`${v} = ${st.hiF.text}`}</M>
        </span>,
      );
    if (c)
      rows.push(
        <span class="rtl-row" data-readout="column" key="column">
          העמודה דרך <M>p</M>: הגבול התחתון <T k={`${key}:lo`} />
          {spec.lo.constant ? '' : <> (כאן <M>{`${o} ${eq(c.lo)} `}<b>{dec(c.lo)}</b></M>)</>}, הגבול העליון <T k={`${key}:hi`} />
          {spec.hi.constant ? '' : <> (כאן <M>{`${o} ${eq(c.hi)} `}<b>{dec(c.hi)}</b></M>)</>}
        </span>,
        <span class="rtl-row" data-readout="length" key="length">
          אורך העמודה: <M>{eq(c.length) === '≈' ? '≈ ' : ''}<b>{dec(c.length)}</b></M>
        </span>,
      );
    if (setup.showVolume)
      rows.push(
        <span class="rtl-row" data-readout="volume" key="volume">
          הנפח: <T k={`ts:${setup.fT}:vol`} /> <M>{`${eq(solid.volume.value)} `}<b>{dec(solid.volume.value)}</b></M>
        </span>,
      );
  } else {
    const solid = CS[setup.fC];
    const sy = solid.system;
    const col = cColumn(setup.fC, setup.pt);
    const inner = solid.limits[2];
    const k = cellCorner(setup.fC, setup.pt, setup.d);
    const dims = cellDims(sy, k, setup.d);
    const prod = dims[0] * dims[1] * dims[2];
    const exact = cellVolume(sy, k, setup.d);
    const names = EDGE_NAMES[sy];
    const key = `cs:${setup.fC}`;
    const at = sy === 'cyl' ? `r₀ = ${dec(setup.pt[0])}, θ₀ = ${setup.pt[1]}°` : `θ₀ = ${setup.pt[0]}°, φ₀ = ${setup.pt[1]}°`;
    rows.push(
      <span class="rtl-row" data-readout="solid" key="solid">
        {rich(solid.text)} ({SYSTEM_HE[sy]})
      </span>,
      <span class="rtl-row" data-readout="dv" key="dv">
        אלמנט הנפח ב{SYSTEM_HE[sy]}: <T k={`dv:${sy}`} />
      </span>,
      <span class="rtl-row" data-readout="iter" key="iter">
        הנפח כאינטגרל נשנה: <T k={`${key}:iter`} />
      </span>,
      col.inside ? (
        <span class="rtl-row" data-readout="column" key="column">
          {sy === 'cyl' ? 'העמודה' : 'הקרן'} ב-<M>{at}</M>: מ-<T k={`${key}:lo`} />
          {inner.lo.constant ? '' : <> (כאן <M>{`${inner.vText} ${eq(col.lo)} `}<b>{dec(col.lo)}</b></M>)</>} עד <T k={`${key}:hi`} />
          {inner.hi.constant ? '' : <> (כאן <M>{`${inner.vText} ${eq(col.hi)} `}<b>{dec(col.hi)}</b></M>)</>}
        </span>
      ) : (
        <span class="rtl-row" data-readout="column" key="column">
          הקרן ב-<M>{at}</M> לא עוברת בגוף: הזווית <M>θ₀</M> מחוץ לתחום של <M>θ</M> בגוף
        </span>
      ),
      <span class="q" data-readout="edges" key="edges">
        <M>
          {names[0]} {eq(dims[0])} <b>{dec(dims[0])}</b>, {names[1]} {eq(dims[1])} <b>{dec(dims[1])}</b>, {names[2]} {eq(dims[2])} <b>{dec(dims[2])}</b>
        </M>
      </span>,
      <span class="rtl-row" data-readout="product" key="product">
        מכפלת הצלעות: <M>{`${names.join(' · ')} ≈ `}<b>{sig(prod)}</b></M>
      </span>,
      <span class="rtl-row" data-readout="exact" key="exact">
        הנפח המדויק של התא: <T k={`cell:${sy}`} /> <M>{'≈ '}<b>{sig(exact)}</b></M>
      </span>,
      <span class="rtl-row" data-readout="ratio" key="ratio">
        מכפלת הצלעות חלקי הנפח המדויק: <M><b>{sig(prod / exact)}</b></M>
      </span>,
    );
    if (setup.showVolume)
      rows.push(
        <span class="rtl-row" data-readout="volume" key="volume">
          הנפח: <T k={`${key}:vol`} /> <M>{`${eq(solid.volume.value)} `}<b>{dec(solid.volume.value)}</b></M>
        </span>,
      );
  }

  const spaceLabel =
    setup.mode === 'column'
      ? `איור חי: ${TS[setup.fT].text.replace(/\$/g, '')} במבט תלת-ממדי: המשטחים החוסמים בקווים דקים, הקצוות שבהם הם נפגשים בקו עבה, הצל של הגוף על מישור הקואורדינטות שמאונך לציר ${setup.order}, והעמודה דרך הנקודה p בכיוון ${setup.order} מהגבול התחתון לגבול העליון. גררו כדי לסובב; במקלדת: חצים.`
      : `איור חי: ${CS[setup.fC].text.replace(/\$/g, '')} כגוף סיבוב (קווי אורך וקווי רוחב), חצי המישור דרך ציר z עם החתך של הגוף, ${CS[setup.fC].system === 'cyl' ? 'העמודה האנכית' : 'הקרן מהראשית'} ותא הקואורדינטות באמצע שלה עם שלוש הצלעות בפינה: ${EDGE_NAMES[CS[setup.fC].system].join(', ')}. גררו כדי לסובב; במקלדת: חצים.`;
  const planeLabel =
    setup.mode === 'column'
      ? `הצל D במישור ${orderOf(setup.fT, setup.order).vars.join(', ')}, בקנה מידה שווה בשני הצירים, עם הנקודה p והרצועה דרכה וגבולותיה. גררו את הנקודה; במקלדת: חצים.`
      : `החתך של הגוף בחצי מישור דרך ציר z: המרחק מציר z לרוחב ו-z לגובה, בקנה מידה שווה, עם ${CS[setup.fC].system === 'cyl' ? 'העמודה ב-r₀' : 'הקרן בזווית θ₀ מציר z'} והחתך של התא. גררו; במקלדת: חצים ימינה ושמאלה. הנפח של התא: ${CELL_TEXT[CS[setup.fC].system]}.`;

  const done0 = mounted ? progress.value.tasks : {};
  const toggleFull = () => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const reset = () => {
    const init = initial();
    drag.current = null;
    commit(init);
    rebase(init);
    setLive('האיור חזר למצב ההתחלה.');
  };
  const cs = CS[setup.fC];

  return (
    <div class="sim" ref={root}>
      <div class="sim-stage tl-stage ltr-space">
        <div class="tl-panel">
          <canvas
            ref={cSpace.canvasRef}
            data-panel="space"
            tabIndex={0}
            role="img"
            aria-label={spaceLabel}
            style={{ cursor: 'grab' }}
            onKeyDown={onSpaceKey}
            onPointerDown={onSpaceDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
          <div class="sim-tools">
            <button type="button" class="tool" onClick={reset} title="איפוס" aria-label="איפוס">
              ↺
            </button>
            <button type="button" class="tool" onClick={toggleFull} title="מסך מלא" aria-label="מסך מלא">
              ⛶
            </button>
          </div>
        </div>
        <div class="tl-panel">
          <canvas
            ref={cPlane.canvasRef}
            data-panel="plane"
            tabIndex={0}
            role="img"
            aria-label={planeLabel}
            style={{ cursor: 'crosshair' }}
            onKeyDown={onPlaneKey}
            onPointerDown={onPlaneDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
      </div>
      <div class="sim-readout">
        <div class="rtl-q">{rows}</div>
      </div>
      <div class="sim-controls">
        {modes.length > 1 && (
          <div class="group" role="group" aria-label="מה מציג האיור">
            {modes.map((m) => (
              <Toggle key={m} label={MODE_LABEL[m]} on={setup.mode === m} onChange={() => apply({ mode: m })} />
            ))}
          </div>
        )}
        <label class="tl-select" data-control="preset">
          <span class="tl-lab">הגוף</span>
          {setup.mode === 'column' ? (
            <select
              value={setup.fT}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                const c = cur.current;
                if (isTsId(id) && id !== c.fT) {
                  const o: Axis = hasOrder(id, c.order) ? c.order : TS[id].orderList[0];
                  apply({ fT: id, order: o, p: orderOf(id, o).p0 });
                  setLive(describe(cur.current));
                }
              }}
            >
              {TS_IDS.map((id) => (
                <option key={id} value={id}>
                  {TS[id].name}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={setup.fC}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isCsId(id) && id !== cur.current.fC) {
                  apply({ fC: id, pt: CS[id].pt0 });
                  setLive(describe(cur.current));
                }
              }}
            >
              {CS_IDS.map((id) => (
                <option key={id} value={id}>
                  {`${CS[id].name} (${CS[id].system === 'cyl' ? 'גליליות' : 'כדוריות'})`}
                </option>
              ))}
            </select>
          )}
        </label>
        {setup.mode === 'column' && TS[setup.fT].orderList.length > 1 && (
          <div class="group" role="group" aria-label="עמודות בכיוון" data-control="order">
            <span class="tl-lab">עמודות בכיוון</span>
            {TS[setup.fT].orderList.map((o) => (
              <button key={o} type="button" class={`toggle ${setup.order === o ? 'on' : ''}`} aria-pressed={setup.order === o} data-order={o} onClick={() => setOrder(o)}>
                {o}
              </button>
            ))}
          </div>
        )}
        <div class="group" role="group" aria-label="שכבות">
          <Toggle label="הצגת הנפח" on={setup.showVolume} swatch="var(--ink-2)" onChange={(on) => apply({ showVolume: on })} />
        </div>
        {setup.mode === 'coords' && (
          <>
            <div class="tl-ctl" data-control="pt0">
              {cs.system === 'cyl' ? (
                <Slider label="הרדיוס r₀" value={setup.pt[0]} min={cs.range0[0]} max={cs.range0[1]} step={R_STEP} format={(x) => dec(x)} onChange={setPt0} />
              ) : (
                <Slider label="הזווית θ₀ מציר z" value={setup.pt[0]} min={0} max={180} step={1} format={(x) => `${Math.round(x)}°`} onChange={setPt0} />
              )}
            </div>
            <div class="tl-ctl" data-control="pt1">
              <Slider label={cs.system === 'cyl' ? 'הזווית θ₀' : 'הזווית φ₀'} value={setup.pt[1]} min={0} max={355} step={1} format={(x) => `${Math.round(x)}°`} onChange={setPt1} />
            </div>
            <div class="tl-ctl" data-control="d">
              <Slider label="גודל התא d" value={setup.d} min={D_MIN} max={D_MAX} step={0.01} format={(x) => dec(x)} onChange={setD} />
            </div>
          </>
        )}
        <div class="tl-ctl" data-control="az">
          <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={(x) => setView(x, cur.current.el)} />
        </div>
        <div class="tl-ctl" data-control="el">
          <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(x) => `${Math.round(x)}°`} onChange={(x) => setView(cur.current.az, x)} />
        </div>
        <p class="tl-hint">
          {setup.mode === 'column'
            ? 'גררו את הנקודה בצל; גררו את התמונה התלת-ממדית כדי לסובב אותה.'
            : cs.system === 'cyl'
              ? 'גררו בחתך כדי להזיז את העמודה; גררו את התמונה התלת-ממדית כדי לסובב אותה.'
              : 'גררו בחתך כדי לשנות את הזווית של הקרן; גררו את התמונה התלת-ממדית כדי לסובב אותה.'}
        </p>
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
