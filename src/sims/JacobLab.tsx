/**
 * JacobLab (chapter 11.3, maps and the Jacobian): three modes. Maths: src/math/jacobmap.ts, whose STORED closed forms of
 * each map, of the entries x_u, x_v, y_u, y_v of its derivative matrix J and of det J = ∂(x, y)/∂(u, v) give every exact
 * value a readout shows; the area of a cell's image is a shoelace sum over the exact image of its four sides (a numerical
 * probe, labelled "חישוב נומרי"); the spherical cell's volume is exact. Plane panels are math space: LTR, x (u) to the
 * right, y (v) up, EQUAL scales on both axes in every plane panel, so an area is drawn at its true proportions. Sliders for
 * math quantities are `dir="ltr"`. All panels are drawn in one canvas: `linear` and `cell` put the (u, v)-panel and the
 * (x, y)-panel side by side on desktop and stack them under 520 px of canvas width (a phone); `sphere` puts two
 * axonometric 3D panels (src/sims/core/axo.ts, curves drawn with graph3d.ts's drawWire / fillPoly, no three.js) the same
 * way, the whole scene and the cell enlarged, both turned by dragging.
 * Colour and shape code (never colour alone): a region of the (u, v)-plane and its image = `--delta-band` fill with a
 * `--delta` boundary; a small cell = accent, a translucent fill with a BOLD accent boundary; the parallelogram of the linear
 * approximation = accent, DASHED; the first column of J (the image of (1, 0), the u-direction) = accent, solid shaft,
 * FILLED head; the second column (the image of (0, 1), the v-direction) = `--limit`, DASHED shaft, OPEN head; the flag (an
 * "L" of a long stem and a short foot) = ink, bold; grid lines and their images = ink, faint; the corner of the cell = ink,
 * filled. Zoom levels come from fixed ladders, never from a free rescaling: the linear image panel's window is [−L, L]²
 * with L ∈ {1.5, 2.5, 4, 7.2} (jacobmap.linHalfWidth: the smallest rung whose inner 85% holds the unit square and its
 * image; the default state is on L = 4), and the 3D scene's radius is R ∈ {1.6, 2.6, 4} (sphViewRadius, from r₀ + Δ);
 * the axes' ticks (plane) and the printed magnification (3D) show the scale.
 *
 * mode 'linear' (button "העתקה לינארית"): left, the (u, v) unit square with the flag and the two basis vectors; right,
 *     its image under (u, v) ↦ (au + bv, cu + dv): the parallelogram spanned by the columns (a, c) and (b, d), the image of
 *     the flag (mirrored when det J < 0) and, faint and dashed, the unit square for comparison. Sliders a, b, c, d
 *     (−3 … 3, step 0.5).
 * mode 'cell' (button "תא קטן"): left, the map's uv-window (`--delta-band`) with its grid lines and the cell
 *     [u₀, u₀ + Δ] × [v₀, v₀ + Δ] (drag on the panel: the corner follows the pointer, or the cell with the pointer when the
 *     drag starts inside it; snaps to 0.05); Δ by a logarithmic slider 0.01 … 1 (two significant digits). Right, the
 *     image of the window and (with `grid`) of its grid lines, the exact image of the cell (accent) and, at the image of the
 *     corner, the dashed parallelogram of the linear approximation. When the cell's image is small, an inset magnifier
 *     ("הגדלה ×k", k printed) in the panel corner farthest from the cell shows the image and the parallelogram enlarged, so
 *     the learner sees them merge as Δ shrinks; a ring marks a tiny image in the main panel.
 * mode 'sphere' (button "תא כדורי"): the spherical cell r ∈ [r₀, r₀ + Δ], θ ∈ [θ₀, θ₀ + Δ], φ ∈ [φ₀, φ₀ + Δ] (θ from the
 *     positive z-axis, φ the azimuth; one Δ for Δr and, in radians, for Δθ and Δφ) as a curved box: its 12 edges (accent,
 *     bold), its faces translucent. Left (top on a phone): the whole scene, faint the sphere r = r₀, the segment from the
 *     origin to the corner, the axes x, y, z and a ring around the cell. Right (bottom): the cell enlarged with the same
 *     camera ("הגדלה ×k", k printed, two significant digits), the three edges at the corner bolder and labelled Δr, rΔθ,
 *     r sin θ Δφ outside the cell with thin leaders (pushed apart so they never collide). θ₀ is kept ≤ 180° − Δ (in degrees) so the
 *     cell never crosses the pole: the θ₀ slider's maximum is min(175°, ⌊180° − Δ°⌋).
 *
 * Props (defaults): id (required); mode ('linear'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). linear: a (2), b (1), c (0.5), d (1). cell: f (an MP id: polar, elliptic, notes-uv, square, bend; 'polar'), cell
 * ([u₀, v₀], the map's cell0), d (the side Δ, the map's d0 = 0.5), grid (true). sphere: r (2), theta (60, degrees), phi
 * (30, degrees), d (Δ, 0.3), az (35), el (25; 5 … 80).
 * THE KEY `d` BELONGS TO THE MODE: as a prop it sets the starting mode's d (the matrix entry, the cell's side or the
 * spherical Δ; the other two modes start at their defaults 1, d0, 0.3); as a step key it sets the d of the step's mode (the
 * step's `mode` if it has one, else the current mode). Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left
 * out keeps its value; a new f without `cell` puts the corner at that map's cell0 (the same f keeps it). Values from props
 * and steps are clamped to their ranges (the cell into the uv-window, θ₀ ≤ 180° − Δ°) but never snapped to the learner's
 * grids. A step and the reset button ("איפוס") end any drag. A state set by a step never ticks a task, and a state that
 * already had a task's property when a step or reset made it must be left and found again. The learner picks the map from
 * a select "ההעתקה" (cell).
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button or toggle):
 *   linear: ln-flip (det J < 0), ln-zero (det J = 0 with (a, b, c, d) ≠ 0)
 *   cell:   ce-shrink (Δ ≤ 0.02), ce-far (map polar: the learner's drag or key brings the corner to r₀ ≥ 2 after the corner
 *           has been at r₀ ≤ 1 since the last step / reset / map change; the state the step or reset made counts as
 *           visited), ce-switch (the learner changes the map in the select)
 *   sphere: sp-pole (the cell comes within 10° of a pole: θ₀ ≤ 10° or θ₀ + Δ ≥ 170°, Δ in degrees), sp-shrink (Δ ≤ 0.1)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "העתקה לינארית", "תא קטן", "תא כדורי"; cell: the toggle "קווי הרשת";
 *     "איפוס" (reset, on the canvas)
 *   [data-control="a"], [data-control="b"], [data-control="c"], [data-control="d"] input
 *                                     linear: the entries of J (−3 … 3, step 0.5)
 *   [data-control="preset"] select    cell: the map "ההעתקה" (MP ids)
 *   [data-control="d"] input          cell: Δ on a LOG slider: the input's value is log₁₀ Δ (−2 … 0, step 0.01; Δ = 10^value
 *                                     rounded to two significant digits, so value −1.7 gives Δ = 0.02)
 *                                     sphere: Δ (0.05 … 0.5, step 0.01)
 *   [data-control="r"], [data-control="theta"], [data-control="phi"], [data-control="az"], [data-control="el"] input
 *                                     sphere: r₀ (0.5 … 3, step 0.05), θ₀ (5 … min(175, ⌊180 − Δ°⌋), degrees), φ₀ (0 … 355,
 *                                     degrees); az (0 … 359) and el (5 … 80) turn the 3D view
 *   canvas                            cell: drag on the (u, v)-panel moves the cell; ←/→ move u₀ and ↑/↓ move v₀ by 0.05
 *                                     (shift: 0.25). sphere: drag turns the view; ←/→ turn it by 5°
 *   [data-readout=…]                  linear: jac (the table J), det (det J = ad − bc), area (|det J|), orient (Hebrew:
 *                                     "הכיוון נשמר" / "הכיוון מתהפך" / "השטח קורס לקו" / "השטח קורס לנקודה")
 *                                     cell: fn (the map), corner ((u₀, v₀) and Δ), jgen (the general table J in the map's
 *                                     variables), jac (J at the corner, 3 decimals), det (∂(x, y)/∂(u, v): its formula and
 *                                     its exact value at the corner), area (the image's area, numerical), ratio (area / Δ²,
 *                                     numerical, beside |det J| at the corner)
 *                                     sphere: edges (Δr, rΔθ, r sin θ Δφ at the corner), product (r² sin θ Δr Δθ Δφ), volume
 *                                     (the exact volume), ratio (product / volume)
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  CELL_STEP,
  D_MAX,
  D_MIN,
  FLAG,
  LIN_MAX,
  LIN_MIN,
  LIN_STEP,
  MAP_IDS,
  MP,
  SPH_D_MAX,
  SPH_D_MIN,
  SPH_PH_MAX,
  SPH_R_MAX,
  SPH_R_MIN,
  SPH_TH_MIN,
  cellArea,
  cellImage,
  fixCell,
  gridImage,
  isMapId,
  jac,
  jacDet,
  linDet,
  linHalfWidth,
  linMap,
  linSquare,
  linearCell,
  orientation,
  sph,
  sphCell,
  sphCellEdges,
  sphCellFaces,
  sphViewRadius,
  thetaMax,
  windowImage,
  type Lin,
  type MapId,
  type Orientation,
  type Pt,
} from '~/math/jacobmap';
import type { Vec3 } from '~/math/vec';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawWire, fillPoly } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './JacobLab.css';

export type JacobMode = 'linear' | 'cell' | 'sphere';

export interface JacobLabProps {
  id: string;
  mode?: JacobMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: JacobMode[];
  a?: number;
  b?: number;
  c?: number;
  /** the d of the starting mode: linear the entry d, cell the side Δ, sphere the spherical Δ */
  d?: number;
  /** an MP id */
  f?: string;
  cell?: readonly [number, number];
  grid?: boolean;
  r?: number;
  theta?: number;
  phi?: number;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: JacobMode;
  lin: Lin;
  f: MapId;
  cell: Pt;
  /** the side of the cell (cell mode) */
  dc: number;
  grid: boolean;
  r: number;
  theta: number;
  phi: number;
  /** the spherical Δ */
  ds: number;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ln-flip': `שנו את המקדמים עד ש-${ltr('det J < 0')}. מה קרה לדגל? האם אפשר לסובב את הדגל המקורי כך שייראה כמו התמונה?`,
  'ln-zero': `מצאו מקדמים, לא כולם אפס, שבהם ${ltr('det J = 0')}. לאן עובר ריבוע היחידה, ומה השטח שלו?`,
  'ce-shrink': `הקטינו את צלע התא ${ltr('Δ')} עד ${ltr('0.02')} לכל היותר. למה מתקרב היחס בין שטח התמונה לבין ${ltr('Δ²')}, ומה קורה לתמונה ולמקבילית המקווקוות בזכוכית המגדלת?`,
  'ce-far': `בהעתקה הקוטבית, גררו את התא ממקום שבו ${ltr('r ≤ 1')} למקום שבו ${ltr('r ≥ 2')}. מה קורה לגודל התמונה שלו, ולמה?`,
  'ce-switch': 'בחרו העתקה אחרת. היכן התאים גדלים והיכן הם קטנים, והאם יש העתקה שהופכת את כיוון התא?',
  'sp-pole': `קרבו את התא לאחד הקטבים (${ltr('θ')} קרוב ל-0° או ל-180°). איזו צלע מתקצרת, ומה קורה לנפח?`,
  'sp-shrink': `הקטינו את ${ltr('Δ')} עד ${ltr('0.1')} לכל היותר. למה מתקרב היחס בין מכפלת הצלעות לבין הנפח המדויק?`,
};

