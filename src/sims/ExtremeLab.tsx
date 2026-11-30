/**
 * ExtremeLab (chapter 10.8 absolute extrema on a closed bounded region, 10.9 Lagrange multipliers): three modes. Maths:
 * src/math/extrema.ts, whose STORED closed forms, exact candidates, multipliers and extreme values give every number a
 * readout or a table shows; the sweep's meeting points are a probe (sign changes of f along the constraint, bisected) and the
 * readout says so. One canvas holds the panels: two (side by side on desktop, stacked at ≤ 560 px) in `region` and `lagrange`,
 * one in `sweep`. Plane views are math space: LTR, x to the right, y up, EQUAL scales on both axes (a circle looks round, a
 * gradient is drawn at its true angle to the level curves); sliders for math quantities are `dir="ltr"`. Hebrew UI only;
 * numbers use U+2212 for minus; a Hebrew sentence in a readout sits in `.rtl-q`.
 * Colour and shape code (never colour alone): the function's level curves = --curve (thin, faint); the region = --delta-band
 * fill with its boundary --delta (solid: the boundary belongs to the closed region); the constraint = --delta bold; ∇f =
 * accent, a SOLID shaft with a FILLED head; ∇g = --limit, a DASHED shaft with an OPEN head (drawn at 0.7 of ∇f's screen length,
 * both lengths fixed: directions are true, magnitudes are not drawn); the point on the boundary = ink dot with an accent ring;
 * the level curve through the point and the sweep's level f = c = accent / ink bold. Candidate marks: interior = filled
 * CIRCLE, edge = filled DIAMOND, corner = filled SQUARE, Lagrange point = filled DIAMOND; the maximum and the minimum get an
 * extra accent ring (cands on). A critical point of f outside the region is a hollow ring labelled "מחוץ לתחום".
 *
 * mode 'region' (button "תחום סגור וחסום", lesson 10.8): left, the contour map of f with the region shaded and its boundary,
 *     the critical points of f, and a point on the boundary at parameter s (the current piece of the boundary bold); right, f
 *     along the boundary against s (the corners are dotted verticals at the integers; a disk is one piece, s = φ ∈ [0, 2π]),
 *     the point on it. `cands` marks every candidate on both panels and lists them in a table (type, point, value) with the
 *     maximum and the minimum bold and tagged. The boundary is parametrised by s: a polygon's edge i by s = i + u, u ∈ [0, 1],
 *     the pieces in order. Readout: the piece, its parametrisation and the restricted f, s, the point, f.
 * mode 'lagrange' (button "כופלי לגרנז׳", lesson 10.9): left, the contour map of f, the constraint g = 0, the point at parameter
 *     s on it, ∇f and ∇g at the point (fixed screen lengths, true directions); with `level` the level curve of f through the
 *     point, bold. Right, f along the constraint against s with the point. `cands` marks the Lagrange points on both panels and
 *     lists them (point, λ, value). Readout: the point, ∇f, ∇g, the angle between them (0° or 180° at a Lagrange point), f.
 * mode 'sweep' (button "סריקת קווי גובה", lesson 10.9): one panel: the contour map faint, the constraint bold, the single level
 *     curve f = c bold accent (c by a slider over the preset's range) and the points where it meets the constraint (filled
 *     circles, the count in the readout: a probe). Within 0.01 of the exact maximum or minimum on the constraint the readout
 *     says "הקו נוגע באילוץ" and the Lagrange points at that value are ringed.
 *
 * Props (defaults): id (required); mode ('region'); modes (the mode buttons shown; default the starting mode only);
 * tasks ([]). f (an RG id in region: notes-tri, notes-disk, rect, saddle-disk, xy-tri; an LG id in lagrange and sweep:
 * notes-quad, notes-lin, xy-circle, ring, line-dist; defaults 'notes-tri' and 'notes-quad'); s (region 0; lagrange the
 * preset's s0: 0, 0, 0.3, 0.5, −1; clamped to the range; the learner's slider / drag / keys round to 0.01); c (the preset's
 * c0, clamped to its range: notes-quad 0.6, notes-lin 2, xy-circle 0.5, ring 1, line-dist 8); cands (false); level (false).
 * The figure remembers the preset of each registry separately: a learner or a step that changes mode returns to that mode's
 * last preset, and a step's `f` applies to the registry of the mode the step ends in. A new preset without s puts s at its
 * start (and c at its c0); a mode change without s does the same. Every prop is also a step key; a key left out keeps its
 * value. A step and the reset button "איפוס" stop play. A state set by a step never ticks a task, and a state that already
 * had a task's property when a step or reset made it must be left and found again.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button, toggle or play):
 *   region:   rg-walk (s has covered the whole boundary since the last step or reset: the learner moved it from one end to the
 *             other, by drag, slider, keys or play), rg-cands (cands turned on), rg-min (preset notes-disk, s within 0.03 of
 *             5π/4: the boundary minimum ½ − √2)
 *   lagrange: lg-parallel (∇f ∥ ∇g within 2°, the angle ≤ 2° or ≥ 178°), lg-level (level on and the learner's s has moved by
 *             0.5 in total since those held)
 *   sweep:    sw-touch (c within 0.01 of the exact maximum or minimum), sw-count (the learner's c has passed through values with
 *             0 meeting points, with 2, and with a touching count: sampled between consecutive learner values)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "תחום סגור וחסום", "כופלי לגרנז׳", "סריקת קווי גובה"; region and lagrange:
 *     "המועמדים" (cands); lagrange: "קו הגובה" (level); region and lagrange, when motion is allowed (not in still mode):
 *     "הפעלה" (starts; loops over the range) and, while playing, "עצירה"; "איפוס" (reset, on the canvas). Toggles carry aria-pressed.
 *   [data-control="preset"] select    "הבעיה" (option values are the RG ids in region, the LG ids otherwise)
 *   [data-control="s"] input          region, lagrange: s (the mode's range, step 0.01)
 *   [data-control="c"] input          sweep: c (the preset's cRange, step 0.01)
 *   canvas                            region, lagrange: a drag on the plane or on the graph moves s to the nearest parameter;
 *                                     ←/→ move s by 1% of its range (shift: 5%); sweep: ←/→ move c by 1% of its range
 *   [data-readout=…]                  region: fn, region, piece, restricted, s, point, value, cands (the table, with cands on)
 *                                     lagrange: fn, constraint, s, point, gradf, gradg, angle, value, cands
 *                                     sweep: fn, constraint, c, count (data-count="<n>", data-touch="max|min|none"), touch
 *   table rows: [data-readout="cands"] tr[data-cand] with data-source="interior|edge|corner|lagrange", data-extreme="max|min"
 *     (only on a row that holds the counted maximum or minimum) and data-inside="false" for a critical point outside
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  LG,
  LG_IDS,
  RG,
  RG_IDS,
  boundaryTotal,
  cornerS,
  fAlong,
  fAtS,
  gradAngle,
  isLgId,
  isRgId,
  meetPoints,
  nearestS,
  pointAtS,
  touchCount,
  touching,
  type Candidate,
  type LagrangeProblem,
  type LgId,
  type RegionProblem,
  type RgId,
  type Vec2,
} from '~/math/extrema';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines, type ContourBox, type ContourLine } from './core/contour';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './ExtremeLab.css';

export type ExtremeMode = 'region' | 'lagrange' | 'sweep';

export interface ExtremeLabProps {
  id: string;
  mode?: ExtremeMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: ExtremeMode[];
  /** an RG id (region) or an LG id (lagrange, sweep) */
  f?: string;
  s?: number;
  c?: number;
  cands?: boolean;
  level?: boolean;
  tasks?: string[];
}

