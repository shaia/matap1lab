/**
 * GreenLab (chapter 12.8, Green's theorem, enrichment): two modes on one plane panel. Maths: src/math/green.ts, whose STORED
 * closed forms of the regions' boundaries C (registry GR, positively oriented: counter-clockwise, D on the left), the cell
 * maps m(s, t) from [0, 1]² onto D, the fields (GF: P, Q, P_y, Q_x, curl = Q_x − P_y) and the exact table GX of
 * ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA give every value a readout calls exact; the areas (π, 2π, 1, 2, and πab for the
 * ellipse of the area mode) are exact too. Every sum or integral the figure computes (the cells' circulations, Σ curl × area,
 * the running area integral) is a numerical probe and says so ("חישוב נומרי"). The plane is math space: LTR, x to the right,
 * y up, EQUAL scales on both axes; sliders for math quantities are `dir="ltr"`. One canvas, one panel (no side panel). The
 * formulas in the readouts are plain text, each math run in its own LTR isolate with Hebrew glue between runs.
 * Colour and shape code (never colour alone): the region D = --delta-band fill; its boundary C = --limit, solid, with chevrons
 * every quarter of its length counter-clockwise; the field's arrows = --curve (ink), thin, faint, filled heads, on a 9-cell
 * grid near D (within half a cell of its bounding box) at one factor per field and region (printed, data-readout="scale");
 * a cell's circulation = a curved arrow (¾ of a circle) around the image of the cell's centre whose radius grows with |∮| (radius ∝ √|∮|, the largest cell of the state at
 * full size) and whose sense is the sign: counter-clockwise --pos SOLID, clockwise --neg DASHED, zero a small hollow ink ring;
 * the cells' edges = ink, thin, faint; with `cancel`, every interior edge carries two small chevrons in opposite directions,
 * one inside each of its two cells (each cell runs the edge counter-clockwise, so the neighbours run it both ways), and only
 * C is bold. Area: the swept strips (thin pieces between consecutive samples of C from its start to the point) are filled
 * by the sign of their contribution to the form, --pos solid where it adds and --neg with a dashed outline where it subtracts
 * (where x > 0 this is the sign of dy for 'xdy'); the strip at the point (to the next sample, 1/48 of the range ahead) =
 * accent fill with a bold accent edge from the axis (or the origin) to the point; the point = ink, filled; C's start = a
 * hollow --limit ring.
 *
 * mode 'cells' (button "תאים", 12.8): the field's arrows (faint), D cut into the n × n cells of the cell map, each cell with
 *     its circulation glyph, C with chevrons; with `cancel` the interior edges' opposite chevrons. Readout: F, D and C, the
 *     arrow factor, ∂Q/∂x − ∂P/∂y (stored tex as text), ∮_C P dx + Q dy (exact, GX), the sum of the n² cells' circulations
 *     (numerical, equal to it), Σ curl(cell centre) × cell area (numerical, approaching it as n grows).
 * mode 'area' (button "שטח", 12.8): C with a moving point at the parameter t (slider, drag along C, ←/→, play); form 'xdy':
 *     horizontal strips from the y-axis to C, swept by dy; 'ydx': vertical strips from the x-axis to C with −y dx; 'half':
 *     thin triangles from the origin, ½(x dy − y dx). Sliders a, b (0.5 … 3, step 0.1) for `ellipse` only, whose boundary is
 *     (a cos t, b sin t) (the cells mode's ellipse is always a = 2, b = 1). Readout: the running integral from C's start to
 *     the point (numerical); at the end of C (t = the end of its range) also the total = the area (exact: πab with the current
 *     a, b for the ellipse, the stored area otherwise). Play ("הפעלה" / "עצירה") runs t from its value (from the start when it is
 *     within 1 % of the end) to the end in 5 s and stops.
 *
 * Props (defaults): id (required); mode ('cells'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * f (a GF id rotation, notes, shear, cubic: 'rotation'); region (a GR id disk, ellipse, square, triangle: 'square' when the
 * figure starts in cells, 'ellipse' when it starts in area); n (3; 1 … 12); cancel (false); form ('xdy' | 'ydx' | 'half':
 * 'xdy'); t (0; clamped to C's range: disk and ellipse [0, 2π], square [0, 4], triangle [0, 3]); a (2), b (1) (0.5 … 3).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), and `mode`; a key left out keeps its value; a new region without t
 * puts t at 0 (the same region keeps t, clamped). Props and step values are only clamped, never snapped; the learner's slider
 * and drag input snaps t to 0.01 (and to the end of the range when within 0.01 of it), a and b to 0.1. A step and the reset
 * button ("איפוס") stop play and end any drag. A state set by a step never ticks a task, and a state that already had a task's
 * property when a step or reset made it must be left and found again. The learner picks the field from a select "השדה"
 * (cells), the region from "התחום" (both modes) and the form from "הנוסחה" (area).
 *
 * Tasks (ticked only inside the learner's own slider, key, drag, select, toggle or play):
 *   cells: ce-refine (n ≥ 6), ce-cancel (the learner turns "ביטול על הצלעות הפנימיות" on), ce-field (the learner changes the
 *          field in the select)
 *   area:  ar-run (the learner's t has visited both ends of C's range, within 1 % of its length, since the last step / reset /
 *          region, form or mode change; by slider, keys, drag or play), ar-form (the learner changed the form and then ran t
 *          over the whole range as in ar-run), ar-ab (region ellipse: the learner moves the a or b slider)
 *   From Playwright: ce-refine — fill [data-control="n"] input with "6" (or focus the canvas and press ArrowRight three times
 *   from n = 3); ce-cancel — click the toggle "ביטול על הצלעות הפנימיות"; ce-field — selectOption on [data-control="preset"]
 *   select (e.g. 'cubic'); ar-run — fill [data-control="t"] input with "0" and then with its max (or focus the canvas and press
 *   Shift+ArrowRight ten times from t = 0, or click "הפעלה" and wait 5 s when motion is allowed); ar-form — selectOption on
 *   [data-control="form"] select, then run t as in ar-run; ar-ab — fill [data-control="a"] (or "b") input with another value.
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "תאים", "שטח"; cells: the toggle "ביטול על הצלעות הפנימיות" (aria-pressed);
 *     area, when motion is allowed (not in still mode): "הפעלה" and, while playing, "עצירה"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    cells: the field "השדה" (option values are the GF ids)
 *   [data-control="region"] select    both modes: the region "התחום" (option values are the GR ids)
 *   [data-control="form"] select      area: the form "הנוסחה" (option values xdy, ydx, half)
 *   [data-control="n"] input          cells: n (1 … 12, step 1)
 *   [data-control="t"] input          area: t (C's range, step 0.01; its max is the end of the range)
 *   [data-control="a"], [data-control="b"] input   area with region ellipse: a, b (0.5 … 3, step 0.1)
 *   canvas                            cells: ←/→ change n by 1. area: ←/→ move t by 1/100 of the range (shift: 1/10); a drag
 *                                     on the plane moves t to the nearest point of C
 *   [data-readout=…]                  cells: fn, region, scale, curl, exact (GX), cells (Σ of the n² circulations), curlsum
 *                                     (Σ curl × area), cancel (with cancel)
 *                                     area: region, form, point (t and (x, y)), running (the integral up to t), total (only
 *                                     at the end of C: the running total and the exact area)
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  AB_MAX,
  AB_MIN,
  AREA_ELLIPSE_WINDOW,
  AREA_FORM,
  AREA_FORMS,
  GF,
  GF_IDS,
  GR,
  GR_IDS,
  GX,
  areaRunning,
  arrowFactor,
  cellCirculations,
  cellSum,
  curlSum,
  exactArea,
  fieldAt,
  gridPoints,
  isAreaForm,
  isGfId,
  isGrId,
  regionCurve,
  stepContribution,
  type AreaForm,
  type Cell,
  type Curve,
  type GfId,
  type GrId,
  type Pt,
  type Window,
} from '~/math/green';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './GreenLab.css';

export type GreenMode = 'cells' | 'area';

export interface GreenLabProps {
  id: string;
  mode?: GreenMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: GreenMode[];
  /** a GF id */
  f?: string;
  /** a GR id */
  region?: string;
  n?: number;
  cancel?: boolean;
  form?: string;
  t?: number;
  a?: number;
  b?: number;
  tasks?: string[];
}