const MODE_LABEL: Record<JacobMode, string> = { linear: 'העתקה לינארית', cell: 'תא קטן', sphere: 'תא כדורי' };
const ORIENT_HE: Record<Orientation, string> = { keep: 'הכיוון נשמר', flip: 'הכיוון מתהפך', line: 'השטח קורס לקו', point: 'השטח קורס לנקודה' };

const DEFAULT_LIN: Lin = { a: 2, b: 1, c: 0.5, d: 1 };
const DEFAULT_R = 2;
const DEFAULT_THETA = 60;
const DEFAULT_PHI = 30;
const DEFAULT_DS = 0.3;
const DEFAULT_AZ = 35;
const DEFAULT_EL = 25;
const EL_MIN = 5;
const EL_MAX = 80;
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const FAR_LO = 1;
const FAR_HI = 2;
const LIN_UV = { x: [-0.5, 1.5] as const, y: [-0.5, 1.5] as const };
const GRAB = 14;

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
const ptOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const fixLin = (v: number) => clamp(v, LIN_MIN, LIN_MAX);
const fixEl = (v: number) => clamp(Math.round(v), EL_MIN, EL_MAX);
const fixR = (v: number) => clamp(v, SPH_R_MIN, SPH_R_MAX);
const fixDs = (v: number) => clamp(v, SPH_D_MIN, SPH_D_MAX);
const fixTheta = (v: number, ds: number) => clamp(v, SPH_TH_MIN, thetaMax(ds));
const fixPhi = (v: number) => clamp(v, 0, SPH_PH_MAX);
/** the learner's log slider: two significant digits */
const snapD = (x: number) => clamp(Number(x.toPrecision(2)), D_MIN, D_MAX);
const atPole = (s: Setup) => s.theta <= 10 + 1e-9 || s.theta + s.ds / DEG >= 170 - 1e-9;

