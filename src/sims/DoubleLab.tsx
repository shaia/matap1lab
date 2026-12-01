/**
 * DoubleLab (chapter 12.1–12.2, double integrals): three modes. Maths: src/math/doubleint.ts, whose STORED closed forms
 * give every value a readout calls exact (∬_R f dA, the slice areas A(x) = ∫ f dy and A(y) = ∫ f dx, a region's limits and
 * area); a Riemann sum and the volume swept so far (∫ A up to s, Simpson) are numerical and labelled "חישוב נומרי". The
 * tex of every formula is rendered by KaTeX at build time in DoubleLab.astro (strict: a broken formula fails the build) and
 * handed to the island as `texHtml`; without it (a test render) the readout falls back to plain text.
 * TWO PANELS (riemann, slice), each its own canvas in a `minmax(0, 1fr)` grid: side by side on desktop, stacked on a phone
 * (≤ 640 px, the left panel on top); region has ONE plane panel. Plane panels (the top view of R, the region D) are math
 * space: LTR, x to the right, y up, EQUAL scales on both axes. The A(s) panel is a graph of a function of s (not a view of
 * the plane): its two axes have their own scales. 3D panels are axonometric (src/sims/core/axo.ts; the graph of f is a
 * wireframe of sections, src/sims/core/graph3d.ts, no three.js); the z-axis is drawn at the preset's display factor
 * (DR[f].zScale: plane, tilt ½, dome ¼, trig 2) and ticked with TRUE values, so heights are read from the ticks; drag turns
 * the view (azimuth, and elevation within 5 … 80°).
 * Colour and shape code (never colour alone): the graph of f = `--curve` wireframe, faint, fading with depth; a cell / box
 * with f(sample) > 0 = `--pos` translucent fill with a SOLID edge, f(sample) < 0 = `--neg` translucent fill with a DASHED
 * edge (f = 0: no fill); the sample points = ink dots; the current slice / strip = accent, bold (a slice's top edge is solid
 * where f ≥ 0 and dashed where f < 0); the strip's two ends (the inner limits) = `--limit` filled dots labelled (LTR) by
 * their formulas "y = g₁(x)", "y = g₂(x)" (or "x = h₁(y)", "x = h₂(y)"); the region D = `--delta-band` fill with a `--delta`
 * boundary; a breakpoint of a two-piece description = an ink dashed line; the bounding rectangle (`box`) = `--neg` dashed;
 * the area under A up to s = `--pos` translucent where A > 0 and `--neg` translucent with a dashed edge where A < 0.
 *
 * mode 'riemann' (button "סכום רימן", lesson 12.1): left ([data-panel="top"]), the top view of R with the n × n grid, each
 *     cell shaded by the sign of f at its sample point, the sample points as dots; right ([data-panel="space"]), 3D: the
 *     graph's wireframe over R and the n × n boxes of height f(sample) on the cells (translucent, sign coded; for n > 12 the
 *     boxes without their side edges). Slider n (1 … 20), select "נקודת הדגימה" (פינה שמאלית תחתונה / פינה ימנית עליונה /
 *     אמצע). Readout: f and R, the number of boxes, ΔA, the Riemann sum (numerical), and with showValue the exact ∬ and
 *     |sum − value|.
 * mode 'slice' (button "פרוסות", lesson 12.1): left ([data-panel="space"]), 3D: the solid under the graph over R, the slice
 *     at x = s (order 'x') or y = s (order 'y') filled accent, its top edge bold; right ([data-panel="graph"]), the graph of
 *     s ↦ A(s) over [a, b] (or [c, d]) with the area under it up to s shaded and the point (s, A(s)). Toggles "פרוסות לפי x"
 *     / "פרוסות לפי y". Readout: A(s) as the inner integral = its stored closed form, s and A(s) (from the closed form),
 *     ∫ A up to s (numerical), and with showValue the total ∬ (the same in both orders).
 * mode 'region' (button "רצועות בתחום", lesson 12.2): one plane panel ([data-panel="plane"]): D, the strip at x = s
 *     (vertical, order 'x') or y = s (horizontal, order 'y') with its two ends labelled; where the order's description has
 *     two pieces, the breakpoint dashed (the strip's formulas change across it); with box the bounding rectangle dashed and
 *     the rectangle's integral in the readout. Toggles "רצועות אנכיות" / "רצועות אופקיות", "המלבן החוסם", "השטח".
 *     Readout: the iterated integral of 1 over D in the current order (its limits), the strip at s (formulas and numbers,
 *     its length), with box the rectangle's integral, with showValue the exact area.
 *
 * Props (defaults): id (required); mode ('riemann'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f: a DR id (plane, dome, tilt, trig; riemann and slice, default 'dome') or a DG id (triangle, parab, lens, ey2,
 * tent, notes79; region, default 'parab'): the figure keeps one of each, and `f` sets the one of its registry. n (4; 1 … 20),
 * sample ('ll' | 'ur' | 'mid'; 'mid'), showValue (false), order ('x' | 'y'; 'x'; shared by slice and region), s (1; the
 * slice's or strip's position, clamped into the current range: [a, b] or [c, d] of R in slice, the outer range of D's
 * description in region), box (false), az (35), el (30; 5 … 80).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), as is `mode`; a key left out keeps its value. Values from props
 * and steps are clamped (n rounded to an integer, s into its range) but never snapped to the learner's grids; a new preset or
 * order (by a step or by the learner) clamps s into the new range. Only the learner's own input is snapped: s to the
 * preset's step (0.05; π/60 for trig; 0.025 for lens and ey2), the view to 0.1°. A step and the reset button ("איפוס") end
 * any drag. A state set by a step never ticks a task, and a state that already had a task's property when a step or reset
 * made it must be left and found again. The learner picks the preset from the select "הפונקציה" (riemann, slice) or "התחום"
 * (region).
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or toggle):
 *   riemann: ri-refine (n ≥ 12),
 *            ri-sample (the learner changes the sample point, n unchanged, and the sum changes; NB on trig the two corners
 *              give the same sum, so the change must involve 'mid'),
 *            ri-sign (preset tilt: the learner's turns of the 3D view add up to ≥ 30°, azimuth and elevation together, since
 *              the last step / reset / preset change)
 *   slice:   sl-sweep (the s values the learner has visited since the last step / reset / preset / order change, the
 *              starting s included, span ≥ ¾ of the range),
 *            sl-order (the learner switches the order, then the visited s values span ≥ ½ of the new range)
 *   region:  rg-sweep (as sl-sweep, for the strip: span ≥ ¾ of the outer range),
 *            rg-swap (the learner switches the order),
 *            rg-pieces (preset tent or notes79, in the order whose description has two pieces (tent: 'x', notes79: 'y'):
 *              the learner's s has been strictly on both sides of the breakpoint (1 for both) since the last step / reset /
 *              preset / order change; the starting side counts as visited, s exactly on the breakpoint is on neither side)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "סכום רימן", "פרוסות", "רצועות בתחום"; slice: "פרוסות לפי x", "פרוסות לפי
 *     y"; region: "רצועות אנכיות", "רצועות אופקיות", "המלבן החוסם", "השטח"; riemann and slice: "הערך המדויק" (showValue);
 *     "איפוס" (reset) and "מסך מלא"
 *   [data-control="preset"] select    the preset (option values: the DR ids in riemann / slice, the DG ids in region)
 *   [data-control="sample"] select    riemann: the sample point (option values ll, ur, mid)
 *   [data-control="n"] input          riemann: n (1 … 20, step 1)
 *   [data-control="s"] input          slice, region: s (the current range, the preset's step)
 *   [data-control="az"] input, [data-control="el"] input
 *                                     riemann, slice: the 3D view (0 … 359; 5 … 80)
 *   [data-panel="top"] canvas         riemann: the top view of R (no interaction)
 *   [data-panel="space"] canvas       riemann, slice: the 3D view. A drag turns it (in slice, a drag that starts on the
 *                                     slice moves s instead); ←/→ turn the azimuth by 5°, ↑/↓ the elevation by 5°
 *   [data-panel="graph"] canvas       slice: the graph of A; a drag moves s; ←/→ move s by one step (shift: 5 steps)
 *   [data-panel="plane"] canvas       region: a drag moves the strip; ←/→ (and ↓/↑) move s by one step (shift: 5 steps)
 *   [data-readout=…]                  riemann: fn, boxes, dA, sum; with showValue value, err
 *                                     slice: fn, slice (A(s) as the inner integral = its closed form), at (s and A(s)),
 *                                     cum (∫ A up to s, numerical); with showValue value
 *                                     region: iter (the iterated integral), strip (the strip at s: formulas, numbers,
 *                                     length, and the piece when there are two); with box box; with showValue area
 *   To tick a task from Playwright: ri-refine — fill [data-control="n"] with 12; ri-sample — select another option in
 *   [data-control="sample"] (e.g. 'll' from the default 'mid'); ri-sign — select 'tilt' in [data-control="preset"], then
 *   focus [data-panel="space"] and press ArrowRight 6 times (or fill [data-control="az"] with a value ≥ 30° away);
 *   sl-sweep — focus [data-panel="graph"] and press Shift+ArrowRight / Shift+ArrowLeft until s has crossed ¾ of the range
 *   (dome, default s = 1: Shift+ArrowLeft 4 times, then Shift+ArrowRight 8 times; or fill [data-control="s"] with 0, then
 *   with 2); sl-order — click "פרוסות לפי y", then fill [data-control="s"] with 0 and then with the range's end;
 *   rg-sweep — the same on [data-panel="plane"] / [data-control="s"]; rg-swap — click "רצועות אופקיות"; rg-pieces —
 *   select 'tent', fill [data-control="s"] with 0.5, then with 1.5.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  DG,
  DG_IDS,
  DR,
  DR_IDS,
  N_MAX,
  N_MIN,
  boxArea,
  boxText,
  boundaryPoints,
  breakpoints,
  cellArea,
  cellValues,
  isRectId,
  isRegionId,
  isSample,
  iteratedText,
  regionAt,
  regionRange,
  riemann,
  sliceArea,
  sliceRange,
  twoPieceOrder,
  type Order,
  type RectId,
  type RegionId,
  type Sample,
} from '~/math/doubleint';
import { simpson } from '~/math/multivar';
import type { Vec3 } from '~/math/vec';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { arrow, withAlpha } from './core/ink';
import { drawWire, fillPoly, graphWire } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './DoubleLab.css';

export type DoubleMode = 'riemann' | 'slice' | 'region';

export interface DoubleLabProps {
  id: string;
  mode?: DoubleMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: DoubleMode[];
  /** a DR id (riemann, slice) or a DG id (region) */
  f?: string;
  n?: number;
  sample?: Sample;
  showValue?: boolean;
  order?: Order;
  s?: number;
  box?: boolean;
  az?: number;
  el?: number;
  tasks?: string[];
  /** set by DoubleLab.astro: the KaTeX of every formula, by the keys of doubleTex() */
  texHtml?: Record<string, string>;
}