interface Setup {
  mode: GreenMode;
  f: GfId;
  region: GrId;
  n: number;
  cancel: boolean;
  form: AreaForm;
  t: number;
  a: number;
  b: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ce-refine': `הגדילו את ${ltr('n')} ל-6 לפחות. מה קורה לסכום הסירקולציות של התאים, ומה קורה לסכום של הרוטור כפול שטח התא?`,
  'ce-cancel': 'הפעילו את "ביטול על הצלעות הפנימיות". על כל צלע משותפת לשני תאים יש שני חצים הפוכים: מה נשאר מהסכום?',
  'ce-field': 'בחרו שדה אחר. האם סכום הסירקולציות של התאים עדיין שווה לאינטגרל על השפה?',
  'ar-run': `הריצו את ${ltr('t')} לאורך כל השפה (פס, מקשי החצים, גרירה או הפעלה). מה הערך בסוף הסיבוב?`,
  'ar-form': 'בחרו נוסחה אחרת והריצו את הנקודה שוב לאורך כל השפה. האם הסכום בסוף השתנה?',
  'ar-ab': `באליפסה שנו את ${ltr('a')} או את ${ltr('b')}. איך השטח בסוף הסיבוב תלוי בהם?`,
};

const MODE_LABEL: Record<GreenMode, string> = { cells: 'תאים', area: 'שטח' };
const CANCEL_LABEL = 'ביטול על הצלעות הפנימיות';