interface Setup {
  mode: ExtremeMode;
  /** the region preset and the Lagrange preset: each registry keeps its own */
  fr: RgId;
  fl: LgId;
  s: number;
  c: number;
  cands: boolean;
  level: boolean;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'rg-walk': `הזיזו את הנקודה על כל השפה, מההתחלה עד הסוף (בגרירה, בפס או בהפעלה). איפה ${ltr('f')} הכי גדולה על השפה, ואיפה הכי קטנה?`,
  'rg-cands': 'הדליקו את "המועמדים". כמה מועמדים יש, ומאילו סוגים?',
  'rg-min': `בחרו את הבעיה של ${ltr('x² + y² − xy + x + y')} על הדיסק והזיזו את הנקודה אל ${ltr('φ = 5π/4')}. מה ערך ${ltr('f')} שם?`,
  'lg-parallel': `הזיזו את הנקודה על האילוץ עד ש-${ltr('∇f')} ו-${ltr('∇g')} מקבילים (הזווית 0° או 180°). מה אפשר להגיד שם על קו הגובה של ${ltr('f')}?`,
  'lg-level': `הדליקו את "קו הגובה" והזיזו את הנקודה לאורך האילוץ. איך קו הגובה משתנה, ואיפה הוא משיק לאילוץ?`,
  'sw-touch': `הזיזו את ${ltr('c')} עד שקו הגובה נוגע באילוץ ואינו חותך אותו. מה קורה לשני צדי הערך הזה?`,
  'sw-count': `עברו בין ערכי ${ltr('c')} כך שתראו 0 נקודות מפגש, 2 נקודות מפגש ומצב של נגיעה.`,
};

const MODE_LABEL: Record<ExtremeMode, string> = { region: 'תחום סגור וחסום', lagrange: 'כופלי לגרנז׳', sweep: 'סריקת קווי גובה' };
const SOURCE_HE: Record<string, string> = { interior: 'פנימית', edge: 'שפה', corner: 'פינה', lagrange: 'לגרנז׳' };
const SOURCE_GLYPH: Record<string, string> = { interior: '●', edge: '◆', corner: '■', lagrange: '◆' };

const TAU = 2 * Math.PI;
const S_STEP = 0.01;
const NARROW = 560;
const PLAY_SECONDS = 10;
const WALK_BINS = 120;
const RG_MIN_S = (5 * Math.PI) / 4;
const RG_MIN_TOL = 0.03;
const PARALLEL_DEG = 2;
const LEVEL_TRAVEL = 0.5;
const TOUCH_TOL = 0.01;
const GRAD_LEN = 0.2;
const GRADG_RATIO = 0.7;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const vec = (u: Vec2, sig = 3) => `(${fmt(u[0], sig)}, ${fmt(u[1], sig)})`;

const rangeOf = (s: Setup): readonly [number, number] => (s.mode === 'region' ? [0, boundaryTotal(s.fr)] : LG[s.fl].range);
const fixS = (mode: ExtremeMode, fr: RgId, fl: LgId, s: number) => {
  const [lo, hi] = mode === 'region' ? ([0, boundaryTotal(fr)] as const) : LG[fl].range;
  return clamp(s, lo, hi);
};
const fixC = (fl: LgId, c: number) => clamp(c, LG[fl].cRange[0], LG[fl].cRange[1]);
const defaultS = (mode: ExtremeMode, fl: LgId) => (mode === 'region' ? 0 : LG[fl].s0);