interface Setup {
  mode: DoubleMode;
  fr: RectId;
  fg: RegionId;
  n: number;
  sample: Sample;
  showValue: boolean;
  order: Order;
  s: number;
  box: boolean;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ri-refine': `הגדילו את ${ltr('n')} עד 12 לפחות. מה קורה להפרש בין סכום רימן לבין הנפח מתחת לגרף, ולמה התיבות נצמדות לגרף?`,
  'ri-sample': `בחרו נקודת דגימה אחרת בלי לשנות את ${ltr('n')}. איך השתנה הסכום, ואיזו בחירה נותנת סכום קרוב יותר לנפח?`,
  'ri-sign': `בחרו את ${ltr('f = x − y')} וסובבו את המבט התלת-ממדי ב-30° לפחות. אילו תיבות יורדות מתחת למישור ${ltr('xy')}, ואיך הן נספרות בסכום?`,
  'sl-sweep': `הזיזו את הפרוסה לאורך שלושה רבעים לפחות מהמלבן. איך משתנה השטח ${ltr('A(s)')} של הפרוסה, ומה מייצג השטח המוצלל מתחת לגרף שלו?`,
  'sl-order': 'החליפו את כיוון הפרוסות והזיזו את הפרוסה שוב לאורך חצי מהמלבן לפחות. האם הנפח הכולל השתנה?',
  'rg-sweep': 'הזיזו את הרצועה לאורך שלושה רבעים לפחות מהתחום. אילו גבולות של האינטגרל קבועים, ואילו משתנים עם הרצועה?',
  'rg-swap': 'החליפו בין רצועות אנכיות לרצועות אופקיות. איך השתנו הגבולות של האינטגרל הנשנה, ומה נשאר אותו דבר?',
  'rg-pieces': 'בחרו תחום שהתיאור שלו בכיוון אחד דורש שני חלקים, והזיזו את הרצועה מצד אחד של הקו המקווקו לצד השני. איזו נוסחה של קצה הרצועה מתחלפת?',
};

const MODE_LABEL: Record<DoubleMode, string> = { riemann: 'סכום רימן', slice: 'פרוסות', region: 'רצועות בתחום' };
const SAMPLE_LABEL: Record<Sample, string> = { ll: 'פינה שמאלית תחתונה', ur: 'פינה ימנית עליונה', mid: 'אמצע' };
const SAMPLE_IDS: Sample[] = ['ll', 'ur', 'mid'];

const DEFAULT_AZ = 35;
const DEFAULT_EL = 30;
const EL_MIN = 5;
const EL_MAX = 80;
const TURN_MIN = 30;
const TAU = 2 * Math.PI;
const PI = Math.PI;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const isOrder = (x: unknown): x is Order => x === 'x' || x === 'y';
const minus = (s: string) => s.replace(/-/g, '−');
const wrap360 = (a: number) => ((a % 360) + 360) % 360;
const angDiff = (a: number, b: number) => {
  const d = Math.abs(wrap360(a) - wrap360(b));
  return Math.min(d, 360 - d);
};
/** a number rounded to `d` decimals, trailing zeros trimmed, U+2212 for minus */
const dec = (x: number, d = 3) => {
  if (!Number.isFinite(x)) return '—';
  const r = Number(x.toFixed(d));
  return Math.abs(r) < 10 ** -d / 2 ? '0' : minus(String(r));
};
/** "=" when the rounding is exact, "≈" otherwise */
const eq = (x: number, d = 3) => (Math.abs(Number(x.toFixed(d)) - x) < 1e-12 ? '=' : '≈');
/** an end of R: π for trig, else the number */
const endText = (v: number) => (Math.abs(v - PI) < 1e-12 ? 'π' : dec(v));
const fixN = (v: number) => clamp(Math.round(v), N_MIN, N_MAX);
const fixEl = (v: number) => clamp(v, EL_MIN, EL_MAX);