const N_MIN = 1;
const N_MAX = 12;
const AB_STEP = 0.1;
const T_STEP = 0.01;
const PLAY_SECONDS = 5;
const ARROW_CELLS = 9;
const TAU = 2 * Math.PI;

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
const rangeOf = (r: GrId): readonly [number, number] => GR[r].curve.range;
const fixN = (v: number) => clamp(Math.round(v), N_MIN, N_MAX);
const fixAB = (v: number) => clamp(v, AB_MIN, AB_MAX);
const fixT = (r: GrId, v: number) => clamp(v, rangeOf(r)[0], rangeOf(r)[1]);
/** the learner's t: on the 0.01 grid, and exactly at an end of the range when within 0.01 of it */
const snapT = (r: GrId, v: number) => {
  const [lo, hi] = rangeOf(r);
  const x = clamp(roundTo(v, T_STEP), lo, hi);
  if (hi - x < T_STEP - 1e-9) return hi;
  if (x - lo < T_STEP - 1e-9) return lo;
  return x;
};
/** a factor in a readout: bracketed unless it is one signless token */
const paren = (x: string) => (!/[+−\s]/.test(x) ? x : `(${x})`);
const atEnd = (s: Setup) => s.t >= rangeOf(s.region)[1] - 1e-12;

/* ---- canvas helpers (as LineIntLab) */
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

/** screen points of a curve, piece by piece, up to the parameter `upTo` */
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

/** the axis lines x = 0 and y = 0 inside a plane plot */
function axisLines(ctx: CanvasRenderingContext2D, p: Palette, pl: Plot) {
  const b = pl.box;
  if (pl.y.min < 0 && pl.y.max > 0) line(ctx, b.x, pl.py(0), b.x + b.w, pl.py(0), withAlpha(p.ink2, 0.7), 1.1);
  if (pl.x.min < 0 && pl.x.max > 0) line(ctx, pl.px(0), b.y, pl.px(0), b.y + b.h, withAlpha(p.ink2, 0.7), 1.1);
}