/* ---- canvas helpers */
function haloText(ctx: CanvasRenderingContext2D, p: Palette, s: string, x: number, y: number, o: { font: string; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline; dir?: CanvasDirection }) {
  ctx.save();
  ctx.direction = o.dir ?? 'ltr';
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
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
/** a DASHED shaft with an OPEN (chevron) head: the second column / the v-direction */
function openArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.4) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width, [7, 5]);
  chevron(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(11, L * 0.5), color);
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
/** a closed polygon (screen points): fill (with alpha) and / or stroke */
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

/** a plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }, xl: string, yl: string): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: xl, ticks: niceTicks(win.x[0], win.x[1], 6), format }, { min: win.y[0], max: win.y[1], label: yl, ticks: niceTicks(win.y[0], win.y[1], 6), format });
}

const padWin = (r: readonly [number, number], f = 0.06): [number, number] => [r[0] - f * (r[1] - r[0]), r[1] + f * (r[1] - r[0])];

function layout(w: number, h: number): { left: Box; right: Box } {
  if (w >= 520) {
    const split = Math.round(w * 0.5);
    return { left: { x: 50, y: 10, w: Math.max(1, split - 62), h: Math.max(1, h - 46) }, right: { x: split + 46, y: 10, w: Math.max(1, w - split - 46 - 12), h: Math.max(1, h - 46) } };
  }
  const half = h / 2;
  return { left: { x: 46, y: 8, w: Math.max(1, w - 58), h: Math.max(1, half - 8 - 38) }, right: { x: 46, y: half + 6, w: Math.max(1, w - 58), h: Math.max(1, half - 6 - 40) } };
}

interface Hit {
  uv: Plot | null;
  three: Box | null;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function JacobLab(props: JacobLabProps) {
  const startMode: JacobMode = props.mode ?? 'linear';
  const modes: JacobMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: MapId = isMapId(props.f) ? props.f : 'polar';
    const pd = num(props.d);
    const fc = fixCell(f, ptOf(props.cell) ?? MP[f].cell0, startMode === 'cell' && pd !== null ? pd : MP[f].d0);
    const ds = fixDs(startMode === 'sphere' && pd !== null ? pd : DEFAULT_DS);
    return {
      mode: startMode,
      lin: {
        a: fixLin(num(props.a) ?? DEFAULT_LIN.a),
        b: fixLin(num(props.b) ?? DEFAULT_LIN.b),
        c: fixLin(num(props.c) ?? DEFAULT_LIN.c),
        d: fixLin(startMode === 'linear' && pd !== null ? pd : DEFAULT_LIN.d),
      },
      f,
      cell: fc.corner,
      dc: fc.d,
      grid: props.grid ?? true,
      r: fixR(num(props.r) ?? DEFAULT_R),
      theta: fixTheta(num(props.theta) ?? DEFAULT_THETA, ds),
      phi: fixPhi(num(props.phi) ?? DEFAULT_PHI),
      ds,
      az: wrap360(num(props.az) ?? DEFAULT_AZ),
      el: fixEl(num(props.el) ?? DEFAULT_EL),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const hit = useRef<Hit>({ uv: null, three: null });
  const drag = useRef<{ kind: 'corner' | 'rot'; x: number; y: number; off: Pt } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** ce-far: the polar cell has been at r₀ ≤ 1 since the last step / reset / map change */
  const wasNear = useRef(false);

  const RULES: Record<string, Rule> = {
    'ln-flip': { needs: ['lin'], state: (s) => s.mode === 'linear' && linDet(s.lin) < 0 },
    'ln-zero': { needs: ['lin'], state: (s) => s.mode === 'linear' && orientation(s.lin) === 'line' },
    'ce-shrink': { needs: ['dc'], state: (s) => s.mode === 'cell' && s.dc <= 0.02 + 1e-12 },
    'ce-far': { needs: ['cell'], event: true, state: (s) => s.mode === 'cell' && s.f === 'polar' && s.cell[0] >= FAR_HI - 1e-9 && wasNear.current },
    'ce-switch': { needs: ['f'], event: true, state: (s, p, prev) => s.mode === 'cell' && p.f !== undefined && p.f !== prev.f },
    'sp-pole': { needs: ['theta', 'ds'], state: (s) => s.mode === 'sphere' && atPole(s) },
    'sp-shrink': { needs: ['ds'], state: (s) => s.mode === 'sphere' && s.ds <= 0.1 + 1e-12 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const near1 = (s: Setup) => s.f === 'polar' && s.cell[0] <= FAR_LO + 1e-9;
  const rebase = (s: Setup) => {
    wasNear.current = near1(s);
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as JacobMode) ? (st.mode as JacobMode) : prev.mode;
        const next: Setup = { ...prev, mode, lin: { ...prev.lin } };
        const sd = num(st.d);
        // linear
        for (const k of ['a', 'b', 'c'] as const) {
          const v = num(st[k]);
          if (v !== null) next.lin = { ...next.lin, [k]: fixLin(v) };
        }
        if (sd !== null && mode === 'linear') next.lin = { ...next.lin, d: fixLin(sd) };
        // cell
        if (isMapId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          next.cell = MP[st.f].cell0;
        }
        const pc = ptOf(st.cell);
        if (pc) next.cell = pc;
        const fc = fixCell(next.f, next.cell, sd !== null && mode === 'cell' ? sd : next.dc);
        next.cell = fc.corner;
        next.dc = fc.d;
        next.grid = bool(st.grid) ?? prev.grid;
        // sphere
        if (sd !== null && mode === 'sphere') next.ds = fixDs(sd);
        const sr = num(st.r);
        if (sr !== null) next.r = fixR(sr);
        const sth = num(st.theta);
        next.theta = fixTheta(sth ?? next.theta, next.ds);
        const sph0 = num(st.phi);
        if (sph0 !== null) next.phi = fixPhi(sph0);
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
  const drawLinear = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const { left, right } = layout(view.w, view.h);
    const L = planePlot(left, LIN_UV, 'u', 'v');
    // the image panel zooms by a fixed ladder of windows (its ticks show the scale): never the learner's own rescaling
    const Lh = linHalfWidth(s.lin);
    const R = planePlot(right, { x: [-Lh, Lh], y: [-Lh, Lh] }, 'x', 'y');
    drawAxes(ctx, L, p, { grid: false });
    drawAxes(ctx, R, p, { grid: false });
    const toL = (q: Pt): [number, number] => [L.px(q[0]), L.py(q[1])];
    const toR = (q: Pt): [number, number] => [R.px(q[0]), R.py(q[1])];
    const label = (pl: Plot, q: Pt, text: string, color: string) => {
      const ox = pl.px(0);
      const oy = pl.py(0);
      const x = pl.px(q[0]);
      const y = pl.py(q[1]);
      const l = Math.hypot(x - ox, y - oy) || 1;
      haloText(ctx, p, text, x + ((x - ox) / l) * 16, y + ((y - oy) / l) * 14, { font: `700 12px ${p.fontUi}`, color });
    };
    // left: the unit square, the flag, the basis vectors
    for (const [pl, clipTo] of [[L, L.box], [R, R.box]] as const) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(clipTo.x, clipTo.y, clipTo.w, clipTo.h);
      ctx.clip();
      line(ctx, pl.px(pl.x.min), pl.py(0), pl.px(pl.x.max), pl.py(0), withAlpha(p.ink2, 0.5), 1);
      line(ctx, pl.px(0), pl.py(pl.y.min), pl.px(0), pl.py(pl.y.max), withAlpha(p.ink2, 0.5), 1);
      ctx.restore();
    }
    const sq: Pt[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    polygon(ctx, sq.map(toL), { fill: p.deltaBand, alpha: 1, stroke: p.delta, width: 1.8 });
    for (const st of FLAG) polyline(ctx, st.map(toL), p.ink, 3.2);
    const o = toL([0, 0]);
    const e1 = toL([1, 0]);
    const e2 = toL([0, 1]);
    arrow(ctx, o[0], o[1], e1[0], e1[1], { color: p.accent, width: 3, head: 11 });
    openArrow(ctx, o[0], o[1], e2[0], e2[1], p.limit, 2.4);
    label(L, [1, 0], '(1, 0)', p.accent);
    label(L, [0, 1], '(0, 1)', p.limit);

    // right: the image parallelogram, the image flag, the columns; the unit square faint for comparison
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.box.x, R.box.y, R.box.w, R.box.h);
    ctx.clip();
    polygon(ctx, sq.map(toR), { stroke: withAlpha(p.ink2, 0.8), width: 1.2, dash: [4, 4] });
    const img = linSquare(s.lin);
    polygon(ctx, img.map(toR), { fill: p.deltaBand, alpha: 1, stroke: p.delta, width: 1.8 });
    for (const st of FLAG) polyline(ctx, st.map((q) => toR(linMap(s.lin, q))), p.ink, 3.2);
    const O = toR([0, 0]);
    const c1 = toR([s.lin.a, s.lin.c]);
    const c2 = toR([s.lin.b, s.lin.d]);
    arrow(ctx, O[0], O[1], c1[0], c1[1], { color: p.accent, width: 3, head: 11 });
    openArrow(ctx, O[0], O[1], c2[0], c2[1], p.limit, 2.4);
    ctx.restore();
    if (s.lin.a !== 0 || s.lin.c !== 0) label(R, [s.lin.a, s.lin.c], minus(`(${s.lin.a}, ${s.lin.c})`), p.accent);
    if (s.lin.b !== 0 || s.lin.d !== 0) label(R, [s.lin.b, s.lin.d], minus(`(${s.lin.b}, ${s.lin.d})`), p.limit);
  };

  const drawCell = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    const m = MP[s.f];
    const { left, right } = layout(view.w, view.h);
    const L = planePlot(left, { x: padWin(m.uvWindow.u), y: padWin(m.uvWindow.v) }, m.uName, m.vName);
    const R = planePlot(right, m.xyWindow, 'x', 'y');
    hits.uv = L;
    drawAxes(ctx, L, p, { grid: false });
    drawAxes(ctx, R, p, { grid: false });
    const toL = (q: Pt): [number, number] => [L.px(q[0]), L.py(q[1])];
    const toR = (q: Pt): [number, number] => [R.px(q[0]), R.py(q[1])];
    const [u0, v0] = s.cell;
    const d = s.dc;
    const w = m.uvWindow;

    // left: the window, its grid, the cell
    ctx.save();
    ctx.beginPath();
    ctx.rect(L.box.x, L.box.y, L.box.w, L.box.h);
    ctx.clip();
    const win: Pt[] = [
      [w.u[0], w.v[0]],
      [w.u[1], w.v[0]],
      [w.u[1], w.v[1]],
      [w.u[0], w.v[1]],
    ];
    polygon(ctx, win.map(toL), { fill: p.deltaBand, alpha: 1, stroke: p.delta, width: 1.6 });
    const lines = s.grid ? gridImage(s.f, 96) : [];
    for (const g of lines) polyline(ctx, [toL(g.uv[0]), toL(g.uv[g.uv.length - 1])], withAlpha(p.ink, 0.3), 1);
    const cellPts: Pt[] = [
      [u0, v0],
      [u0 + d, v0],
      [u0 + d, v0 + d],
      [u0, v0 + d],
    ];
    polygon(ctx, cellPts.map(toL), { fill: p.accent, alpha: 0.3, stroke: p.accent, width: 2.6 });
    const cL = toL([u0, v0]);
    if (Math.abs(L.px(u0 + d) - L.px(u0)) < 8) ring(ctx, cL[0], cL[1], 11, p.accent);
    dot(ctx, cL[0], cL[1], 5.4, p.ink, p.paper);
    ctx.restore();

    // right: the image of the window and of the grid, the image of the cell and the linear parallelogram
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.box.x, R.box.y, R.box.w, R.box.h);
    ctx.clip();
    polygon(ctx, windowImage(s.f, 160).map(toR), { fill: p.deltaBand, alpha: 1, stroke: p.delta, width: 1.6 });
    for (const g of lines) polyline(ctx, g.xy.map(toR), withAlpha(p.ink, 0.3), 1);
    const imgW = cellImage(s.f, u0, v0, d, d, 64);
    const img = imgW.map(toR);
    const par = linearCell(s.f, u0, v0, d, d);
    const parS = par.map(toR);
    polygon(ctx, img, { fill: p.accent, alpha: 0.3, stroke: p.accent, width: 2.6 });
    polygon(ctx, parS, { stroke: p.accent, width: 1.8, dash: [6, 4] });
    const cR = toR(m.map(u0, v0));
    dot(ctx, cR[0], cR[1], 4.6, p.ink, p.paper);
    ctx.restore();

    // the magnifier: the image cell and its parallelogram enlarged, in the panel corner farthest from them
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const q of [...imgW, ...par]) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
    }
    const unit = R.box.w / (R.x.max - R.x.min);
    const ext = Math.max(x1 - x0, y1 - y0, 1e-9);
    const size = Math.min(150, 0.38 * Math.min(R.box.w, R.box.h));
    const zRaw = (0.72 * size) / (ext * unit);
    if (zRaw >= 2 && Number.isFinite(zRaw)) {
      const zoom = Number(zRaw.toPrecision(2));
      const k = zoom * unit;
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;
      const sx = R.px(mx);
      const sy = R.py(my);
      if (ext * unit < 8) ring(ctx, sx, sy, 11, p.accent);
      const corners: [number, number][] = [
        [R.box.x + 6, R.box.y + 6],
        [R.box.x + R.box.w - size - 6, R.box.y + 6],
        [R.box.x + 6, R.box.y + R.box.h - size - 6],
        [R.box.x + R.box.w - size - 6, R.box.y + R.box.h - size - 6],
      ];
      let best = corners[0];
      let bestD = -1;
      for (const c of corners) {
        const dd = Math.hypot(c[0] + size / 2 - sx, c[1] + size / 2 - sy);
        if (dd > bestD) {
          bestD = dd;
          best = c;
        }
      }
      const [ix, iy] = best;
      const icx = ix + size / 2;
      const icy = iy + size / 2;
      line(ctx, sx, sy, clamp(sx, ix, ix + size), clamp(sy, iy, iy + size), withAlpha(p.ink2, 0.7), 1, [3, 3]);
      ctx.save();
      ctx.fillStyle = withAlpha(p.paper, 0.95);
      ctx.strokeStyle = p.rule;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.rect(ix, iy, size, size);
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      const toZ = (q: Pt): [number, number] => [icx + (q[0] - mx) * k, icy - (q[1] - my) * k];
      polygon(ctx, imgW.map(toZ), { fill: p.accent, alpha: 0.3, stroke: p.accent, width: 2.4 });
      polygon(ctx, par.map(toZ), { stroke: p.accent, width: 1.8, dash: [6, 4] });
      const cz = toZ(m.map(u0, v0));
      dot(ctx, cz[0], cz[1], 4.2, p.ink, p.paper);
      ctx.restore();
      haloText(ctx, p, `הגדלה ×${zoom}`, ix + size - 6, iy + size - 10, { font: `600 11px ${p.fontUi}`, color: p.ink2, align: 'right', dir: 'rtl' });
    }
  };

  const drawSphere = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }, hits: Hit) => {
    const s = s0;
    // two panels: the whole scene (left / top) and the cell enlarged with its labelled edges (right / bottom)
    const wide = view.w >= 520;
    const main: Box = wide ? { x: 4, y: 4, w: Math.max(1, view.w / 2 - 8), h: Math.max(1, view.h - 8) } : { x: 4, y: 4, w: Math.max(1, view.w - 8), h: Math.max(1, view.h / 2 - 8) };
    const zoomBox: Box = wide ? { x: view.w / 2 + 4, y: 4, w: Math.max(1, view.w / 2 - 8), h: Math.max(1, view.h - 8) } : { x: 4, y: view.h / 2 + 4, w: Math.max(1, view.w - 8), h: Math.max(1, view.h / 2 - 8) };
    hits.three = { x: 0, y: 0, w: view.w, h: view.h };
    const cam = camera(s.az, s.el);
    const R3 = sphViewRadius(s.r, s.ds);
    const sMain = (0.48 * Math.min(main.w, main.h)) / R3;
    const fr = makeProjector(cam, { cx: main.x + main.w / 2, cy: main.y + main.h / 2, scale: sMain });
    const xy = (q: Vec3): [number, number] => {
      const r = fr(q);
      return [r[0], r[1]];
    };
    const depth: [number, number] = [-R3, R3];
    const th = s.theta * DEG;
    const ph = s.phi * DEG;
    const faces = sphCellFaces(s.r, th, ph, s.ds);
    const E = sphCellEdges(s.r, th, ph, s.ds);
    const C = sph(s.r, th, ph);
    const mid = sph(s.r + s.ds / 2, th + s.ds / 2, ph + s.ds / 2);

    // ---- the whole scene: axes, the sphere r = r₀ (faint), the segment to the corner, the cell
    ctx.save();
    ctx.beginPath();
    ctx.rect(main.x, main.y, main.w, main.h);
    ctx.clip();
    const A = 0.94 * R3;
    for (const [to, name] of [[[A, 0, 0], 'x'], [[0, A, 0], 'y'], [[0, 0, A], 'z']] as [Vec3, string][]) {
      const [ox, oy] = xy([0, 0, 0]);
      const [tx, ty] = xy(to);
      arrow(ctx, ox, oy, tx, ty, { color: p.ink2, width: 1.3, head: 7, alpha: 0.75 });
      const l = Math.hypot(tx - ox, ty - oy) || 1;
      haloText(ctx, p, name, tx + ((tx - ox) / l) * 10, ty + ((ty - oy) / l) * 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    }
    const runs: Vec3[][] = [];
    for (let i = 1; i < 8; i++) runs.push(Array.from({ length: 73 }, (_, k) => sph(s.r, (i * Math.PI) / 8, (TAU * k) / 72)));
    for (let j = 0; j < 12; j++) runs.push(Array.from({ length: 49 }, (_, k) => sph(s.r, (Math.PI * k) / 48, (TAU * j) / 12)));
    drawWire(ctx, runs, fr, depth, { color: p.curve, width: 1, alpha: 0.4, fade: 0.7 });
    const toCorner: Vec3[] = [[0, 0, 0], C];
    drawWire(ctx, [toCorner], fr, depth, { color: p.ink, width: 1.2, alpha: 0.7, fade: 0.3, dash: [4, 4] });
    for (const face of faces) fillPoly(ctx, face, fr, p.accent, 0.14);
    drawWire(ctx, E, fr, depth, { color: p.accent, width: 2.2, alpha: 1, fade: 0.35 });
    const [cx, cy] = xy(C);
    dot(ctx, cx, cy, 4.2, p.ink, p.paper);
    const [mx0, my0] = xy(mid);
    ring(ctx, mx0, my0, 16, withAlpha(p.ink2, 0.8), 1.2);
    ctx.restore();

    // ---- the cell enlarged (the same camera), a printed magnification from a 2-digit rounding
    let rad = 1e-9;
    for (const run of E) for (const q of run) rad = Math.max(rad, Math.hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]));
    const zoom = Number(((0.3 * Math.min(zoomBox.w, zoomBox.h)) / rad / sMain).toPrecision(2));
    const sZ = zoom * sMain;
    const pm = fr(mid);
    const zx = zoomBox.x + zoomBox.w / 2;
    const zy = zoomBox.y + zoomBox.h / 2;
    const fz = (q: Vec3): [number, number, number] => {
      const r = fr(q);
      return [zx + ((r[0] - pm[0]) / sMain) * sZ, zy + ((r[1] - pm[1]) / sMain) * sZ, r[2]];
    };
    const zdepth: [number, number] = [pm[2] - rad, pm[2] + rad];
    ctx.save();
    ctx.strokeStyle = p.rule;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(zoomBox.x + 0.5, zoomBox.y + 0.5, zoomBox.w - 1, zoomBox.h - 1);
    ctx.beginPath();
    ctx.rect(zoomBox.x, zoomBox.y, zoomBox.w, zoomBox.h);
    ctx.clip();
    for (const face of faces) fillPoly(ctx, face, fz, p.accent, 0.14);
    drawWire(ctx, E.slice(3), fz, zdepth, { color: p.accent, width: 2.2, alpha: 1, fade: 0.45 });
    drawWire(ctx, E.slice(0, 3), fz, zdepth, { color: p.accent, width: 4, alpha: 1, fade: 0.15 });
    const [zcx, zcy] = fz(C);
    dot(ctx, zcx, zcy, 5, p.ink, p.paper);
    // the three corner edges' labels: outward from the cell's centre, pushed further until they collide with nothing,
    // joined to their edge by a thin leader
    const names = ['Δr', 'rΔθ', 'r sin θ Δφ'];
    const font = `700 13px ${p.fontUi}`;
    ctx.font = font;
    const placed: Box[] = [{ x: zoomBox.x + zoomBox.w - 96, y: zoomBox.y + zoomBox.h - 24, w: 96, h: 24 }];
    const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    E.slice(0, 3).forEach((run, k) => {
      // the middle of the edge: the r-edge is a straight segment of two points, the others are sampled arcs
      const half: Vec3 = run.length === 2 ? [(run[0][0] + run[1][0]) / 2, (run[0][1] + run[1][1]) / 2, (run[0][2] + run[1][2]) / 2] : run[Math.floor(run.length / 2)];
      const [qx, qy] = fz(half);
      let ux = qx - zx;
      let uy = qy - zy;
      const l = Math.hypot(ux, uy);
      if (l < 1) {
        ux = 0;
        uy = -1;
      } else {
        ux /= l;
        uy /= l;
      }
      const w = ctx.measureText(names[k]).width + 10;
      const h = 18;
      let b: Box = { x: qx - w / 2, y: qy - h / 2, w, h };
      for (let t = 26; t <= 160; t += 6) {
        const bx = clamp(qx + ux * t - w / 2, zoomBox.x + 4, zoomBox.x + zoomBox.w - w - 4);
        const by = clamp(qy + uy * t - h / 2, zoomBox.y + 4, zoomBox.y + zoomBox.h - h - 4);
        b = { x: bx, y: by, w, h };
        if (!placed.some((o) => overlaps(o, b))) break;
      }
      placed.push(b);
      const lx = clamp(qx, b.x, b.x + b.w);
      const ly = clamp(qy, b.y, b.y + b.h);
      line(ctx, qx, qy, lx, ly, withAlpha(p.ink2, 0.85), 1);
      haloText(ctx, p, names[k], b.x + b.w / 2, b.y + b.h / 2, { font, color: p.ink });
    });
    ctx.restore();
    haloText(ctx, p, `הגדלה ×${zoom}`, zoomBox.x + zoomBox.w - 8, zoomBox.y + zoomBox.h - 12, { font: `600 11px ${p.fontUi}`, color: p.ink2, align: 'right', dir: 'rtl' });
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const hits: Hit = { uv: null, three: null };
    hit.current = hits;
    if (s0.mode === 'linear') drawLinear(ctx, p, view);
    else if (s0.mode === 'cell') drawCell(ctx, p, view, hits);
    else drawSphere(ctx, p, view, hits);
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
  const aspect = setup.mode === 'sphere' ? (narrow ? 0.62 : 1.55) : narrow ? 0.72 : 1.6;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if ('f' in patch && patch.f !== prev.f) wasNear.current = near1(next);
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
    // after the check: reaching r₀ ≤ 1 now counts for a later drag to r₀ ≥ 2
    if (near1(next)) wasNear.current = true;
  };

  const setLin = (k: keyof Lin, v: number) => {
    const nv = fixLin(roundTo(v, LIN_STEP));
    if (nv !== cur.current.lin[k]) apply({ lin: { ...cur.current.lin, [k]: nv } });
  };
  const setCorner = (q: Pt) => {
    const c = cur.current;
    const fc = fixCell(c.f, [roundTo(q[0], CELL_STEP), roundTo(q[1], CELL_STEP)], c.dc);
    if (fc.corner[0] !== c.cell[0] || fc.corner[1] !== c.cell[1]) apply({ cell: fc.corner });
  };
  const setDc = (v: number) => {
    const c = cur.current;
    const fc = fixCell(c.f, c.cell, snapD(v));
    if (fc.d === c.dc) return;
    // a larger cell near the window's edge pushes the corner back inside; only then is `cell` part of the change
    const moved = fc.corner[0] !== c.cell[0] || fc.corner[1] !== c.cell[1];
    apply(moved ? { dc: fc.d, cell: fc.corner } : { dc: fc.d });
  };
  const setMap = (id: MapId) => {
    const c = cur.current;
    if (id === c.f) return;
    const fc = fixCell(id, MP[id].cell0, c.dc);
    apply({ f: id, cell: fc.corner, dc: fc.d });
  };
  const setDs = (v: number) => {
    const c = cur.current;
    const nd = fixDs(roundTo(v, 0.01));
    if (nd === c.ds) return;
    apply({ ds: nd, theta: fixTheta(c.theta, nd) });
  };
  const setTheta = (v: number) => {
    const nv = fixTheta(Math.round(v), cur.current.ds);
    if (nv !== cur.current.theta) apply({ theta: nv });
  };
  const setView = (az: number, el: number) => {
    const naz = wrap360(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };

  /* ---------------------------------------------------------------- pointer */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const onPointerDown = (e: PointerEvent) => {
    const h = hit.current;
    const c = cur.current;
    if (c.mode === 'sphere') {
      drag.current = { kind: 'rot', x: e.clientX, y: e.clientY, off: [0, 0] };
    } else if (c.mode === 'cell' && h.uv && inBox(h.uv.box, e.offsetX, e.offsetY)) {
      const w = worldOf(h.uv, e);
      const pl = h.uv;
      const inside = w[0] >= c.cell[0] && w[0] <= c.cell[0] + c.dc && w[1] >= c.cell[1] && w[1] <= c.cell[1] + c.dc;
      const nearCorner = Math.hypot(e.offsetX - pl.px(c.cell[0]), e.offsetY - pl.py(c.cell[1])) <= GRAB;
      const off: Pt = inside && !nearCorner ? [w[0] - c.cell[0], w[1] - c.cell[1]] : [0, 0];
      drag.current = { kind: 'corner', x: e.clientX, y: e.clientY, off };
      if (!inside && !nearCorner) setCorner(w);
    } else return;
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
    } else if (hit.current.uv) {
      const w = worldOf(hit.current.uv, e);
      setCorner([w[0] - d.off[0], w[1] - d.off[1]]);
    }
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    if (c.mode === 'cell') {
      const st = e.shiftKey ? 5 * CELL_STEP : CELL_STEP;
      if (k === 'ArrowLeft') setCorner([c.cell[0] - st, c.cell[1]]);
      else if (k === 'ArrowRight') setCorner([c.cell[0] + st, c.cell[1]]);
      else if (k === 'ArrowUp') setCorner([c.cell[0], c.cell[1] + st]);
      else if (k === 'ArrowDown') setCorner([c.cell[0], c.cell[1] - st]);
      else return;
    } else if (c.mode === 'sphere' && (k === 'ArrowLeft' || k === 'ArrowRight')) setView(c.az + (k === 'ArrowLeft' ? -5 : 5), c.el);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  const Mat = (q: { cells: readonly [string, string, string, string] }) => (
    <span class="jl-mat" dir="ltr">
      {q.cells.map((t, i) => (
        <span key={i}>{t}</span>
      ))}
    </span>
  );

  function describe(s: Setup): string {
    if (s.mode === 'linear') return `det J = ${fmt(linDet(s.lin), 4)}: ${ORIENT_HE[orientation(s.lin)]}.`;
    if (s.mode === 'cell') {
      const m = MP[s.f];
      return `${m.uName}₀ = ${coord(s.cell[0])}, ${m.vName}₀ = ${coord(s.cell[1])}, Δ = ${coord(s.dc)}: det J = ${fmt(jacDet(s.f, s.cell[0], s.cell[1]), 4)}.`;
    }
    const c = sphCell(s.r, s.theta * DEG, s.ds);
    return `r₀ = ${coord(s.r)}, θ₀ = ${s.theta}°, Δ = ${coord(s.ds)}: היחס ${fmt(c.ratio, 4)}.`;
  }

  const m = MP[setup.f];
  const label =
    setup.mode === 'linear'
      ? `איור חי: משמאל ריבוע היחידה במישור u, v עם דגל בצורת L ושני וקטורי הבסיס; מימין התמונה שלו בהעתקה הלינארית עם המקדמים ${minus(`a = ${setup.lin.a}, b = ${setup.lin.b}, c = ${setup.lin.c}, d = ${setup.lin.d}`)}: המקבילית הנפרשת על ידי העמודות של J, הדגל המועתק וריבוע היחידה המקווקו להשוואה. שני המישורים בקנה מידה שווה בשני הצירים.`
      : setup.mode === 'cell'
        ? `איור חי: משמאל התחום במישור ${m.uName}, ${m.vName} עם קווי רשת ותא קטן הניתן לגרירה; מימין התמונה שלו בהעתקה ${m.text}: התמונה של התחום ושל קווי הרשת, התמונה המדויקת של התא והמקבילית המקווקוות של הקירוב הלינארי בפינת התא, ובתא קטן גם זכוכית מגדלת. שטח התמונה מחושב נומרית.`
        : `איור חי: תא כדורי בין r₀ ל-r₀ + Δ, בין θ₀ ל-θ₀ + Δ ובין φ₀ ל-φ₀ + Δ, מצויר כקופסה מעוקלת במבט תלת-ממדי: בלוח אחד התא על רקע הכדור r = r₀ והצירים, ובלוח השני התא בהגדלה עם שלוש הצלעות בפינה Δr, rΔθ ו-r sin θ Δφ.`;

  let readout: ComponentChildren;
  if (setup.mode === 'linear') {
    const { a, b, c, d } = setup.lin;
    const D = linDet(setup.lin);
    const o = orientation(setup.lin);
    const n = (x: number) => minus(String(x));
    const par = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
    readout = (
      <>
        <span class="q" data-readout="jac">
          <M>
            J = <Mat cells={[n(a), n(b), n(c), n(d)]} />
          </M>
        </span>
        <span class="q" data-readout="det">
          <M>
            det J = ad − bc = {par(a)}·{par(d)} − {par(b)}·{par(c)} = <b>{n(D)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="area">
          השטח של התמונה של ריבוע היחידה: <M>|det J| = <b>{n(Math.abs(D))}</b></M>
        </span>
        <span class="rtl-row" data-readout="orient">
          <b>{ORIENT_HE[o]}</b>
          {o === 'keep' ? ': הדגל רק מסתובב ונמתח' : o === 'flip' ? ': הדגל הוא תמונת ראי' : ''}
        </span>
      </>
    );
  } else if (setup.mode === 'cell') {
    const [u0, v0] = setup.cell;
    const d = setup.dc;
    const J = jac(setup.f, u0, v0);
    const D = jacDet(setup.f, u0, v0);
    const area = cellArea(setup.f, u0, v0, d, d, 64);
    const un = m.uName;
    const vn = m.vName;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>(x, y) = {m.text}</M>
        </span>
        <span class="q" data-readout="corner">
          <M>
            ({un}₀, {vn}₀) = (<b>{coord(u0)}</b>, <b>{coord(v0)}</b>), Δ{un} = Δ{vn} = <b>{coord(d)}</b>
          </M>
        </span>
        <span class="q" data-readout="jgen">
          <M>
            J = <Mat cells={[m.xu.text, m.xv.text, m.yu.text, m.yv.text]} />
          </M>
        </span>
        <span class="q" data-readout="jac">
          <M>
            J({coord(u0)}, {coord(v0)}) ≈ <Mat cells={[coord(J[0][0]), coord(J[0][1]), coord(J[1][0]), coord(J[1][1])]} />
          </M>
        </span>
        <span class="q" data-readout="det">
          <M>
            ∂(x, y)/∂({un}, {vn}) = {Number.isFinite(Number(m.det.text)) ? '' : `${m.det.text} = `}
            <b>{fmt(D, 4)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="area">
          שטח התמונה של התא: <M><b>{fmt(area, 4)}</b></M> (חישוב נומרי)
        </span>
        <span class="rtl-row" data-readout="ratio">
          היחס בין שטח התמונה לבין <M>Δ{un}·Δ{vn}</M>: <M><b>{fmt(area / (d * d), 4)}</b></M> (חישוב נומרי); בפינה <M>|det J| = <b>{fmt(Math.abs(D), 4)}</b></M>
        </span>
      </>
    );
  } else {
    const c = sphCell(setup.r, setup.theta * DEG, setup.ds);
    readout = (
      <>
        <span class="q" data-readout="edges">
          <M>
            Δr = <b>{fmt(c.edges[0], 4)}</b>, rΔθ = <b>{fmt(c.edges[1], 4)}</b>, r sin θ Δφ = <b>{fmt(c.edges[2], 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="product">
          <M>
            r² sin θ Δr Δθ Δφ = <b>{fmt(c.product, 4)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="volume">
          הנפח המדויק: <M>(r₁³ − r₀³)/3 · (cos θ₀ − cos θ₁) · Δφ = <b>{fmt(c.volume, 4)}</b></M>
        </span>
        <span class="rtl-row" data-readout="ratio">
          מכפלת הצלעות חלקי הנפח: <M><b>{fmt(c.ratio, 4)}</b></M>
        </span>
      </>
    );
  }

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'sphere' ? 'grab' : setup.mode === 'cell' ? 'crosshair' : 'default'}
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
              {modes.map((md) => (
                <Toggle key={md} label={MODE_LABEL[md]} on={setup.mode === md} onChange={() => apply({ mode: md })} />
              ))}
            </div>
          )}
          {setup.mode === 'linear' &&
            (['a', 'b', 'c', 'd'] as const).map((k) => (
              <div class="jl-ctl" data-control={k} key={k}>
                <Slider label={`המקדם ${k}`} value={setup.lin[k]} min={LIN_MIN} max={LIN_MAX} step={LIN_STEP} format={(v) => minus(String(v))} onChange={(v) => setLin(k, v)} />
              </div>
            ))}
          {setup.mode === 'cell' && (
            <>
              <label class="jl-select" data-control="preset">
                <span class="jl-lab">ההעתקה</span>
                <select
                  dir="ltr"
                  value={setup.f}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isMapId(id) && id !== cur.current.f) {
                      setMap(id);
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {MAP_IDS.map((id) => (
                    <option key={id} value={id}>
                      {`(x, y) = ${MP[id].text}`}
                    </option>
                  ))}
                </select>
              </label>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="קווי הרשת" on={setup.grid} swatch="var(--ink-2)" onChange={(on) => apply({ grid: on })} />
              </div>
              <div class="jl-ctl" data-control="d">
                <Slider label="צלע התא Δ" value={Math.log10(setup.dc)} min={Math.log10(D_MIN)} max={Math.log10(D_MAX)} step={0.01} format={(v) => coord(snapD(10 ** v))} onChange={(v) => setDc(10 ** v)} />
              </div>
            </>
          )}
          {setup.mode === 'sphere' && (
            <>
              <div class="jl-ctl" data-control="r">
                <Slider label="הרדיוס r₀" value={setup.r} min={SPH_R_MIN} max={SPH_R_MAX} step={0.05} format={(v) => coord(v)} onChange={(v) => { const nv = fixR(roundTo(v, 0.05)); if (nv !== cur.current.r) apply({ r: nv }); }} />
              </div>
              <div class="jl-ctl" data-control="theta">
                <Slider label="הזווית θ₀" value={setup.theta} min={SPH_TH_MIN} max={thetaMax(setup.ds)} step={1} format={(v) => `${Math.round(v)}°`} onChange={setTheta} />
              </div>
              <div class="jl-ctl" data-control="phi">
                <Slider label="הזווית φ₀" value={setup.phi} min={0} max={SPH_PH_MAX} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => { const nv = fixPhi(Math.round(v)); if (nv !== cur.current.phi) apply({ phi: nv }); }} />
              </div>
              <div class="jl-ctl" data-control="d">
                <Slider label="הצלע Δ" value={setup.ds} min={SPH_D_MIN} max={SPH_D_MAX} step={0.01} format={(v) => coord(v)} onChange={setDs} />
              </div>
              <div class="jl-ctl" data-control="az">
                <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(v, cur.current.el)} />
              </div>
              <div class="jl-ctl" data-control="el">
                <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(cur.current.az, v)} />
              </div>
            </>
          )}
        </>
      }
    />
  );
}