function rangeOf(s: Pick<Setup, 'mode' | 'fr' | 'fg' | 'order'>): [number, number] {
  return s.mode === 'region' ? regionRange(s.fg, s.order) : sliceRange(s.fr, s.order);
}
function stepOf(s: Pick<Setup, 'mode' | 'fr' | 'fg' | 'order'>): number {
  return s.mode === 'region' ? DG[s.fg].step : DR[s.fr].step[s.order];
}
/** s clamped into the range of the setup's mode (riemann keeps it) */
function fixS(st: Setup, v: number): number {
  if (st.mode === 'riemann') return v;
  const [lo, hi] = rangeOf(st);
  return clamp(v, lo, hi);
}
/** the learner's s: snapped to the step grid from the range's start, then clamped */
function snapS(st: Setup, v: number): number {
  const [lo, hi] = rangeOf(st);
  const h = stepOf(st);
  return clamp(Number((lo + Math.round((v - lo) / h) * h).toPrecision(12)), lo, hi);
}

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
function inPoly(pts: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** the panel's inner box (room for tick numbers and axis titles) */
const innerOf = (w: number, h: number): Box => ({ x: 48, y: 12, w: Math.max(1, w - 62), h: Math.max(1, h - 56) });

/** a plane panel: equal scales on both axes, the window centred in `box` */
function planePlot(box: Box, xr: readonly [number, number], yr: readonly [number, number], xl: string, yl: string, piTicks = false): Plot {
  const xs = xr[1] - xr[0];
  const ys = yr[1] - yr[0];
  const k = Math.min(box.w / xs, box.h / ys);
  // the longer side of the box shows more of the plane at the same scale
  const cx = (xr[0] + xr[1]) / 2;
  const cy = (yr[0] + yr[1]) / 2;
  const hw = box.w / k / 2;
  const hh = box.h / k / 2;
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  const tk = (lo: number, hi: number) => (piTicks ? [0, PI / 2, PI].filter((t) => t >= lo - 1e-9 && t <= hi + 1e-9) : niceTicks(lo, hi, 6));
  const pf = (v: number) => (piTicks ? (v === 0 ? '0' : Math.abs(v - PI) < 1e-9 ? 'π' : 'π/2') : format(v));
  return makePlot(box, { min: cx - hw, max: cx + hw, label: xl, ticks: tk(cx - hw, cx + hw), format: pf }, { min: cy - hh, max: cy + hh, label: yl, ticks: tk(cy - hh, cy + hh), format: pf });
}

interface Space {
  /** world → screen */
  P3: (v: Vec3) => [number, number, number];
  /** (x, y, true z) → the display point */
  W: (x: number, y: number, z: number) => Vec3;
  /** the slice's screen polygon (slice mode) */
  slice: [number, number][] | null;
  /** the radius of the scene (the depth range of the wire's fading) */
  Rv: number;
  /** the floor point of the slice at s = 0 and its screen velocity per unit of s */
  p0: [number, number];
  dP: [number, number];
}

interface Hits {
  space: Space | null;
  graph: Plot | null;
  plane: Plot | null;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function DoubleLab(props: DoubleLabProps) {
  const startMode: DoubleMode = props.mode ?? 'riemann';
  const modes: DoubleMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const st: Setup = {
      mode: startMode,
      fr: isRectId(props.f) ? props.f : 'dome',
      fg: isRegionId(props.f) ? props.f : 'parab',
      n: fixN(num(props.n) ?? 4),
      sample: isSample(props.sample) ? props.sample : 'mid',
      showValue: props.showValue ?? false,
      order: isOrder(props.order) ? props.order : 'x',
      s: num(props.s) ?? 1,
      box: props.box ?? false,
      az: wrap360(num(props.az) ?? DEFAULT_AZ),
      el: fixEl(num(props.el) ?? DEFAULT_EL),
    };
    st.s = fixS(st, st.s);
    return st;
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const mounted = useMounted();
  const root = useRef<HTMLDivElement>(null);
  const hits = useRef<Hits>({ space: null, graph: null, plane: null });
  const drag = useRef<{ kind: 'rot' | 's3' | 'graph' | 'plane'; x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** the learner's turns of the view since the last step / reset / preset change */
  const turned = useRef(0);
  /** the s values visited since the last step / reset / preset / order / mode change */
  const seen = useRef<[number, number]>([setup.s, setup.s]);
  /** the learner switched the slice order since the last step / reset / preset change */
  const flipped = useRef(false);
  /** the sides of the breakpoint the strip has been on */
  const sides = useRef<Set<number>>(new Set());

  const sideOf = (s: Setup): number => {
    const bp = breakpoints(s.fg, s.order)[0];
    if (bp === undefined) return 0;
    return s.s < bp - 1e-9 ? -1 : s.s > bp + 1e-9 ? 1 : 0;
  };
  const span = () => seen.current[1] - seen.current[0];
  const width = (s: Setup) => {
    const [lo, hi] = rangeOf(s);
    return hi - lo;
  };

  const RULES: Record<string, Rule> = {
    'ri-refine': { needs: ['n'], state: (s) => s.mode === 'riemann' && s.n >= 12 },
    'ri-sample': {
      needs: ['sample'],
      event: true,
      state: (s, p, prev) => s.mode === 'riemann' && p.sample !== undefined && p.sample !== prev.sample && s.n === prev.n && Math.abs(riemann(s.fr, s.n, s.sample) - riemann(prev.fr, prev.n, prev.sample)) > 1e-9,
    },
    'ri-sign': { needs: ['az', 'el'], event: true, state: (s) => s.mode === 'riemann' && s.fr === 'tilt' && turned.current >= TURN_MIN - 1e-9 },
    'sl-sweep': { needs: ['s'], event: true, state: (s) => s.mode === 'slice' && span() >= 0.75 * width(s) - 1e-9 },
    'sl-order': { needs: ['s'], event: true, state: (s) => s.mode === 'slice' && flipped.current && span() >= 0.5 * width(s) - 1e-9 },
    'rg-sweep': { needs: ['s'], event: true, state: (s) => s.mode === 'region' && span() >= 0.75 * width(s) - 1e-9 },
    'rg-swap': { needs: ['order'], event: true, state: (s, p, prev) => s.mode === 'region' && p.order !== undefined && p.order !== prev.order },
    'rg-pieces': {
      needs: ['s'],
      event: true,
      state: (s) => s.mode === 'region' && (s.fg === 'tent' || s.fg === 'notes79') && s.order === twoPieceOrder(s.fg) && sides.current.has(-1) && sides.current.has(1),
    },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  /** restart the visited-s trackers at the current state */
  const restartSweep = (s: Setup) => {
    seen.current = [s.s, s.s];
    const sd = sideOf(s);
    sides.current = new Set(sd ? [sd] : []);
  };
  const rebase = (s: Setup) => {
    turned.current = 0;
    flipped.current = false;
    restartSweep(s);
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as DoubleMode) ? (st.mode as DoubleMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isRectId(st.f)) next.fr = st.f;
        if (isRegionId(st.f)) next.fg = st.f;
        const sn = num(st.n);
        if (sn !== null) next.n = fixN(sn);
        if (isSample(st.sample)) next.sample = st.sample;
        next.showValue = bool(st.showValue) ?? prev.showValue;
        if (isOrder(st.order)) next.order = st.order;
        next.box = bool(st.box) ?? prev.box;
        const saz = num(st.az);
        if (saz !== null) next.az = wrap360(saz);
        const sel = num(st.el);
        if (sel !== null) next.el = fixEl(sel);
        next.s = fixS(next, num(st.s) ?? prev.s);
        drag.current = null;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const R = DR[s0.fr];
  const [ra, rb, rc, rd] = R.R;

  /* the wireframe of f over R: recomputed only when the preset changes */
  const zc = ((R.zRange[0] + R.zRange[1]) / 2) * R.zScale;
  const wire = useMemo(() => graphWire(R.f, { x0: ra, x1: rb, y0: rc, y1: rd, zMin: -1e9, zMax: 1e9 }, { lines: 11, samples: 48, zScale: R.zScale, zShift: zc }), [s0.fr]);
  /* the A(s) graph's samples and range */
  const graphData = useMemo(() => {
    const A = sliceArea(s0.fr, s0.order);
    const [lo, hi] = sliceRange(s0.fr, s0.order);
    const pts: [number, number][] = [];
    let mn = 0;
    let mx = 0;
    for (let k = 0; k <= 200; k++) {
      const t = lo + ((hi - lo) * k) / 200;
      const v = A.fn(t);
      pts.push([t, v]);
      mn = Math.min(mn, v);
      mx = Math.max(mx, v);
    }
    return { pts, mn, mx, lo, hi };
  }, [s0.fr, s0.order]);

  /* ---------------------------------------------------------------- drawing */
  const sceneOf = (w: number, h: number): Space => {
    const zs = R.zScale;
    const xc = (ra + rb) / 2;
    const yc = (rc + rd) / 2;
    const Rv = 0.5 * Math.hypot(rb - ra, rd - rc, (R.zRange[1] - R.zRange[0]) * zs) * 1.08;
    const scale = (0.44 * Math.min(w, h)) / Rv;
    const base = makeProjector(camera(s0.az, s0.el), { cx: w / 2, cy: h / 2 + 4, scale });
    const P3 = (v: Vec3) => base([v[0] - xc, v[1] - yc, v[2]]);
    const W = (x: number, y: number, z: number): Vec3 => [x, y, z * zs - zc];
    const other = s0.order === 'x' ? (rc + rd) / 2 : (ra + rb) / 2;
    const at = (t: number) => P3(s0.order === 'x' ? W(t, other, 0) : W(other, t, 0));
    const q0 = at(0);
    const q1 = at(1);
    return { P3, W, Rv, slice: null, p0: [q0[0], q0[1]], dP: [q1[0] - q0[0], q1[1] - q0[1]] };
  };

  const drawFrame3 = (ctx: CanvasRenderingContext2D, p: Palette, sp: Space) => {
    const { P3, W } = sp;
    const [z0, z1] = R.zRange;
    const xy = (v: Vec3): [number, number] => {
      const q = P3(v);
      return [q[0], q[1]];
    };
    // the floor rectangle R
    polygon(ctx, [W(ra, rc, 0), W(rb, rc, 0), W(rb, rd, 0), W(ra, rd, 0)].map(xy), { stroke: withAlpha(p.ink2, 0.8), width: 1.2 });
    // the axes from the origin (a corner of R for every preset), ticked with true values
    const O = xy(W(0, 0, 0));
    const ends: [Vec3, string][] = [
      [W(rb + 0.18 * (rb - ra), 0, 0), 'x'],
      [W(0, rd + 0.18 * (rd - rc), 0), 'y'],
      [W(0, 0, z1 + 0.22 * (z1 - z0)), 'z'],
    ];
    if (z0 < 0) {
      const lo = xy(W(0, 0, z0 - 0.1 * (z1 - z0)));
      line(ctx, O[0], O[1], lo[0], lo[1], withAlpha(p.ink2, 0.7), 1.2);
    }
    for (const [to, name] of ends) {
      const [tx, ty] = xy(to);
      arrow(ctx, O[0], O[1], tx, ty, { color: p.ink2, width: 1.3, head: 7, alpha: 0.8 });
      const l = Math.hypot(tx - O[0], ty - O[1]) || 1;
      haloText(ctx, p, name, tx + ((tx - O[0]) / l) * 10, ty + ((ty - O[1]) / l) * 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    }
    const tick = (v: Vec3, text: string, dx: number, dy: number) => {
      const [x, y] = xy(v);
      dot(ctx, x, y, 2.2, p.ink2, p.paper);
      haloText(ctx, p, text, x + dx, y + dy, { font: `600 11px ${p.fontUi}`, color: p.ink2 });
    };
    tick(W(rb, 0, 0), endText(rb), 0, 12);
    tick(W(0, rd, 0), endText(rd), 0, 12);
    tick(W(0, 0, z1), dec(z1), -14, 0);
    if (z0 < 0) tick(W(0, 0, z0), dec(z0), -14, 0);
  };

  const drawSpaceRiemann = (ctx: CanvasRenderingContext2D, p: Palette, w: number, h: number) => {
    const sp = sceneOf(w, h);
    hits.current.space = sp;
    const { P3, W } = sp;
    const cam = camera(s0.az, s0.el);
    const xy = (v: Vec3): [number, number] => {
      const q = P3(v);
      return [q[0], q[1]];
    };
    drawFrame3(ctx, p, sp);
    // the floor grid of the n × n cells
    for (let k = 1; k < s0.n; k++) {
      const x = ra + ((rb - ra) * k) / s0.n;
      const y = rc + ((rd - rc) * k) / s0.n;
      polyline(ctx, [xy(W(x, rc, 0)), xy(W(x, rd, 0))], withAlpha(p.ink2, 0.3), 1);
      polyline(ctx, [xy(W(ra, y, 0)), xy(W(rb, y, 0))], withAlpha(p.ink2, 0.3), 1);
    }
    // the boxes, far ones first
    const cells = cellValues(s0.fr, s0.n, s0.sample)
      .filter((q) => Math.abs(q.h) > 1e-12)
      .map((q) => ({ q, d: P3(W((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, q.h / 2))[2] }))
      .sort((A, B) => A.d - B.d);
    const t = cam.toward;
    const edges = s0.n <= 12;
    for (const { q } of cells) {
      const pos = q.h > 0;
      const col = pos ? p.pos : p.neg;
      const dash = pos ? [] : [4, 3];
      const cap: Vec3[] = [W(q.x0, q.y0, q.h), W(q.x1, q.y0, q.h), W(q.x1, q.y1, q.h), W(q.x0, q.y1, q.h)];
      const side = (a: [number, number], b: [number, number]): Vec3[] => [W(a[0], a[1], 0), W(b[0], b[1], 0), W(b[0], b[1], q.h), W(a[0], a[1], q.h)];
      const faces: [Vec3, Vec3[]][] = [
        [[-1, 0, 0], side([q.x0, q.y0], [q.x0, q.y1])],
        [[1, 0, 0], side([q.x1, q.y0], [q.x1, q.y1])],
        [[0, -1, 0], side([q.x0, q.y0], [q.x1, q.y0])],
        [[0, 1, 0], side([q.x0, q.y1], [q.x1, q.y1])],
      ];
      for (const [nrm, face] of faces) {
        if (nrm[0] * t[0] + nrm[1] * t[1] + nrm[2] * t[2] <= 0) continue;
        fillPoly(ctx, face, P3, col, 0.16);
        if (edges) polygon(ctx, face.map(xy), { stroke: withAlpha(col, 0.85), width: 1, dash });
      }
      fillPoly(ctx, cap, P3, col, 0.3);
      polygon(ctx, cap.map(xy), { stroke: col, width: edges ? 1.4 : 1, dash });
    }
    for (const wl of wire) drawWire(ctx, wl.runs, P3, [-sp.Rv, sp.Rv], { color: p.curve, width: 1, alpha: 0.45, fade: 0.5 });
  };

  const drawSpaceSlice = (ctx: CanvasRenderingContext2D, p: Palette, w: number, h: number) => {
    const sp = sceneOf(w, h);
    const { P3, W } = sp;
    const xy = (v: Vec3): [number, number] => {
      const q = P3(v);
      return [q[0], q[1]];
    };
    drawFrame3(ctx, p, sp);
    for (const wl of wire) drawWire(ctx, wl.runs, P3, [-sp.Rv, sp.Rv], { color: p.curve, width: 1.1, alpha: 0.7, fade: 0.55 });
    // the solid's vertical corner edges
    for (const [x, y] of [
      [ra, rc],
      [rb, rc],
      [rb, rd],
      [ra, rd],
    ] as const)
      polyline(ctx, [xy(W(x, y, 0)), xy(W(x, y, R.f(x, y)))], withAlpha(p.ink, 0.45), 1.1);
    // the slice at s
    const s = s0.s;
    const [lo, hi] = s0.order === 'x' ? [rc, rd] : [ra, rb];
    const pt = (t: number, z: number) => (s0.order === 'x' ? W(s, t, z) : W(t, s, z));
    const fz = (t: number) => (s0.order === 'x' ? R.f(s, t) : R.f(t, s));
    const N = 64;
    const top: { q: [number, number]; z: number }[] = [];
    for (let k = 0; k <= N; k++) {
      const t = lo + ((hi - lo) * k) / N;
      const z = fz(t);
      top.push({ q: xy(pt(t, z)), z });
    }
    const poly: [number, number][] = [xy(pt(lo, 0)), xy(pt(hi, 0)), ...top.slice().reverse().map((u) => u.q)];
    sp.slice = poly;
    polygon(ctx, poly, { fill: p.accent, alpha: 0.32 });
    polyline(ctx, [xy(pt(lo, 0)), xy(pt(hi, 0))], p.accent, 1.6);
    polyline(ctx, [xy(pt(lo, 0)), top[0].q], p.accent, 1.4);
    polyline(ctx, [xy(pt(hi, 0)), top[N].q], p.accent, 1.4);
    // the top edge: solid where f ≥ 0, dashed where f < 0
    let run: [number, number][] = [];
    let neg = top[0].z < 0;
    const flush = () => polyline(ctx, run, p.accent, 3.2, neg ? [6, 4] : []);
    for (const u of top) {
      const nNeg = u.z < -1e-12;
      if (nNeg !== neg && run.length) {
        run.push(u.q);
        flush();
        run = [u.q];
        neg = nNeg;
      } else run.push(u.q);
    }
    flush();
    hits.current.space = sp;
  };

  const drawTop = (ctx: CanvasRenderingContext2D, p: Palette, w: number, h: number) => {
    const pad = 0.06 * Math.max(rb - ra, rd - rc);
    const pl = planePlot(innerOf(w, h), [ra - pad, rb + pad], [rc - pad, rd + pad], 'x', 'y', s0.fr === 'trig');
    drawAxes(ctx, pl, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    const cells = cellValues(s0.fr, s0.n, s0.sample);
    for (const q of cells) {
      const pts: [number, number][] = [
        [pl.px(q.x0), pl.py(q.y0)],
        [pl.px(q.x1), pl.py(q.y0)],
        [pl.px(q.x1), pl.py(q.y1)],
        [pl.px(q.x0), pl.py(q.y1)],
      ];
      if (q.h > 1e-12) polygon(ctx, pts, { fill: p.pos, alpha: 0.26, stroke: withAlpha(p.pos, 0.9), width: 1.2 });
      else if (q.h < -1e-12) polygon(ctx, pts, { fill: p.neg, alpha: 0.26, stroke: withAlpha(p.neg, 0.9), width: 1.2, dash: [4, 3] });
      else polygon(ctx, pts, { stroke: withAlpha(p.ink2, 0.5), width: 1 });
    }
    polygon(
      ctx,
      [
        [pl.px(ra), pl.py(rc)],
        [pl.px(rb), pl.py(rc)],
        [pl.px(rb), pl.py(rd)],
        [pl.px(ra), pl.py(rd)],
      ],
      { stroke: p.ink, width: 1.8 },
    );
    const r = s0.n <= 8 ? 3.6 : s0.n <= 14 ? 2.8 : 2.2;
    for (const q of cells) dot(ctx, pl.px(q.xs), pl.py(q.ys), r, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, 'R', pl.px(rb) - 10, pl.py(rd) + 12, { font: `700 13px ${p.fontUi}`, color: p.ink });
  };

  const drawGraph = (ctx: CanvasRenderingContext2D, p: Palette, w: number, h: number) => {
    const { pts, mn, mx, lo, hi } = graphData;
    const padY = 0.1 * (mx - mn || 1);
    const box = innerOf(w, h);
    const v = s0.order;
    const trig = s0.fr === 'trig';
    const fmt = (t: number) => minus(String(Number(t.toFixed(2))));
    const pl = makePlot(
      box,
      { min: lo, max: hi, label: v, ticks: trig ? [0, PI / 2, PI] : niceTicks(lo, hi, 5), format: trig ? (t) => (t === 0 ? '0' : Math.abs(t - PI) < 1e-9 ? 'π' : 'π/2') : fmt },
      { min: mn - padY, max: mx + padY, label: `A(${v})`, ticks: niceTicks(mn - padY, mx + padY, 6), format: fmt },
    );
    hits.current.graph = pl;
    drawAxes(ctx, pl, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y - 2, pl.box.w, pl.box.h + 4);
    ctx.clip();
    // the zero line
    if (mn - padY < 0) line(ctx, pl.px(lo), pl.py(0), pl.px(hi), pl.py(0), withAlpha(p.ink2, 0.8), 1.2);
    // the area under A up to s, by sign
    const A = sliceArea(s0.fr, v);
    const s = s0.s;
    const upto: [number, number][] = [];
    for (let k = 0; k <= 120; k++) {
      const t = lo + ((s - lo) * k) / 120;
      upto.push([t, A.fn(t)]);
    }
    const band = (sgn: 1 | -1): [number, number][] => [[pl.px(lo), pl.py(0)], ...upto.map(([t, a]) => [pl.px(t), pl.py(sgn > 0 ? Math.max(a, 0) : Math.min(a, 0))] as [number, number]), [pl.px(s), pl.py(0)]];
    if (s > lo) {
      polygon(ctx, band(1), { fill: p.pos, alpha: 0.24 });
      if (upto.some(([, a]) => a < -1e-12)) polygon(ctx, band(-1), { fill: p.neg, alpha: 0.24, stroke: p.neg, width: 1.2, dash: [4, 3] });
    }
    polyline(
      ctx,
      pts.map(([t, a]) => [pl.px(t), pl.py(a)]),
      p.curve,
      2.2,
    );
    const As = A.fn(s);
    line(ctx, pl.px(s), pl.py(0), pl.px(s), pl.py(As), p.accent, 3);
    dot(ctx, pl.px(s), pl.py(As), 5.4, p.accent, p.paper);
    ctx.restore();
  };

  const drawRegion = (ctx: CanvasRenderingContext2D, p: Palette, w: number, h: number) => {
    const G = DG[s0.fg];
    const [a, b, c, d] = G.box;
    const S = Math.max(b - a, d - c);
    const pl = planePlot(innerOf(w, h), [a - 0.3 * S, b + 0.3 * S], [c - 0.12 * S, d + 0.12 * S], 'x', 'y');
    hits.current.plane = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const X = (x: number) => pl.px(x);
    const Y = (y: number) => pl.py(y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    // the coordinate axes, when in the window
    if (pl.y.min < 0 && pl.y.max > 0) line(ctx, pl.box.x, Y(0), pl.box.x + pl.box.w, Y(0), withAlpha(p.ink2, 0.55), 1);
    if (pl.x.min < 0 && pl.x.max > 0) line(ctx, X(0), pl.box.y, X(0), pl.box.y + pl.box.h, withAlpha(p.ink2, 0.55), 1);
    // D
    polygon(
      ctx,
      boundaryPoints(s0.fg, 64).map(([x, y]) => [X(x), Y(y)]),
      { fill: p.deltaBand, alpha: 1, stroke: p.delta, width: 1.8 },
    );
    if (s0.box) polygon(ctx, [[X(a), Y(c)], [X(b), Y(c)], [X(b), Y(d)], [X(a), Y(d)]], { stroke: p.neg, width: 1.6, dash: [7, 5] });
    // the breakpoints of the order's description
    for (const bp of breakpoints(s0.fg, s0.order)) {
      if (s0.order === 'x') line(ctx, X(bp), Y(c), X(bp), Y(d), withAlpha(p.ink, 0.75), 1.3, [5, 4]);
      else line(ctx, X(a), Y(bp), X(b), Y(bp), withAlpha(p.ink, 0.75), 1.3, [5, 4]);
    }
    // the strip
    const st = regionAt(s0.fg, s0.order, s0.s);
    ctx.restore();
    if (!st) return;
    const font = `700 12px ${p.fontUi}`;
    if (s0.order === 'x') {
      const x = X(s0.s);
      const y1 = Y(st.lo);
      const y2 = Y(st.hi);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = p.accent;
      ctx.fillRect(x - 5, y2, 10, y1 - y2);
      ctx.restore();
      line(ctx, x, y1, x, y2, p.accent, 3.2);
      dot(ctx, x, y2, 5.2, p.limit, p.paper);
      dot(ctx, x, y1, 5.2, p.limit, p.paper);
      haloText(ctx, p, minus(`y = ${st.upper.text}`), clamp(x, 40, w - 40), Math.max(10, y2 - 14), { font, color: p.limit });
      haloText(ctx, p, minus(`y = ${st.lower.text}`), clamp(x, 40, w - 40), Math.min(h - 46, y1 + 15), { font, color: p.limit });
    } else {
      const y = Y(s0.s);
      const x1 = X(st.lo);
      const x2 = X(st.hi);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = p.accent;
      ctx.fillRect(x1, y - 5, x2 - x1, 10);
      ctx.restore();
      line(ctx, x1, y, x2, y, p.accent, 3.2);
      dot(ctx, x1, y, 5.2, p.limit, p.paper);
      dot(ctx, x2, y, 5.2, p.limit, p.paper);
      haloText(ctx, p, minus(`x = ${st.lower.text}`), x1 - 9, y - 12, { font, color: p.limit, align: 'right' });
      haloText(ctx, p, minus(`x = ${st.upper.text}`), x2 + 9, y - 12, { font, color: p.limit, align: 'left' });
    }
  };

  const drawLeft = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'riemann') drawTop(ctx, p, view.w, view.h);
    else if (s0.mode === 'slice') drawSpaceSlice(ctx, p, view.w, view.h);
    else drawRegion(ctx, p, view.w, view.h);
  };
  const drawRight = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'riemann') drawSpaceRiemann(ctx, p, view.w, view.h);
    else if (s0.mode === 'slice') drawGraph(ctx, p, view.w, view.h);
  };

  const cL = useFigureCanvas(drawLeft, { worldWidth: 1, worldHeight: 1, animate: false });
  const cR = useFigureCanvas(drawRight, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(() => {
    cL.invalidate();
    cR.invalidate();
  }, [setup]);

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    const scope = ['mode', 'fr', 'fg', 'order'] as const;
    const rescoped = scope.some((k) => k in patch && patch[k] !== prev[k]);
    if (rescoped) next.s = fixS(next, next.s);
    commit(next);
    if (('fr' in patch && patch.fr !== prev.fr) || ('fg' in patch && patch.fg !== prev.fg)) {
      turned.current = 0;
      flipped.current = false;
    }
    if ('order' in patch && patch.order !== prev.order && next.mode === 'slice') flipped.current = true;
    if (rescoped) restartSweep(next);
    else if ('s' in patch) {
      seen.current = [Math.min(seen.current[0], next.s), Math.max(seen.current[1], next.s)];
      const sd = sideOf(next);
      if (sd) sides.current.add(sd);
    }
    if ((patch.az !== undefined || patch.el !== undefined) && !('fr' in patch)) turned.current += angDiff(next.az, prev.az) + Math.abs(next.el - prev.el);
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

  const setS = (v: number) => {
    const c = cur.current;
    const ns = snapS(c, v);
    if (ns !== c.s) apply({ s: ns });
  };
  const setView = (az: number, el: number) => {
    const naz = wrap360(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const onSpaceDown = (e: PointerEvent) => {
    const sp = hits.current.space;
    let kind: 'rot' | 's3' = 'rot';
    if (cur.current.mode === 'slice' && sp?.slice) {
      const L2 = sp.dP[0] ** 2 + sp.dP[1] ** 2;
      if (L2 > 16 && inPoly(sp.slice, e.offsetX, e.offsetY)) kind = 's3';
    }
    drag.current = { kind, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const sFromSpace = (e: PointerEvent): number | null => {
    const sp = hits.current.space;
    if (!sp) return null;
    const L2 = sp.dP[0] ** 2 + sp.dP[1] ** 2;
    if (L2 < 1e-9) return null;
    return ((e.offsetX - sp.p0[0]) * sp.dP[0] + (e.offsetY - sp.p0[1]) * sp.dP[1]) / L2;
  };
  const sFromPlot = (pl: Plot, e: PointerEvent, axis: Order) =>
    axis === 'x' ? pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min) : pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min);
  const onGraphDown = (e: PointerEvent) => {
    const pl = hits.current.graph;
    if (cur.current.mode !== 'slice' || !pl) return;
    drag.current = { kind: 'graph', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setS(sFromPlot(pl, e, 'x'));
  };
  const onPlaneDown = (e: PointerEvent) => {
    const pl = hits.current.plane;
    if (cur.current.mode !== 'region' || !pl) return;
    const b = pl.box;
    if (e.offsetX < b.x - 8 || e.offsetX > b.x + b.w + 8 || e.offsetY < b.y - 8 || e.offsetY > b.y + b.h + 8) return;
    drag.current = { kind: 'plane', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setS(sFromPlot(pl, e, cur.current.order));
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
    } else if (d.kind === 's3') {
      const v = sFromSpace(e);
      if (v !== null) setS(v);
    } else if (d.kind === 'graph' && hits.current.graph) setS(sFromPlot(hits.current.graph, e, 'x'));
    else if (d.kind === 'plane' && hits.current.plane) setS(sFromPlot(hits.current.plane, e, cur.current.order));
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onSpaceKey = (e: KeyboardEvent) => {
    const c = cur.current;
    if (c.mode === 'region') return;
    if (e.key === 'ArrowLeft') setView(c.az - 5, c.el);
    else if (e.key === 'ArrowRight') setView(c.az + 5, c.el);
    else if (e.key === 'ArrowUp') setView(c.az, c.el + 5);
    else if (e.key === 'ArrowDown') setView(c.az, c.el - 5);
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };
  const onSKey = (e: KeyboardEvent) => {
    const c = cur.current;
    if (c.mode === 'riemann') return;
    const k = e.key;
    const dir = k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : k === 'ArrowRight' || k === 'ArrowUp' ? 1 : 0;
    if (!dir) return;
    if (c.mode === 'slice' && (k === 'ArrowUp' || k === 'ArrowDown')) return;
    e.preventDefault();
    setS(c.s + dir * (e.shiftKey ? 5 : 1) * stepOf(c));
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  /** a stored formula (its KaTeX, or the plain-text fallback) and an optional tail, in ONE LTR island */
  const T = (q: { k: string; fallback: string; after?: string }) => {
    const html = props.texHtml?.[q.k];
    const tail = q.after ? ` ${q.after}` : '';
    return html ? (
      <bdi dir="ltr" class="dl-tex">
        <span dangerouslySetInnerHTML={{ __html: html }} />
        {tail}
      </bdi>
    ) : (
      <M>
        {q.fallback}
        {tail}
      </M>
    );
  };
  const approx = (e: { tex: string; text: string; value: number }) => (e.tex === e.text ? undefined : `≈ ${dec(e.value, 4)}`);

  function describe(s: Setup): string {
    if (s.mode === 'riemann') return `n = ${s.n}: סכום רימן ${dec(riemann(s.fr, s.n, s.sample), 4)}.`;
    if (s.mode === 'slice') {
      const A = sliceArea(s.fr, s.order);
      return `${s.order} = ${dec(s.s)}: A = ${dec(A.fn(s.s), 4)}.`;
    }
    const st = regionAt(s.fg, s.order, s.s);
    return st ? `${s.order} = ${dec(s.s)}: הרצועה באורך ${dec(st.length)}.` : '';
  }

  let rows: ComponentChildren;
  let leftLabel: string;
  let rightLabel = '';
  if (setup.mode === 'riemann') {
    const sum = riemann(setup.fr, setup.n, setup.sample);
    const dA = cellArea(setup.fr, setup.n);
    const trig = setup.fr === 'trig';
    const dx = (rb - ra) / setup.n;
    const dy = (rd - rc) / setup.n;
    const V = R.value.value;
    rows = (
      <>
        <span class="q" data-readout="fn">
          <T k={`f:${setup.fr}`} fallback={`${R.text}, ${R.rText}`} />
        </span>
        <span class="rtl-row" data-readout="boxes">
          מספר התיבות:{' '}
          <M>
            {setup.n} × {setup.n} = <b>{setup.n * setup.n}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="dA">
          שטח של תא:{' '}
          <M>
            {trig ? (
              <>
                ΔA = (π/{setup.n})² ≈ <b>{dec(dA, 4)}</b>
              </>
            ) : (
              <>
                ΔA = {dec(dx, 4)} · {dec(dy, 4)} {eq(dA, 4)} <b>{dec(dA, 4)}</b>
              </>
            )}
          </M>
        </span>
        <span class="rtl-row" data-readout="sum">
          סכום רימן: <M><b>{dec(sum, 4)}</b></M> (חישוב נומרי)
        </span>
        {setup.showValue && (
          <>
            <span class="rtl-row" data-readout="value">
              האינטגרל המדויק: <T k={`val:${setup.fr}`} fallback={`∬ f dA = ${R.value.text}`} after={approx(R.value)} />
            </span>
            <span class="rtl-row" data-readout="err">
              המרחק בין הסכום לאינטגרל: <M><b>{dec(Math.abs(sum - V), 4)}</b></M>
            </span>
          </>
        )}
      </>
    );
    leftLabel = `מבט מלמעלה על המלבן ${R.rText}, מחולק ל-${setup.n} כפול ${setup.n} תאים שווים. כל תא צבוע לפי הסימן של ${R.text} בנקודת הדגימה שלו (${SAMPLE_LABEL[setup.sample]}): חיובי במילוי מלא וקו מלא, שלילי בקו מקווקו. נקודות הדגימה מסומנות בנקודות.`;
    rightLabel = `איור חי תלת-ממדי: הגרף של ${R.text} מעל המלבן כרשת דקה, ועל כל תא תיבה שגובהה ערך הפונקציה בנקודת הדגימה. תיבות מעל המישור בקו מלא, ותיבות מתחתיו בקו מקווקו. גררו כדי לסובב; במקלדת: חצים.`;
  } else if (setup.mode === 'slice') {
    const v = setup.order;
    const A = sliceArea(setup.fr, v);
    const [lo] = sliceRange(setup.fr, v);
    const As = A.fn(setup.s);
    const cum = setup.s > lo ? simpson(A.fn, lo, setup.s, 200) : 0;
    rows = (
      <>
        <span class="q" data-readout="fn">
          <T k={`f:${setup.fr}`} fallback={`${R.text}, ${R.rText}`} />
        </span>
        <span class="rtl-row" data-readout="slice">
          שטח הפרוסה: <T k={`A:${setup.fr}:${v}`} fallback={`A(${v}) = ${A.integralText} = ${A.text}`} />
        </span>
        <span class="rtl-row" data-readout="at">
          הפרוסה ב-<M>{v} = {dec(setup.s)}</M>, ושטחה{' '}
          <M>
            A({dec(setup.s)}) {eq(As)} <b>{dec(As)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="cum">
          הנפח עד הפרוסה:{' '}
          <M>
            ∫<sub>{endText(lo)}</sub>
            <sup>{dec(setup.s)}</sup> A({v}) d{v} ≈ <b>{dec(cum)}</b>
          </M>{' '}
          (חישוב נומרי)
        </span>
        {setup.showValue && (
          <span class="rtl-row" data-readout="value">
            הנפח כולו, באותו ערך בשני סדרי האינטגרציה: <T k={`val:${setup.fr}`} fallback={`∬ f dA = ${R.value.text}`} after={approx(R.value)} />
          </span>
        )}
      </>
    );
    leftLabel = `איור חי תלת-ממדי: הגוף שמתחת לגרף של ${R.text} מעל המלבן ${R.rText}, כרשת דקה, והפרוסה במישור ${v} = ${dec(setup.s)} ממולאת, עם קו עליון מודגש. גררו את הפרוסה כדי להזיז אותה, או גררו מחוץ לה כדי לסובב; במקלדת: חצים מסובבים.`;
    rightLabel = `הגרף של שטח הפרוסה A(${v}) כפונקציה של ${v}, השטח שמתחתיו מתחילת המלבן עד ${v} = ${dec(setup.s)} מוצלל, והנקודה על הגרף בפרוסה הנוכחית. גררו או השתמשו בחצים כדי להזיז את הפרוסה.`;
  } else {
    const G = DG[setup.fg];
    const v = setup.order;
    const w = v === 'x' ? 'y' : 'x';
    const st = regionAt(setup.fg, v, setup.s);
    const np = (v === 'x' ? G.byX : G.byY).length;
    rows = (
      <>
        <span class="rtl-row" data-readout="iter">
          השטח כאינטגרל נשנה: <T k={`it:${setup.fg}:${v}`} fallback={`∬ 1 dA = ${iteratedText(setup.fg, v)}`} />
        </span>
        {st && (
          <span class="rtl-row" data-readout="strip">
            הרצועה ב-<M>{v} = {dec(setup.s)}</M> היא{' '}
            <M>
              {minus(`${st.lower.text} ≤ ${w} ≤ ${st.upper.text}`)}
            </M>
            , כלומר{' '}
            <M>
              {dec(st.lo)} ≤ {w} ≤ {dec(st.hi)}
            </M>
            ; האורך <M><b>{dec(st.length)}</b></M>
            {np > 1 ? ` (חלק ${st.piece + 1} מתוך ${np} של התיאור)` : ''}
          </span>
        )}
        {setup.box && (
          <span class="rtl-row" data-readout="box">
            המלבן החוסם: <T k={`box:${setup.fg}:${v}`} fallback={boxText(setup.fg, v)} after={`= ${dec(boxArea(setup.fg))}`} />, השטח של המלבן ולא של התחום
          </span>
        )}
        {setup.showValue && (
          <span class="rtl-row" data-readout="area">
            השטח של התחום: <T k={`area:${setup.fg}`} fallback={`∬ 1 dA = ${G.area.text}`} after={approx(G.area)} />
          </span>
        )}
      </>
    );
    leftLabel = `איור חי: התחום D שחסום על ידי ${G.text}, במערכת צירים עם קנה מידה שווה, ובו ${v === 'x' ? 'רצועה אנכית' : 'רצועה אופקית'} ב-${v} = ${dec(setup.s)} שקצותיה מסומנים בנוסחאות שלהם${breakpoints(setup.fg, v).length ? ', וקו מקווקו במקום שבו התיאור עובר מחלק אחד לחלק השני' : ''}${setup.box ? ', והמלבן החוסם בקו מקווקו' : ''}. גררו את הרצועה או השתמשו בחצים.`;
  }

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

  const md = setup.mode;
  const leftPanel = md === 'riemann' ? 'top' : md === 'slice' ? 'space' : 'plane';
  const [slo, shi] = md === 'riemann' ? [0, 1] : rangeOf(setup);
  const presetSelect =
    md === 'region' ? (
      <label class="dl-select" data-control="preset">
        <span class="dl-lab">התחום</span>
        <select
          dir="ltr"
          value={setup.fg}
          onChange={(e) => {
            const id = (e.target as HTMLSelectElement).value;
            if (isRegionId(id) && id !== cur.current.fg) {
              apply({ fg: id });
              setLive(describe(cur.current));
            }
          }}
        >
          {DG_IDS.map((id) => (
            <option key={id} value={id}>
              {minus(DG[id].text)}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <label class="dl-select" data-control="preset">
        <span class="dl-lab">הפונקציה</span>
        <select
          dir="ltr"
          value={setup.fr}
          onChange={(e) => {
            const id = (e.target as HTMLSelectElement).value;
            if (isRectId(id) && id !== cur.current.fr) {
              apply({ fr: id });
              setLive(describe(cur.current));
            }
          }}
        >
          {DR_IDS.map((id) => (
            <option key={id} value={id}>
              {DR[id].label}
            </option>
          ))}
        </select>
      </label>
    );

  return (
    <div class="sim" ref={root}>
      <div class={`sim-stage dl-stage ltr-space${md === 'region' ? ' dl-one' : ''}`}>
        <div class="dl-panel">
          <canvas
            ref={cL.canvasRef}
            data-panel={leftPanel}
            tabIndex={0}
            role="img"
            aria-label={leftLabel}
            style={{ cursor: md === 'riemann' ? 'default' : md === 'slice' ? 'grab' : 'crosshair' }}
            onKeyDown={md === 'slice' ? onSpaceKey : md === 'region' ? onSKey : undefined}
            onPointerDown={md === 'slice' ? onSpaceDown : md === 'region' ? onPlaneDown : undefined}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
        <div class="dl-panel" aria-hidden={md === 'region' ? 'true' : undefined}>
          <canvas
            ref={cR.canvasRef}
            data-panel={md === 'riemann' ? 'space' : md === 'slice' ? 'graph' : 'none'}
            tabIndex={md === 'region' ? -1 : 0}
            role="img"
            aria-label={rightLabel}
            style={{ cursor: md === 'riemann' ? 'grab' : 'crosshair' }}
            onKeyDown={md === 'riemann' ? onSpaceKey : md === 'slice' ? onSKey : undefined}
            onPointerDown={md === 'riemann' ? onSpaceDown : md === 'slice' ? onGraphDown : undefined}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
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
        <div class="rtl-q">{rows}</div>
      </div>
      <div class="sim-controls">
        {modes.length > 1 && (
          <div class="group" role="group" aria-label="מה מציג האיור">
            {modes.map((m) => (
              <Toggle key={m} label={MODE_LABEL[m]} on={md === m} onChange={() => m !== cur.current.mode && apply({ mode: m })} />
            ))}
          </div>
        )}
        {presetSelect}
        {md === 'riemann' && (
          <label class="dl-select" data-control="sample">
            <span class="dl-lab">נקודת הדגימה</span>
            <select
              value={setup.sample}
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                if (isSample(v) && v !== cur.current.sample) {
                  apply({ sample: v });
                  setLive(describe(cur.current));
                }
              }}
            >
              {SAMPLE_IDS.map((id) => (
                <option key={id} value={id}>
                  {SAMPLE_LABEL[id]}
                </option>
              ))}
            </select>
          </label>
        )}
        {md === 'slice' && (
          <div class="group" role="group" aria-label="כיוון הפרוסות">
            {(['x', 'y'] as const).map((o) => (
              <Toggle key={o} label={`פרוסות לפי ${o}`} on={setup.order === o} onChange={() => o !== cur.current.order && apply({ order: o })} />
            ))}
          </div>
        )}
        {md === 'region' && (
          <div class="group" role="group" aria-label="כיוון הרצועות">
            <Toggle label="רצועות אנכיות" on={setup.order === 'x'} onChange={() => cur.current.order !== 'x' && apply({ order: 'x' })} />
            <Toggle label="רצועות אופקיות" on={setup.order === 'y'} onChange={() => cur.current.order !== 'y' && apply({ order: 'y' })} />
          </div>
        )}
        <div class="group" role="group" aria-label="שכבות">
          {md === 'region' && <Toggle label="המלבן החוסם" on={setup.box} swatch="var(--neg)" onChange={(on) => apply({ box: on })} />}
          <Toggle label={md === 'region' ? 'השטח' : 'הערך המדויק'} on={setup.showValue} onChange={(on) => apply({ showValue: on })} />
        </div>
        {md === 'riemann' && (
          <div class="dl-ctl" data-control="n">
            <Slider label="מספר החלוקות n בכל כיוון" value={setup.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(Math.round(v))} onChange={(v) => { const nv = fixN(v); if (nv !== cur.current.n) apply({ n: nv }); }} />
          </div>
        )}
        {md !== 'riemann' && (
          <div class="dl-ctl" data-control="s">
            <Slider label={`${md === 'slice' ? 'מיקום הפרוסה' : 'מיקום הרצועה'} ${setup.order}`} value={setup.s} min={slo} max={shi + 1e-9} step={stepOf(setup)} format={(v) => dec(v)} onChange={setS} />
          </div>
        )}
        {md !== 'region' && (
          <>
            <div class="dl-ctl" data-control="az">
              <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(v, cur.current.el)} />
            </div>
            <div class="dl-ctl" data-control="el">
              <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => setView(cur.current.az, v)} />
            </div>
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