/** the parameters of C's samples from its start up to t: about `per` samples over the whole range, the breaks included */
function samplesUpTo(C: Curve, t: number, per = 240): number[] {
  const [a, b] = C.range;
  const out: number[] = [];
  for (const p of C.pieces) {
    const lo = p.range[0];
    const hi = Math.min(p.range[1], t);
    if (hi < lo) break;
    const full = Math.max(2, Math.ceil((per * (p.range[1] - p.range[0])) / (b - a)));
    const step = (p.range[1] - p.range[0]) / full;
    if (out.length === 0 || out[out.length - 1] !== lo) out.push(lo);
    for (let k = 1; lo + k * step < hi - 1e-12; k++) out.push(lo + k * step);
    if (hi > lo) out.push(hi);
  }
  return out;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function GreenLab(props: GreenLabProps) {
  const startMode: GreenMode = props.mode === 'area' ? 'area' : 'cells';
  const modes: GreenMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const region: GrId = isGrId(props.region) ? props.region : startMode === 'area' ? 'ellipse' : 'square';
    return {
      mode: startMode,
      f: isGfId(props.f) ? props.f : 'rotation',
      region,
      n: fixN(props.n ?? 3),
      cancel: props.cancel ?? false,
      form: isAreaForm(props.form) ? props.form : 'xdy',
      t: fixT(region, props.t ?? 0),
      a: fixAB(props.a ?? 2),
      b: fixAB(props.b ?? 1),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mounted = useMounted();
  const plane = useRef<Plot | null>(null);
  const dragging = useRef(false);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** the learner's run of t: the visited range, and whether the learner changed the form since the last base */
  const run = useRef({ lo: setup.t, hi: setup.t, formChanged: false });

  const covered = (s: Setup) => {
    const [a, b] = rangeOf(s.region);
    const tol = 0.01 * (b - a);
    return run.current.lo <= a + tol + 1e-12 && run.current.hi >= b - tol - 1e-12;
  };

  const RULES: Record<string, Rule> = {
    'ce-refine': { needs: ['n'], state: (s) => s.mode === 'cells' && s.n >= 6 },
    'ce-cancel': { needs: ['cancel'], event: true, state: (s, p, prev) => s.mode === 'cells' && p.cancel === true && !prev.cancel },
    'ce-field': { needs: ['f'], event: true, state: (s, p, prev) => s.mode === 'cells' && p.f !== undefined && p.f !== prev.f },
    'ar-run': { needs: ['t'], event: true, state: (s) => s.mode === 'area' && covered(s) },
    'ar-form': { needs: ['t'], event: true, state: (s) => s.mode === 'area' && run.current.formChanged && covered(s) },
    'ar-ab': {
      needs: ['a', 'b'],
      event: true,
      state: (s, p, prev) => s.mode === 'area' && s.region === 'ellipse' && ((p.a !== undefined && p.a !== prev.a) || (p.b !== undefined && p.b !== prev.b)),
    },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    run.current = { lo: s.t, hi: s.t, formChanged: false };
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as GreenMode) ? (st.mode as GreenMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isGfId(st.f)) next.f = st.f;
        const newRegion = isGrId(st.region) && st.region !== prev.region;
        if (isGrId(st.region)) next.region = st.region;
        next.t = fixT(next.region, num(st.t) ?? (newRegion ? 0 : prev.t));
        const sn = num(st.n);
        if (sn !== null) next.n = fixN(sn);
        next.cancel = bool(st.cancel) ?? prev.cancel;
        if (isAreaForm(st.form)) next.form = st.form;
        const sa = num(st.a);
        if (sa !== null) next.a = fixAB(sa);
        const sb = num(st.b);
        if (sb !== null) next.b = fixAB(sb);
        dragging.current = false;
        setPlaying(false);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const ab: readonly [number, number] = [setup.a, setup.b];
  const C = useMemo(() => (setup.mode === 'area' ? regionCurve(setup.region, [setup.a, setup.b]) : GR[setup.region].curve), [setup.mode, setup.region, setup.a, setup.b]);
  const win: Window = setup.mode === 'area' && setup.region === 'ellipse' ? AREA_ELLIPSE_WINDOW : GR[setup.region].window;
  const cells: Cell[] = useMemo(() => (setup.mode === 'cells' ? cellCirculations(setup.f, setup.region, setup.n) : []), [setup.mode, setup.f, setup.region, setup.n]);
  const kArrow = useMemo(() => arrowFactor(setup.f, GR[setup.region].window, GR[setup.region].box, ARROW_CELLS), [setup.f, setup.region]);

  /* ---------------------------------------------------------------- drawing */
  const drawCells = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot) => {
    const s = s0;
    const g = GR[s.region];
    const n = s.n;
    const ppu = pl.box.w / (pl.x.max - pl.x.min);
    const cpts = curvePts(C, pl);
    fillPoly(ctx, cpts, p.deltaBand);
    // the field's arrows, faint
    for (const q of gridPoints(GR[s.region].window, g.box, ARROW_CELLS)) {
      const [P, Q] = fieldAt(s.f, q[0], q[1]);
      const x1 = pl.px(q[0]);
      const y1 = pl.py(q[1]);
      const x2 = pl.px(q[0] + kArrow * P);
      const y2 = pl.py(q[1] + kArrow * Q);
      if (Math.hypot(x2 - x1, y2 - y1) < 4) {
        dot(ctx, x1, y1, 1.5, withAlpha(p.curve, 0.45), p.paper);
        continue;
      }
      arrow(ctx, x1, y1, x2, y2, { color: p.curve, width: 1, head: 6, alpha: 0.38 });
    }
    // the cells' edges: s = i/n (images of t ∈ [0, 1]) and t = j/n (images of s ∈ [0, 1])
    const edgeColor = withAlpha(p.ink2, s.cancel ? 0.35 : 0.55);
    for (let i = 1; i < n; i++) {
      const pts: [number, number][] = [];
      for (let k = 0; k <= 80; k++) {
        const q = g.cellMap(i / n, k / 80);
        pts.push([pl.px(q[0]), pl.py(q[1])]);
      }
      polyline(ctx, pts, edgeColor, 1);
    }
    for (let j = 0; j <= n; j++) {
      if ((j === 0 && g.edges.t0 === 'boundary') || (j === n && (g.edges.t1 === 'boundary' || g.edges.t1 === 'seam'))) continue;
      const pts: [number, number][] = [];
      for (let k = 0; k <= 40; k++) {
        const q = g.cellMap(k / 40, j / n);
        pts.push([pl.px(q[0]), pl.py(q[1])]);
      }
      polyline(ctx, pts, edgeColor, 1);
    }
    // with cancel: two opposite chevrons on every interior edge, one inside each cell
    if (s.cancel) {
      for (const c of cells) {
        const [s0c, s1c] = c.s;
        const [t0c, t1c] = c.t;
        const edges: { A: [number, number]; B: [number, number]; interior: boolean }[] = [
          { A: [s0c, t0c], B: [s1c, t0c], interior: !(c.j === 0 && g.edges.t0 === 'boundary') },
          { A: [s1c, t0c], B: [s1c, t1c], interior: c.i !== n - 1 },
          { A: [s1c, t1c], B: [s0c, t1c], interior: !(c.j === n - 1 && g.edges.t1 === 'boundary') },
          { A: [s0c, t1c], B: [s0c, t0c], interior: !(c.i === 0 && (g.edges.s0 === 'boundary' || g.edges.s0 === 'point')) },
        ];
        const cx = pl.px(c.centre[0]);
        const cy = pl.py(c.centre[1]);
        for (const e of edges) {
          if (!e.interior) continue;
          const qa = g.cellMap(e.A[0], e.A[1]);
          const qb = g.cellMap(e.B[0], e.B[1]);
          if (Math.hypot(pl.px(qb[0]) - pl.px(qa[0]), pl.py(qb[1]) - pl.py(qa[1])) < 16) continue;
          const sm = (e.A[0] + e.B[0]) / 2;
          const tm = (e.A[1] + e.B[1]) / 2;
          const qm = g.cellMap(sm, tm);
          const ms = g.cellDs(sm, tm);
          const mt = g.cellDt(sm, tm);
          const dsx = e.B[0] - e.A[0];
          const dtx = e.B[1] - e.A[1];
          // the screen direction of the edge (y flipped)
          let ux = ms[0] * dsx + mt[0] * dtx;
          let uy = -(ms[1] * dsx + mt[1] * dtx);
          const l = Math.hypot(ux, uy) || 1;
          ux /= l;
          uy /= l;
          const mx = pl.px(qm[0]);
          const my = pl.py(qm[1]);
          // offset 5 px towards the cell's centre (the side of the edge the cell lies on: its left, counter-clockwise)
          const nx = uy;
          const ny = -ux;
          const side = (cx - mx) * nx + (cy - my) * ny >= 0 ? 1 : -1;
          vee(ctx, mx + side * 5 * nx + ux * 3, my + side * 5 * ny + uy * 3, ux, uy, 5, withAlpha(p.limit, 0.85), 1.6);
        }
      }
    }
    // C, bold, counter-clockwise
    polyline(ctx, cpts, p.limit, s.cancel ? 3.4 : 2.6);
    chevrons(ctx, cpts, p.limit);
    // each cell's circulation
    const cmax = Math.max(0, ...cells.map((c) => Math.abs(c.circulation)));
    const Rmax = clamp((0.3 * ppu * Math.sqrt(g.area.value)) / n, 5, 22);
    for (const c of cells) {
      const cx = pl.px(c.centre[0]);
      const cy = pl.py(c.centre[1]);
      if (cmax < 1e-12 || Math.abs(c.circulation) <= 1e-9 * Math.max(1, cmax)) {
        ring(ctx, cx, cy, 2.6, p.ink2, p.paper, 1.4);
        continue;
      }
      const sense = c.circulation > 0 ? 1 : -1;
      const R = Math.max(3, Rmax * Math.sqrt(Math.abs(c.circulation) / cmax));
      const color = sense > 0 ? p.pos : p.neg;
      const a0 = sense > 0 ? -Math.PI / 4 : (5 * Math.PI) / 4;
      const arc: [number, number][] = [];
      for (let k = 0; k <= 30; k++) {
        const a = a0 + sense * 1.5 * Math.PI * (k / 30);
        arc.push([cx + R * Math.cos(a), cy - R * Math.sin(a)]);
      }
      const w = R < 6 ? 1.3 : 1.8;
      polyline(ctx, arc.slice(0, -3), color, w, sense > 0 ? [] : [3.5, 2.5]);
      const [x1, y1] = arc[arc.length - 5];
      const [x2, y2] = arc[arc.length - 1];
      arrow(ctx, x1, y1, x2, y2, { color, width: w, head: clamp(R * 0.6, 4, 8) });
    }
  };

  const drawArea = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot) => {
    const s = s0;
    const cpts = curvePts(C, pl);
    fillPoly(ctx, cpts, p.deltaBand);
    // the swept strips from C's start to t, by the sign of their contribution
    const ts = samplesUpTo(C, s.t);
    const strip = (A: Pt, B: Pt): [number, number][] => {
      if (s.form === 'xdy') return [[pl.px(0), pl.py(A[1])], [pl.px(A[0]), pl.py(A[1])], [pl.px(B[0]), pl.py(B[1])], [pl.px(0), pl.py(B[1])]];
      if (s.form === 'ydx') return [[pl.px(A[0]), pl.py(0)], [pl.px(A[0]), pl.py(A[1])], [pl.px(B[0]), pl.py(B[1])], [pl.px(B[0]), pl.py(0)]];
      return [[pl.px(0), pl.py(0)], [pl.px(A[0]), pl.py(A[1])], [pl.px(B[0]), pl.py(B[1])]];
    };
    for (let k = 1; k < ts.length; k++) {
      const A = C.r(ts[k - 1]);
      const B = C.r(ts[k]);
      const c = stepContribution(s.form, A, B);
      if (Math.abs(c) < 1e-12) continue;
      const poly = strip(A, B);
      if (c > 0) fillPoly(ctx, poly, withAlpha(p.pos, 0.3));
      else {
        fillPoly(ctx, poly, withAlpha(p.neg, 0.2));
        polyline(ctx, [...poly, poly[0]], p.neg, 1, [4, 3]);
      }
    }
    polyline(ctx, cpts, p.limit, 2.6);
    chevrons(ctx, cpts, p.limit);
    // the strip at the point, to 1/48 of the range ahead
    const [a, b] = C.range;
    const q = C.r(s.t);
    const tn = Math.min(b, s.t + (b - a) / 48);
    if (tn > s.t) {
      const poly = strip(q, C.r(tn));
      fillPoly(ctx, poly, withAlpha(p.accent, 0.4));
      polyline(ctx, [...poly, poly[0]], withAlpha(p.accent, 0.9), 1.2);
    }
    if (s.form === 'xdy') line(ctx, pl.px(0), pl.py(q[1]), pl.px(q[0]), pl.py(q[1]), p.accent, 3);
    else if (s.form === 'ydx') line(ctx, pl.px(q[0]), pl.py(0), pl.px(q[0]), pl.py(q[1]), p.accent, 3);
    else {
      line(ctx, pl.px(0), pl.py(0), pl.px(q[0]), pl.py(q[1]), p.accent, 3);
      dot(ctx, pl.px(0), pl.py(0), 3.2, p.ink2, p.paper);
    }
    const st = C.r(a);
    ring(ctx, pl.px(st[0]), pl.py(st[1]), 4.5, p.limit, p.paper, 2);
    dot(ctx, pl.px(q[0]), pl.py(q[1]), 5.6, p.ink, p.paper);
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const box: Box = { x: 46, y: 10, w: Math.max(1, view.w - 46 - 14), h: Math.max(1, view.h - 50) };
    const pl = planePlot(box, win);
    plane.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    axisLines(ctx, p, pl);
    if (s0.mode === 'cells') drawCells(ctx, p, pl);
    else drawArea(ctx, p, pl);
    ctx.restore();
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
  const aspect = narrow ? 0.95 : 1.25;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    if ('region' in patch && patch.region !== prev.region) next.t = fixT(next.region, patch.t ?? 0);
    commit(next);
    if (('region' in patch && patch.region !== prev.region) || ('mode' in patch && patch.mode !== prev.mode)) run.current = { lo: next.t, hi: next.t, formChanged: run.current.formChanged };
    if ('form' in patch && patch.form !== prev.form) run.current = { lo: next.t, hi: next.t, formChanged: true };
    if ('t' in patch) {
      run.current.lo = Math.min(run.current.lo, next.t);
      run.current.hi = Math.max(run.current.hi, next.t);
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

  const setT = (v: number) => {
    const c = cur.current;
    const nv = snapT(c.region, v);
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
  const setAB = (k: 'a' | 'b', v: number) => {
    const nv = fixAB(roundTo(v, AB_STEP));
    if (nv !== cur.current[k]) {
      setPlaying(false);
      apply({ [k]: nv } as Partial<Setup>);
    }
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
      const [a, b] = rangeOf(c.region);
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
    const [a, b] = rangeOf(c.region);
    // at (or within 1 % of) the end, a run starts again from the beginning
    if (c.t >= b - 0.01 * (b - a) - 1e-9) apply({ t: a });
    setPlaying(true);
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const nearestT = (e: PointerEvent) => {
    const pl = plane.current;
    const c = cur.current;
    const Cc = regionCurve(c.region, [c.a, c.b]);
    if (!pl) return c.t;
    let best = c.t;
    let bd = Infinity;
    for (const pc of Cc.pieces) {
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
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const onPointerDown = (e: PointerEvent) => {
    const pl = plane.current;
    if (cur.current.mode !== 'area' || !pl || !inBox(pl.box, e.offsetX, e.offsetY)) return;
    setPlaying(false);
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setT(nearestT(e));
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) setT(nearestT(e));
  };
  const onPointerUp = () => {
    if (dragging.current) setLive(describe(cur.current));
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const left = e.key === 'ArrowLeft';
    if (!left && e.key !== 'ArrowRight') return;
    const sg = left ? -1 : 1;
    if (c.mode === 'cells') setN(c.n + sg);
    else {
      const [a, b] = rangeOf(c.region);
      userT(c.t + (sg * (b - a) * (e.shiftKey ? 10 : 1)) / 100);
    }
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'cells') {
      const cs = cellSum(cellCirculations(s.f, s.region, s.n));
      return `n = ${s.n}: סכום הסירקולציות של התאים ≈ ${fmt(cs)}, ∮ P dx + Q dy = ${GX[s.f][s.region].text}.`;
    }
    const rv = areaRunning(s.region, s.form, s.t, [s.a, s.b]);
    return `t = ${coord(s.t)}: ${AREA_FORM[s.form].integrand} עד הנקודה ≈ ${fmt(rv)}${atEnd(s) ? `, השטח ${exactArea(s.region, [s.a, s.b]).text}` : ''}.`;
  }

  const g = GR[setup.region];
  const regionRow = (
    <span class="rtl-row" data-readout="region">
      {setup.mode === 'area' && setup.region === 'ellipse' ? (
        <>
          התחום <M>D: x²/a² + y²/b² ≤ 1</M> עם <M>a = {coord(setup.a)}</M> ו-<M>b = {coord(setup.b)}</M>, והשפה <M>C: (a cos t, b sin t), 0 ≤ t ≤ 2π</M> בכיוון החיובי
        </>
      ) : setup.region === 'triangle' ? (
        <>
          התחום <M>D</M> הוא המשולש עם הקודקודים <M>(0, 0), (2, 0), (0, 2)</M>, והשפה <M>C: {g.boundaryText}</M> בכיוון החיובי
        </>
      ) : (
        <>
          התחום <M>D: {g.formula}</M>, והשפה <M>C: {g.boundaryText}</M> בכיוון החיובי
        </>
      )}
    </span>
  );

  let label: string;
  let readout: ComponentChildren;
  if (setup.mode === 'cells') {
    const F = GF[setup.f];
    const gx = GX[setup.f][setup.region];
    const cs = cellSum(cells);
    const csum = curlSum(setup.f, setup.region, setup.n);
    label = `איור חי: השדה F = ${F.formula} כחצים דקים, התחום ${g.text} מחולק ל-${setup.n * setup.n} תאים, ובכל תא חץ מעוגל שגודלו מראה את הסירקולציה סביב התא וכיוונו את הסימן (נגד כיוון השעון בקו מלא, עם כיוון השעון בקו מקווקו). השפה C מסומנת בחצים קטנים נגד כיוון השעון.${setup.cancel ? ' על כל צלע פנימית שני חצים הפוכים, אחד מכל תא: הם מתבטלים, ונשארת רק השפה.' : ''} סכום הסירקולציות של התאים וסכום הרוטור כפול השטח מחושבים נומרית.`;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>F(x, y) = {F.formula}</M>
        </span>
        {regionRow}
        <span class="rtl-row" data-readout="scale">
          חצי השדה: יחידה אחת של <M>|F|</M> מצוירת באורך <M>{fmt(kArrow, 2)}</M>
        </span>
        <span class="q" data-readout="curl">
          <M>
            ∂Q/∂x − ∂P/∂y = {F.Qx.text} − {paren(F.Py.text)} = <b>{F.curl.text}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="exact">
          הערך המדויק:{' '}
          <M>
            ∮<sub>C</sub> P dx + Q dy = <b>{gx.text}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="cells">
          סכום הסירקולציות של <M>{setup.n * setup.n}</M> התאים:{' '}
          <M>
            Σ ∮ ≈ <b>{fmt(cs)}</b>
          </M>{' '}
          (חישוב נומרי)
        </span>
        <span class="rtl-row" data-readout="curlsum">
          הרוטור במרכז כל תא כפול שטח התא, בסכום:{' '}
          <M>
            Σ (∂Q/∂x − ∂P/∂y)·ΔA ≈ <b>{fmt(csum)}</b>
          </M>{' '}
          (חישוב נומרי)
        </span>
        {setup.cancel && (
          <span class="rtl-row" data-readout="cancel">
            כל צלע פנימית נספרת פעמיים, פעם בכל כיוון, ולכן היא מתבטלת: בסכום נשארת רק השפה <M>C</M>
          </span>
        )}
      </>
    );
  } else {
    const fi = AREA_FORM[setup.form];
    const q = C.r(setup.t);
    const runV = areaRunning(setup.region, setup.form, setup.t, ab);
    const end = atEnd(setup);
    const exA = exactArea(setup.region, ab);
    const intText = setup.form === 'xdy' ? '∫ x dy' : setup.form === 'ydx' ? '−∫ y dx' : '½∫ (x dy − y dx)';
    const loopPre = setup.form === 'xdy' ? '' : setup.form === 'ydx' ? '−' : '½';
    const loopBody = setup.form === 'xdy' ? 'x dy' : setup.form === 'ydx' ? 'y dx' : '(x dy − y dx)';
    const stripText =
      setup.form === 'xdy'
        ? 'רצועות אופקיות מציר y עד הנקודה'
        : setup.form === 'ydx'
          ? 'רצועות אנכיות מציר x עד הנקודה'
          : 'משולשים דקים מהראשית עד הנקודה';
    label = `איור חי: התחום ${g.text} והשפה C נגד כיוון השעון, נקודה נעה על C בפרמטר t, ו${stripText}: כל אחת צבועה לפי הסימן של התרומה שלה (מוסיפה בצבע מלא, מחסירה בקו מקווקו). הסכום מתחילת C עד הנקודה מחושב נומרית; בסוף הסיבוב הוא השטח.`;
    readout = (
      <>
        {regionRow}
        <span class="rtl-row" data-readout="form">
          הנוסחה: <M>{fi.text}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            t = <b>{coord(setup.t)}</b>, (x, y) = (<b>{coord(q[0])}</b>, <b>{coord(q[1])}</b>)
          </M>
        </span>
        <span class="rtl-row" data-readout="running">
          מתחילת <M>C</M> עד הנקודה:{' '}
          <M>
            {intText} ≈ <b>{fmt(runV)}</b>
          </M>{' '}
          (חישוב נומרי)
        </span>
        {end && (
          <span class="rtl-row" data-readout="total">
            סיבוב שלם:{' '}
            <M>
              {loopPre}∮<sub>C</sub> {loopBody} ≈ <b>{fmt(runV)}</b>
            </M>
            , והשטח המדויק הוא{' '}
            <M>
              {setup.region === 'ellipse' ? `A = πab = π·${coord(setup.a)}·${coord(setup.b)} = ` : 'A = '}
              <b>{exA.text}</b>
            </M>
          </span>
        )}
      </>
    );
  }

  const showPlay = mounted && setup.mode === 'area' && motionAllowed();
  const [ta, tb] = rangeOf(setup.region);

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'area' ? 'crosshair' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
        dragging.current = false;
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
          {setup.mode === 'cells' && (
            <label class="gr-select" data-control="preset">
              <span class="gr-lab">השדה</span>
              <select
                dir="ltr"
                value={setup.f}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isGfId(id) && id !== cur.current.f) {
                    apply({ f: id });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {GF_IDS.map((id) => (
                  <option key={id} value={id}>
                    {`F = ${GF[id].formula}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label class="gr-select" data-control="region">
            <span class="gr-lab">התחום</span>
            <select
              dir="ltr"
              value={setup.region}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isGrId(id) && id !== cur.current.region) {
                  setPlaying(false);
                  apply({ region: id, t: 0 });
                  setLive(describe(cur.current));
                }
              }}
            >
              {GR_IDS.map((id) => (
                <option key={id} value={id}>
                  {id === 'ellipse' && setup.mode === 'area' ? 'x²/a² + y²/b² ≤ 1' : id === 'triangle' ? `△ ${GR[id].formula}` : GR[id].formula}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'area' && (
            <label class="gr-select" data-control="form">
              <span class="gr-lab">הנוסחה</span>
              <select
                dir="ltr"
                value={setup.form}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  if (isAreaForm(id) && id !== cur.current.form) {
                    setPlaying(false);
                    apply({ form: id });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {AREA_FORMS.map((id) => (
                  <option key={id} value={id}>
                    {AREA_FORM[id].text}
                  </option>
                ))}
              </select>
            </label>
          )}
          {setup.mode === 'cells' && (
            <div class="gr-ctl" data-control="n">
              <Slider label="מספר החלוקות n" value={setup.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(Math.round(v))} onChange={setN} />
            </div>
          )}
          {setup.mode === 'cells' && (
            <div class="group" role="group" aria-label="תצוגה">
              <Toggle label={CANCEL_LABEL} on={setup.cancel} swatch="var(--limit)" onChange={(on) => apply({ cancel: on })} />
            </div>
          )}
          {setup.mode === 'area' && (
            <div class="gr-ctl" data-control="t">
              <Slider label="הפרמטר t" value={setup.t} min={ta} max={tb} step={T_STEP} format={(v) => coord(v)} onChange={userT} />
            </div>
          )}
          {setup.mode === 'area' && setup.region === 'ellipse' && (
            <>
              <div class="gr-ctl gr-half" data-control="a">
                <Slider label="a" value={setup.a} min={AB_MIN} max={AB_MAX} step={AB_STEP} format={(v) => coord(v)} onChange={(v) => setAB('a', v)} />
              </div>
              <div class="gr-ctl gr-half" data-control="b">
                <Slider label="b" value={setup.b} min={AB_MIN} max={AB_MAX} step={AB_STEP} format={(v) => coord(v)} onChange={(v) => setAB('b', v)} />
              </div>
            </>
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