/* ------------------------------------------------------------------ canvas helpers */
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
function ringAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string | null, width = 2) {
  ctx.save();
  if (paper) {
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
/** a dashed shaft with an OPEN head (two strokes): ∇g's shape */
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
/** the mark of a candidate: interior circle, edge / Lagrange diamond, corner square; `extreme` adds an accent ring */
function drawCand(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, source: string, extreme: boolean, hollow = false) {
  ctx.save();
  ctx.lineJoin = 'round';
  if (extreme) ringAt(ctx, x, y, 11, p.accent, null, 2.2);
  ctx.fillStyle = hollow ? p.paper : p.ink;
  ctx.strokeStyle = hollow ? p.ink : p.paper;
  ctx.lineWidth = hollow ? 2 : 1.5;
  ctx.beginPath();
  if (source === 'interior') ctx.arc(x, y, 5.2, 0, TAU);
  else if (source === 'corner') ctx.rect(x - 5, y - 5, 10, 10);
  else {
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 6.5, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 6.5, y);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function fitPlot(box: Box, x: readonly [number, number], y: readonly [number, number]): Plot {
  const wx = x[1] - x[0];
  const wy = y[1] - y[0];
  const sc = Math.min(box.w / wx, box.h / wy);
  const cx = (x[0] + x[1]) / 2;
  const cy = (y[0] + y[1]) / 2;
  return makePlot(box, { min: cx - box.w / (2 * sc), max: cx + box.w / (2 * sc) }, { min: cy - box.h / (2 * sc), max: cy + box.h / (2 * sc) });
}
const boxOf = (pl: Plot): ContourBox => ({ xmin: pl.x.min, xmax: pl.x.max, ymin: pl.y.min, ymax: pl.y.max });
function strokeContour(ctx: CanvasRenderingContext2D, pl: Plot, lines: ContourLine[], color: string, width: number, keep?: (k: number) => boolean) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  for (const ln of lines) {
    if (keep && !keep(ln.k)) continue;
    ctx.beginPath();
    ln.points.forEach((q, i) => {
      if (i === 0) ctx.moveTo(pl.px(q[0]), pl.py(q[1]));
      else ctx.lineTo(pl.px(q[0]), pl.py(q[1]));
    });
    if (ln.closed) ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}
/** value labels on a few level curves: the longest line of every second level gets one, at its middle, away from `avoid` (screen points) and from the plot's edge */
function labelLevels(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, lines: ContourLine[], step: number, offset: number, avoid: readonly (readonly [number, number])[], maxLabels = 7) {
  const best = new Map<number, ContourLine>();
  for (const ln of lines) {
    if (ln.points.length < 14) continue;
    const old = best.get(ln.k);
    if (!old || ln.points.length > old.points.length) best.set(ln.k, ln);
  }
  const ks = [...best.keys()].sort((a, b) => a - b).filter((k) => Math.abs(k) % 2 === 0);
  const taken: [number, number][] = [];
  let n = 0;
  for (const k of ks) {
    if (n >= maxLabels) break;
    const ln = best.get(k)!;
    for (const frac of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const q = ln.points[Math.floor(ln.points.length * frac)];
      const x = pl.px(q[0]);
      const y = pl.py(q[1]);
      const b = pl.box;
      if (x < b.x + 16 || x > b.x + b.w - 16 || y < b.y + 9 || y > b.y + b.h - 9) continue;
      if (avoid.some((a) => Math.hypot(a[0] - x, a[1] - y) < 34) || taken.some((a) => Math.hypot(a[0] - x, a[1] - y) < 46)) continue;
      const v = (k + offset) * step;
      haloText(ctx, p, Math.abs(v) < 1e-9 ? '0' : minus(sci(v, 3)), x, y, { font: `600 11px ${p.fontUi}`, color: p.ink2 });
      taken.push([x, y]);
      n++;
      break;
    }
  }
}
/** the faint contour map of f over the visible plane, its levels labelled with their values */
function drawMap(ctx: CanvasRenderingContext2D, pl: Plot, p: Palette, f: (x: number, y: number) => number, avoid: readonly (readonly [number, number])[] = []) {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 24; i++) {
    for (let j = 0; j <= 24; j++) {
      const v = f(pl.x.min + ((pl.x.max - pl.x.min) * i) / 24, pl.y.min + ((pl.y.max - pl.y.min) * j) / 24);
      if (!Number.isFinite(v)) continue;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const step = Math.max((hi - lo) / 14, 1e-9);
  const lines = contourLines(f, boxOf(pl), { nx: 90, ny: 90, step, offset: 0.5 });
  strokeContour(ctx, pl, lines, withAlpha(p.curve, 0.42), 1);
  labelLevels(ctx, p, pl, lines, step, 0.5, avoid);
}
/** the single level curve f = c: with a huge step the only level in the data is k = 0, at (0 + offset)·step = c */
function levelLines(f: (x: number, y: number) => number, pl: Plot, c: number): ContourLine[] {
  const step = 1e9;
  return contourLines(f, boxOf(pl), { nx: 160, ny: 160, step, offset: c / step }).filter((ln) => ln.k === 0);
}

interface Layout {
  narrow: boolean;
  left: Box;
  right: Box;
}
function layoutOf(w: number, h: number, single: boolean): Layout {
  const gap = 12;
  if (single) return { narrow: w < NARROW, left: { x: 0, y: 0, w, h }, right: { x: 0, y: 0, w: 0, h: 0 } };
  if (w < NARROW) {
    const ph = (h - gap) / 2;
    return { narrow: true, left: { x: 0, y: 0, w, h: ph }, right: { x: 0, y: ph + gap, w, h: ph } };
  }
  const pw = (w - gap) / 2;
  return { narrow: false, left: { x: 0, y: 0, w: pw, h }, right: { x: pw + gap, y: 0, w: pw, h } };
}
const innerOf = (P: Box): Box => ({ x: P.x + 38, y: P.y + 8, w: Math.max(1, P.w - 38 - 12), h: Math.max(1, P.h - 8 - 26) });
const inside = (P: Box, x: number, y: number) => P.w > 0 && x >= P.x && x <= P.x + P.w && y >= P.y && y <= P.y + P.h;

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function ExtremeLab(props: ExtremeLabProps) {
  const startMode: ExtremeMode = props.mode ?? 'region';
  const modes: ExtremeMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const fr: RgId = startMode === 'region' && isRgId(props.f) ? props.f : 'notes-tri';
    const fl: LgId = startMode !== 'region' && isLgId(props.f) ? props.f : 'notes-quad';
    return {
      mode: startMode,
      fr,
      fl,
      s: fixS(startMode, fr, fl, props.s ?? defaultS(startMode, fl)),
      c: fixC(fl, props.c ?? LG[fl].c0),
      cands: props.cands ?? false,
      level: props.level ?? false,
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const layout = useRef<Layout>({ narrow: false, left: { x: 0, y: 0, w: 1, h: 1 }, right: { x: 0, y: 0, w: 1, h: 1 } });
  const plots = useRef<{ plane: Plot | null; graph: Plot | null }>({ plane: null, graph: null });
  const dragging = useRef<'plane' | 'graph' | null>(null);
  const mounted = useMounted();
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const cover = useRef<Uint8Array>(new Uint8Array(WALK_BINS));
  const travel = useRef(0);
  const seen = useRef<Set<string>>(new Set());

  const RULES: Record<string, Rule> = {
    'rg-walk': { needs: ['s'], event: true, state: (s) => s.mode === 'region' && cover.current.every((b) => b === 1) },
    'rg-cands': { needs: ['cands', 'mode'], state: (s) => s.mode === 'region' && s.cands },
    'rg-min': { needs: ['s', 'fr', 'mode'], state: (s) => s.mode === 'region' && s.fr === 'notes-disk' && Math.abs(s.s - RG_MIN_S) <= RG_MIN_TOL + 1e-9 },
    'lg-parallel': {
      needs: ['s', 'fl', 'mode'],
      state: (s) => {
        if (s.mode !== 'lagrange') return false;
        const a = gradAngle(s.fl, s.s);
        return a !== null && (a <= PARALLEL_DEG || a >= 180 - PARALLEL_DEG);
      },
    },
    'lg-level': { needs: ['s'], event: true, state: (s) => s.mode === 'lagrange' && s.level && travel.current >= LEVEL_TRAVEL },
    'sw-touch': { needs: ['c', 'fl', 'mode'], state: (s) => s.mode === 'sweep' && touching(s.fl, s.c) !== null },
    'sw-count': { needs: ['c'], event: true, state: (s) => s.mode === 'sweep' && seen.current.has('zero') && seen.current.has('two') && seen.current.has('touch') },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    cover.current = new Uint8Array(WALK_BINS);
    travel.current = 0;
    seen.current = new Set();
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as ExtremeMode) ? (st.mode as ExtremeMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        let fresh = mode !== prev.mode;
        if (mode === 'region' && isRgId(st.f)) {
          fresh = fresh || st.f !== prev.fr;
          next.fr = st.f;
        } else if (mode !== 'region' && isLgId(st.f)) {
          fresh = fresh || st.f !== prev.fl;
          next.fl = st.f;
        }
        const ss = num(st.s);
        next.s = fixS(mode, next.fr, next.fl, ss ?? (fresh ? defaultS(mode, next.fl) : prev.s));
        const sc = num(st.c);
        next.c = fixC(next.fl, sc ?? (fresh && mode !== 'region' ? LG[next.fl].c0 : prev.c));
        next.cands = bool(st.cands) ?? prev.cands;
        next.level = bool(st.level) ?? prev.level;
        setPlaying(false);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const single = s0.mode === 'sweep';

  /* ---------------------------------------------------------------- drawing */
  const drawRegionPlane = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, inner: Box) => {
    const q: RegionProblem = RG[s0.fr];
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    // the region
    ctx.fillStyle = p.deltaBand;
    ctx.beginPath();
    if (q.region.kind === 'disk') {
      const c = q.region.centre;
      ctx.arc(pl.px(c[0]), pl.py(c[1]), q.region.radius * (pl.px(1) - pl.px(0)), 0, TAU);
    } else {
      q.region.vertices.forEach((v, i) => (i === 0 ? ctx.moveTo(pl.px(v[0]), pl.py(v[1])) : ctx.lineTo(pl.px(v[0]), pl.py(v[1]))));
      ctx.closePath();
    }
    ctx.fill();
    const at = pointAtS(s0.fr, s0.s).p;
    drawMap(ctx, pl, p, q.f, [[pl.px(at[0]), pl.py(at[1])], ...q.critical.map((c) => [pl.px(c.p[0]), pl.py(c.p[1])] as const), ...q.candidates.map((c) => [pl.px(c.p[0]), pl.py(c.p[1])] as const)]);
    // the boundary, piece by piece; the current piece bold
    const here = pointAtS(s0.fr, s0.s);
    q.boundary.forEach((pc, k) => {
      ctx.save();
      ctx.strokeStyle = p.delta;
      ctx.lineWidth = k === here.piece ? 5 : 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const pt = pc.r(pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / N);
        if (i === 0) ctx.moveTo(pl.px(pt[0]), pl.py(pt[1]));
        else ctx.lineTo(pl.px(pt[0]), pl.py(pt[1]));
      }
      ctx.stroke();
      ctx.restore();
    });
    // the critical points of f: inside filled, outside hollow and named
    for (const cp of q.critical) {
      const sx = pl.px(cp.p[0]);
      const sy = pl.py(cp.p[1]);
      if (cp.inside) dot(ctx, sx, sy, 4.4, p.ink, p.paper);
      else {
        ringAt(ctx, sx, sy, 6, p.ink, p.paper, 2);
        haloText(ctx, p, 'מחוץ לתחום', sx, sy - 15, { font: `600 12px ${p.fontUi}`, color: p.ink2, rtl: true });
      }
    }
    if (s0.cands) {
      for (const c of q.candidates) {
        if (!c.inside) continue;
        drawCand(ctx, p, pl.px(c.p[0]), pl.py(c.p[1]), c.source, isExtreme(q, c) !== null);
      }
    }
    // the point on the boundary
    const px = pl.px(here.p[0]);
    const py = pl.py(here.p[1]);
    ringAt(ctx, px, py, 10, p.accent, null, 2.2);
    dot(ctx, px, py, 5.6, p.ink, p.paper);
    ctx.restore();
  };

  const drawRegionGraph = (ctx: CanvasRenderingContext2D, p: Palette, R: Box) => {
    const q: RegionProblem = RG[s0.fr];
    const total = boundaryTotal(s0.fr);
    const N = 480;
    const ys: number[] = [];
    for (let i = 0; i <= N; i++) ys.push(fAtS(s0.fr, (total * i) / N));
    let lo = Math.min(...ys);
    let hi = Math.max(...ys);
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.12;
    const inner = innerOf(R);
    const gp = makePlot(inner, { min: 0, max: total }, { min: lo - pad, max: hi + pad });
    plots.current.graph = gp;
    drawAxes(ctx, gp, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    for (const sc of cornerS(s0.fr)) line(ctx, gp.px(sc), inner.y, gp.px(sc), inner.y + inner.h, withAlpha(p.ink2, 0.8), 1.2, [2, 4]);
    const here = pointAtS(s0.fr, s0.s);
    const pc = q.boundary[here.piece];
    const seg = (a: number, b: number, w: number) => {
      ctx.save();
      ctx.strokeStyle = p.curve;
      ctx.lineWidth = w;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const M = 200;
      for (let i = 0; i <= M; i++) {
        const s = a + ((b - a) * i) / M;
        const x = gp.px(s);
        const y = gp.py(fAtS(s0.fr, s));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };
    seg(0, total, 1.8);
    seg(pc.offset, pc.offset + (pc.range[1] - pc.range[0]), 4.2);
    if (s0.cands) {
      for (const c of q.candidates) {
        if (c.s === null || !c.inside) continue;
        drawCand(ctx, p, gp.px(c.s), gp.py(c.value), c.source, isExtreme(q, c) !== null);
      }
    }
    const fx = gp.px(s0.s);
    const fy = gp.py(fAtS(s0.fr, s0.s));
    ringAt(ctx, fx, fy, 10, p.accent, null, 2.2);
    dot(ctx, fx, fy, 5.4, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, 't', inner.x + inner.w - 8, inner.y + inner.h - 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    haloText(ctx, p, 'f', inner.x + 10, inner.y + 9, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
  };

  const constraintPath = (ctx: CanvasRenderingContext2D, pl: Plot, q: LagrangeProblem, color: string, width: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    const N = 400;
    for (let i = 0; i <= N; i++) {
      const pt = q.r(q.range[0] + ((q.range[1] - q.range[0]) * i) / N);
      if (i === 0) ctx.moveTo(pl.px(pt[0]), pl.py(pt[1]));
      else ctx.lineTo(pl.px(pt[0]), pl.py(pt[1]));
    }
    ctx.stroke();
    ctx.restore();
  };

  const drawLagrangePlane = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, inner: Box) => {
    const q: LagrangeProblem = LG[s0.fl];
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    const pt = q.r(s0.s);
    drawMap(ctx, pl, p, q.f, [[pl.px(pt[0]), pl.py(pt[1])], ...q.points.map((P) => [pl.px(P.p[0]), pl.py(P.p[1])] as const)]);
    if (s0.level) strokeContour(ctx, pl, levelLines(q.f, pl, q.f(pt[0], pt[1])), p.ink, 2.8);
    constraintPath(ctx, pl, q, p.delta, 3);
    if (s0.cands) for (const P of q.points) drawCand(ctx, p, pl.px(P.p[0]), pl.py(P.p[1]), 'lagrange', Math.abs(P.value - q.min.value) < 1e-9 || (q.max !== null && Math.abs(P.value - q.max.value) < 1e-9));
    const x = pl.px(pt[0]);
    const y = pl.py(pt[1]);
    const L = GRAD_LEN * Math.min(inner.w, inner.h);
    const gf: Vec2 = [q.fx(pt[0], pt[1]), q.fy(pt[0], pt[1])];
    const gg: Vec2 = [q.gx(pt[0], pt[1]), q.gy(pt[0], pt[1])];
    const lf = Math.hypot(gf[0], gf[1]);
    const lg = Math.hypot(gg[0], gg[1]);
    // the arrow labels stay inside the plot (a label past the edge is cut off)
    const clampX = (v: number) => Math.min(inner.x + inner.w - 14, Math.max(inner.x + 14, v));
    const clampY = (v: number) => Math.min(inner.y + inner.h - 10, Math.max(inner.y + 10, v));
    if (lg > 1e-9) {
      const ex = x + ((gg[0] / lg) * L * GRADG_RATIO);
      const ey = y - ((gg[1] / lg) * L * GRADG_RATIO);
      dashArrow(ctx, x, y, ex, ey, p.limit, 2.4);
      haloText(ctx, p, '∇g', clampX(ex + (gg[0] >= 0 ? 12 : -12)), clampY(ey + (gg[1] >= 0 ? -9 : 9)), { font: `700 13px ${p.fontUi}`, color: p.limit });
    }
    if (lf > 1e-9) {
      const ex = x + (gf[0] / lf) * L;
      const ey = y - (gf[1] / lf) * L;
      arrow(ctx, x, y, ex, ey, { color: p.accent, width: 2.8, head: 10 });
      haloText(ctx, p, '∇f', clampX(ex + (gf[0] >= 0 ? 12 : -12)), clampY(ey + (gf[1] >= 0 ? -9 : 9)), { font: `700 13px ${p.fontUi}`, color: p.accent });
    }
    dot(ctx, x, y, 5.6, p.ink, p.paper);
    ctx.restore();
  };

  const drawLagrangeGraph = (ctx: CanvasRenderingContext2D, p: Palette, R: Box) => {
    const q: LagrangeProblem = LG[s0.fl];
    const N = 480;
    const ys: number[] = [];
    for (let i = 0; i <= N; i++) ys.push(fAlong(s0.fl, q.range[0] + ((q.range[1] - q.range[0]) * i) / N));
    let lo = Math.min(...ys);
    let hi = Math.max(...ys);
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.12;
    const inner = innerOf(R);
    const gp = makePlot(inner, { min: q.range[0], max: q.range[1] }, { min: lo - pad, max: hi + pad });
    plots.current.graph = gp;
    drawAxes(ctx, gp, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    ctx.strokeStyle = p.curve;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ys.forEach((y, i) => {
      const x = gp.px(q.range[0] + ((q.range[1] - q.range[0]) * i) / N);
      if (i === 0) ctx.moveTo(x, gp.py(y));
      else ctx.lineTo(x, gp.py(y));
    });
    ctx.stroke();
    if (s0.cands) for (const P of q.points) drawCand(ctx, p, gp.px(P.s), gp.py(P.value), 'lagrange', Math.abs(P.value - q.min.value) < 1e-9 || (q.max !== null && Math.abs(P.value - q.max.value) < 1e-9));
    const fx = gp.px(s0.s);
    const fy = gp.py(fAlong(s0.fl, s0.s));
    ringAt(ctx, fx, fy, 10, p.accent, null, 2.2);
    dot(ctx, fx, fy, 5.4, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, 't', inner.x + inner.w - 8, inner.y + inner.h - 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    haloText(ctx, p, 'f', inner.x + 10, inner.y + 9, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
  };

  const drawSweep = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, inner: Box) => {
    const q: LagrangeProblem = LG[s0.fl];
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    drawMap(ctx, pl, p, q.f, q.points.map((P) => [pl.px(P.p[0]), pl.py(P.p[1])] as const));
    strokeContour(ctx, pl, levelLines(q.f, pl, s0.c), p.accent, 3);
    constraintPath(ctx, pl, q, p.delta, 3.2);
    const touch = touching(s0.fl, s0.c);
    if (touch) {
      const target = touch === 'max' ? q.max?.value : q.min.value;
      for (const P of q.points) if (target !== undefined && Math.abs(P.value - target) < 1e-9) ringAt(ctx, pl.px(P.p[0]), pl.py(P.p[1]), 11, p.accent, null, 2.2);
    }
    for (const m of meetPoints(s0.fl, s0.c)) dot(ctx, pl.px(m[0]), pl.py(m[1]), 5.6, p.ink, p.paper);
    ctx.restore();
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const L = layoutOf(view.w, view.h, single);
    layout.current = L;
    plots.current = { plane: null, graph: null };
    for (const P of single ? [L.left] : [L.left, L.right]) {
      ctx.save();
      ctx.strokeStyle = withAlpha(p.rule, 0.8);
      ctx.lineWidth = 1;
      ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1);
      ctx.restore();
    }
    const inner = innerOf(L.left);
    const win = s0.mode === 'region' ? RG[s0.fr].window : LG[s0.fl].window;
    const pl = fitPlot(inner, win.x, win.y);
    plots.current.plane = pl;
    drawAxes(ctx, pl, p, { grid: false });
    if (s0.mode === 'region') {
      drawRegionPlane(ctx, p, pl, inner);
      drawRegionGraph(ctx, p, L.right);
    } else if (s0.mode === 'lagrange') {
      drawLagrangePlane(ctx, p, pl, inner);
      drawLagrangeGraph(ctx, p, L.right);
    } else drawSweep(ctx, p, pl, inner);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 2, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => setNarrow(el.getBoundingClientRect().width < NARROW);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---------------------------------------------------------------- learner changes */
  const markSeg = (a: number, b: number, total: number) => {
    const lo = Math.max(0, Math.min(a, b));
    const hi = Math.min(total, Math.max(a, b));
    const i0 = Math.min(WALK_BINS - 1, Math.floor((lo / total) * WALK_BINS));
    const i1 = Math.min(WALK_BINS - 1, Math.floor((hi / total) * WALK_BINS));
    // a bin counts when the segment touches it; the very end counts as the last bin
    for (let i = i0; i <= i1; i++) cover.current[i] = 1;
  };
  const category = (fl: LgId, c: number): string | null => {
    if (touching(fl, c) !== null) return 'touch';
    const n = meetPoints(fl, c, 360).length;
    return n === 0 ? 'zero' : n === 2 ? 'two' : null;
  };

  /** The learner changed the figure: apply, then tick whatever the new state completes. `jump`: a loop wrap, not a movement. */
  const apply = (patch: Partial<Setup>, o: { moved?: number; jump?: boolean } = {}) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    const sameFig = !('fr' in patch) && !('fl' in patch) && !('mode' in patch);
    const tracking = next.mode === 'lagrange' && next.level;
    if (!sameFig) cover.current = new Uint8Array(WALK_BINS);
    if (!tracking || !sameFig) travel.current = 0;
    if ('s' in patch && sameFig && !o.jump) {
      const dist = o.moved ?? Math.abs(next.s - prev.s);
      if (next.mode === 'region') markSeg(prev.s, next.s, boundaryTotal(next.fr));
      if (tracking) travel.current += dist;
    }
    if ('c' in patch && sameFig && next.mode === 'sweep') {
      const span = LG[next.fl].cRange[1] - LG[next.fl].cRange[0];
      const steps = clamp(Math.ceil((Math.abs(next.c - prev.c) / span) * 60), 1, 60);
      for (let i = steps === 1 ? 0 : 1; i <= steps; i++) {
        const k = category(next.fl, prev.c + ((next.c - prev.c) * i) / steps);
        if (k) seen.current.add(k);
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

  const setS = (v: number, o: { moved?: number; jump?: boolean; exact?: boolean } = {}) => {
    const c = cur.current;
    const nv = fixS(c.mode, c.fr, c.fl, o.exact ? v : roundTo(v, S_STEP));
    if (nv !== c.s) apply({ s: nv }, o);
  };
  const userS = (v: number) => {
    setPlaying(false);
    setS(v);
  };
  const setC = (v: number) => {
    const c = cur.current;
    const nv = fixC(c.fl, roundTo(v, S_STEP));
    if (nv !== c.c) apply({ c: nv });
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
      if (c.mode === 'sweep') {
        setPlaying(false);
        return;
      }
      const [lo, hi] = rangeOf(c);
      const step = (dt * (hi - lo)) / PLAY_SECONDS;
      const t = c.s + step;
      if (t >= hi) {
        // the end of the range: finish the segment, then wrap to the start (a jump, not a movement)
        setS(hi, { moved: hi - c.s, exact: true });
        setS(lo + (t - hi), { jump: true, exact: true });
      } else setS(t, { moved: step, exact: true });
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

  /** the parameter s for the pointer on the plane (nearest boundary / constraint point) or on the graph (its x) */
  const sFromPointer = (panel: 'plane' | 'graph', e: PointerEvent): number | null => {
    const c = cur.current;
    if (panel === 'graph') {
      const gp = plots.current.graph;
      if (!gp) return null;
      const t = (e.offsetX - gp.box.x) / gp.box.w;
      const [lo, hi] = rangeOf(c);
      return lo + clamp(t, 0, 1) * (hi - lo);
    }
    const pl = plots.current.plane;
    if (!pl) return null;
    const x = pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min);
    const y = pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min);
    if (c.mode === 'region') return nearestS(c.fr, x, y);
    const q: LagrangeProblem = LG[c.fl];
    let best = q.range[0];
    let bd = Infinity;
    const N = 720;
    for (let i = 0; i <= N; i++) {
      const s = q.range[0] + ((q.range[1] - q.range[0]) * i) / N;
      const pt = q.r(s);
      const d = (pt[0] - x) ** 2 + (pt[1] - y) ** 2;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  };
  const onPointerDown = (e: PointerEvent) => {
    if (cur.current.mode === 'sweep') return;
    const L = layout.current;
    const panel = inside(L.left, e.offsetX, e.offsetY) ? 'plane' : inside(L.right, e.offsetX, e.offsetY) ? 'graph' : null;
    if (!panel) return;
    dragging.current = panel;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const s = sFromPointer(panel, e);
    if (s !== null) userS(s);
  };
  const onPointerMove = (e: PointerEvent) => {
    const panel = dragging.current;
    if (!panel) return;
    const s = sFromPointer(panel, e);
    if (s !== null) userS(s);
  };
  const onPointerUp = () => {
    if (dragging.current) setLive(describe(cur.current));
    dragging.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const c = cur.current;
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    const k = e.shiftKey ? 0.05 : 0.01;
    if (c.mode === 'sweep') {
      const span = LG[c.fl].cRange[1] - LG[c.fl].cRange[0];
      setC(c.c + dir * k * span);
    } else {
      const [lo, hi] = rangeOf(c);
      userS(c.s + dir * k * (hi - lo));
    }
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'region') {
      const q = pointAtS(s.fr, s.s);
      return `${RG[s.fr].boundary[q.piece].label}: הנקודה ${vec(q.p)}, f = ${fmt(fAtS(s.fr, s.s), 4)}.`;
    }
    const q: LagrangeProblem = LG[s.fl];
    if (s.mode === 'lagrange') {
      const pt = q.r(s.s);
      const a = gradAngle(s.fl, s.s);
      return `הנקודה ${vec(pt)}, f = ${fmt(q.f(pt[0], pt[1]), 4)}, הזווית בין ∇f ל-∇g ${a === null ? '—' : `${fmt(a, 3)}°`}.`;
    }
    const n = meetPoints(s.fl, s.c).length;
    return `c = ${fmt(s.c, 3)}: ${touching(s.fl, s.c) ? 'הקו נוגע באילוץ' : `${n} נקודות מפגש`}.`;
  }

  const labelText =
    setup.mode === 'region'
      ? `איור חי: מפת קווי הגובה של ${RG[setup.fr].text}. התחום הסגור מוצלל, השפה שלו קו רציף, ועליה נקודה שזזה. מימין הגרף של f לאורך השפה.${setup.cands ? ' הסימנים הם המועמדים לקיצון: עיגול פנימי, מעוין על שפה, ריבוע בפינה.' : ''}`
      : setup.mode === 'lagrange'
        ? `איור חי: מפת קווי הגובה של ${LG[setup.fl].text} והאילוץ ${LG[setup.fl].gText}. בנקודה על האילוץ מוצגים הגרדיאנט ∇f בחץ מלא והגרדיאנט ∇g בחץ מקווקו. מימין הגרף של f לאורך האילוץ.`
        : `איור חי: קו הגובה f = c של ${LG[setup.fl].text} נע על פני האילוץ ${LG[setup.fl].gText}. עיגולים מלאים מסמנים את נקודות המפגש, ובנגיעה הקו משיק לאילוץ.`;

  /** the exact maximum / minimum a counted candidate holds, for the table's bold rows and the extra ring */
  function isExtreme(q: RegionProblem, c: Candidate): 'max' | 'min' | null {
    if (!c.inside) return null;
    if (Math.abs(c.value - q.max.value) < 1e-9) return 'max';
    if (Math.abs(c.value - q.min.value) < 1e-9) return 'min';
    return null;
  }

  const tagHe = (e: 'max' | 'min' | null) => (e === 'max' ? ' (מקסימום)' : e === 'min' ? ' (מינימום)' : '');

  let readout: ComponentChildren;
  if (setup.mode === 'region') {
    const q: RegionProblem = RG[setup.fr];
    const here = pointAtS(setup.fr, setup.s);
    const pc = q.boundary[here.piece];
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f = {q.fText}</M>
        </span>
        <span class="rtl-row" data-readout="region">
          התחום: {q.regionWords} <M>{q.regionMath}</M>
        </span>
        <span class="rtl-row" data-readout="piece">
          החלק של השפה: <b>{pc.label}</b>
        </span>
        <span class="q" data-readout="restricted">
          <M>
            r({pc.param}) = {pc.rText}, f(r({pc.param})) = <b>{pc.fText}</b>
          </M>
        </span>
        <span class="q" data-readout="s">
          <M>
            t = <b>{fmt(setup.s, 4)}</b>, {pc.param} = <b>{fmt(here.u, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="point">
          <M>
            (x, y) = <b>{vec(here.p, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="value">
          <M>
            f = <b>{fmt(fAtS(setup.fr, setup.s), 5)}</b>
          </M>
        </span>
        {setup.cands && (
          <div class="eg-wrap" data-readout="cands">
            <table class="eg-table">
              <thead>
                <tr>
                  <th>סוג</th>
                  <th>נקודה</th>
                  <th>ערך של f</th>
                </tr>
              </thead>
              <tbody>
                {q.candidates.map((c, i) => {
                  const ex = isExtreme(q, c);
                  return (
                    <tr key={i} data-cand={i} data-source={c.source} data-extreme={ex ?? undefined} data-inside={c.inside ? undefined : 'false'} class={ex ? 'eg-ex' : c.inside ? '' : 'eg-out'}>
                      <td>
                        <span aria-hidden="true">{SOURCE_GLYPH[c.source]}</span> {SOURCE_HE[c.source]}
                        {c.inside ? '' : ' (מחוץ לתחום, לא נספרת)'}
                      </td>
                      <td>
                        <bdi dir="ltr">{c.ptext}</bdi>
                      </td>
                      <td>
                        {ex ? (
                          <b>
                            <bdi dir="ltr">{c.valueText}</bdi>
                            {tagHe(ex)}
                          </b>
                        ) : (
                          <bdi dir="ltr">{c.valueText}</bdi>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  } else if (setup.mode === 'lagrange') {
    const q: LagrangeProblem = LG[setup.fl];
    const pt = q.r(setup.s);
    const gf: Vec2 = [q.fx(pt[0], pt[1]), q.fy(pt[0], pt[1])];
    const gg: Vec2 = [q.gx(pt[0], pt[1]), q.gy(pt[0], pt[1])];
    const ang = gradAngle(setup.fl, setup.s);
    const exOf = (P: { value: number }): 'max' | 'min' | null => (q.max && Math.abs(P.value - q.max.value) < 1e-9 ? 'max' : Math.abs(P.value - q.min.value) < 1e-9 ? 'min' : null);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f = {q.text}</M>
        </span>
        <span class="q" data-readout="constraint">
          <M>g: {q.gText}</M>
        </span>
        <span class="q" data-readout="s">
          <M>
            t = <b>{fmt(setup.s, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="point">
          <M>
            (x, y) = <b>{vec(pt, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="gradf">
          <M>
            ∇f = <b>{vec(gf, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="gradg">
          <M>
            ∇g = <b>{vec(gg, 4)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="angle">
          הזווית בין <M>∇f</M> ל-<M>∇g</M>: <M>{ang === null ? '—' : <b>{fmt(ang, 3)}°</b>}</M>
        </span>
        <span class="q" data-readout="value">
          <M>
            f = <b>{fmt(q.f(pt[0], pt[1]), 5)}</b>
          </M>
        </span>
        {setup.cands && (
          <div class="eg-wrap" data-readout="cands">
            <table class="eg-table">
              <thead>
                <tr>
                  <th>נקודה</th>
                  <th>λ</th>
                  <th>ערך של f</th>
                </tr>
              </thead>
              <tbody>
                {q.points.map((P, i) => {
                  const ex = exOf(P);
                  return (
                    <tr key={i} data-cand={i} data-source="lagrange" data-extreme={ex ?? undefined} class={ex ? 'eg-ex' : ''}>
                      <td>
                        <bdi dir="ltr">{P.ptext}</bdi>
                      </td>
                      <td>
                        <bdi dir="ltr">{P.lambdaText}</bdi>
                      </td>
                      <td>
                        {ex ? (
                          <b>
                            <bdi dir="ltr">{P.valueText}</bdi>
                            {tagHe(ex)}
                          </b>
                        ) : (
                          <bdi dir="ltr">{P.valueText}</bdi>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  } else {
    const q: LagrangeProblem = LG[setup.fl];
    const meets = meetPoints(setup.fl, setup.c);
    const touch = touching(setup.fl, setup.c);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f = {q.text}</M>
        </span>
        <span class="q" data-readout="constraint">
          <M>g: {q.gText}</M>
        </span>
        <span class="q" data-readout="c">
          <M>
            c = <b>{fmt(setup.c, 3)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="count" data-count={touch ? touchCount(setup.fl, touch) : meets.length} data-touch={touch ?? 'none'}>
          {touch ? (
            <>
              נקודות מפגש (חישוב נומרי): <b>נגיעה</b> ב-<M>{touchCount(setup.fl, touch)}</M> {touchCount(setup.fl, touch) === 1 ? 'נקודה' : 'נקודות'}
            </>
          ) : (
            <>
              מספר נקודות המפגש (חישוב נומרי): <M>{<b>{meets.length}</b>}</M>
            </>
          )}
        </span>
        {touch && (
          <span class="rtl-row" data-readout="touch">
            <b>הקו נוגע באילוץ</b>
          </span>
        )}
      </>
    );
  }

  const aspect = single ? (narrow ? 1.0 : 1.5) : narrow ? 0.7 : 2;
  const showPlay = mounted && setup.mode !== 'sweep' && motionAllowed();
  const [sLo, sHi] = rangeOf(setup);

  return (
    <SimShell
      fig={props.id}
      label={labelText}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'sweep' ? 'default' : 'pointer'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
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
                    const c = cur.current;
                    if (m === c.mode) return;
                    // a registry change: s goes to that mode's start
                    const fresh = (m === 'region') !== (c.mode === 'region');
                    apply({ mode: m, ...(fresh ? { s: defaultS(m, c.fl) } : {}) });
                  }}
                />
              ))}
            </div>
          )}
          <label class="eg-select" data-control="preset">
            <span class="eg-lab">הבעיה</span>
            <select
              value={setup.mode === 'region' ? setup.fr : setup.fl}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                setPlaying(false);
                const c = cur.current;
                if (c.mode === 'region' && isRgId(id) && id !== c.fr) apply({ fr: id, s: 0 });
                else if (c.mode !== 'region' && isLgId(id) && id !== c.fl) apply({ fl: id, s: LG[id].s0, c: LG[id].c0 });
                else return;
                setLive(describe(cur.current));
              }}
            >
              {setup.mode === 'region'
                ? RG_IDS.map((id) => (
                    <option key={id} value={id}>
                      {RG[id].text}
                    </option>
                  ))
                : LG_IDS.map((id) => (
                    <option key={id} value={id}>
                      {`${LG[id].text} על ${LG[id].gText}`}
                    </option>
                  ))}
            </select>
          </label>
          {setup.mode !== 'sweep' && (
            <div class="group" role="group" aria-label="שכבות">
              <Toggle label="המועמדים" on={setup.cands} swatch="var(--accent)" onChange={(on) => apply({ cands: on })} />
              {setup.mode === 'lagrange' && <Toggle label="קו הגובה" on={setup.level} swatch="var(--ink)" onChange={(on) => apply({ level: on })} />}
            </div>
          )}
          {setup.mode !== 'sweep' && (
            <div class="eg-ctl" data-control="s">
              <Slider label="הפרמטר t" value={setup.s} min={sLo} max={sHi} step={S_STEP} format={(x) => fmt(x, 3)} onChange={userS} />
            </div>
          )}
          {setup.mode === 'sweep' && (
            <div class="eg-ctl" data-control="c">
              <Slider label="הרמה c" value={setup.c} min={LG[setup.fl].cRange[0]} max={LG[setup.fl].cRange[1]} step={S_STEP} format={(x) => fmt(x, 3)} onChange={setC} />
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
        </>
      }
    />
  );
}
