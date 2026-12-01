/**
 * ChangeLab (chapter 12.6, the change of variables in a double integral): one mode, `cells`. Maths: src/math/changevar.ts,
 * whose STORED closed forms of each substitution (the map, its inverse, ∂(x, y)/∂(u, v), ∂(u, v)/∂(x, y), D*, D, f, the
 * transformed integrand and the exact value) give every formula a readout shows; their KaTeX is rendered at build time by
 * ChangeLab.astro (texHtml; without it, as in an SSR smoke test, the readouts fall back to the stored plain text). The
 * area of a cell's image is a shoelace sum over the exact image of its four sides and the sum over the cells is a midpoint
 * sum: both numerical, labelled "חישוב נומרי". TWO PANELS, each its own canvas in a `minmax(0, 1fr)` grid: side by side on
 * desktop (the uv-plane on the left), stacked on a phone (≤ 640 px, the uv-plane on top). Both are math space: LTR, u (x) to
 * the right, v (y) up, EQUAL scales on both axes, so an area is drawn at its true proportions (elliptic's D* = [0, 1] ×
 * [0, 2π] is therefore a narrow strip). Angle axes (elliptic, polar: v) are ticked in multiples of π/4.
 * Colour and shape code (never colour alone): D* and D = `--delta-band` fill with a `--delta` boundary; the grid lines of D*
 * and their images = ink, thin, faint; the selected cell and its exact image = accent, translucent fill with a BOLD accent
 * boundary (a ring around it when it is under 8 px); the parallelogram of the linear approximation (`lin`) = accent,
 * DASHED, no fill; the cell's midpoint (u*, v*) and its image = ink, filled dot.
 *
 * mode 'cells' (12.6): left, the uv-plane with D* and its n × n grid, the selected cell; right, the xy-plane with D, the
 *     images of the grid lines, the exact image of the selected cell and, with `lin`, the parallelogram centred at the image
 *     of the cell's midpoint and spanned by J·(Δu, 0) and J·(0, Δv) (area |∂(x, y)/∂(u, v)(u*, v*)| Δu Δv).
 *
 * Props (defaults): id (required); mode ('cells'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f (a CV id: rotated, parallelogram, hyperbola, elliptic, polar; 'rotated'); n (4; an integer 1 … 16); cell ([1, 1]:
 * [column, row] of the selected cell, 0-BASED, the column counted along u from u₀ and the row along v from v₀; clamped to
 * 0 … n − 1); lin (false); noJ (false); showValue (false). texHtml is set by ChangeLab.astro.
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), as is `mode`; a key left out keeps its value. A new f keeps n and
 * the cell's indices (clamped). A new n without `cell` moves the selection to the cell of the new grid that contains the old
 * cell's midpoint (so the selection stays in place; the learner's n slider does the same); n with `cell` takes the given
 * cell. Values from props and steps are rounded to integers and clamped, never snapped to anything else. A step and the
 * reset button ("איפוס") end any drag. A state set by a step never ticks a task, and a state that already had a task's
 * property when a step or reset made it must be left and found again. The learner picks the substitution from the select
 * "ההחלפה".
 *
 * Tasks (ticked only inside the learner's own click, drag, key, slider, select or toggle):
 *   cv-cell    the learner has selected ≥ 3 different cells since the last step / reset (a cell is counted with its n; the
 *              cell a step, reset or n change put there does not count until the learner selects it again)
 *   cv-refine  the learner raises n to ≥ 12 (with the n slider)
 *   cv-noj     the learner turns `noJ` on and then off again (both by the learner, since the last step / reset)
 *   cv-switch  the learner changes the substitution in the select
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   root `.sim` attributes            data-f (the CV id), data-n, data-cell ("i,j", 0-based), data-noj ("true"/"false")
 *   buttons by role and name: the toggles "הקירוב הלינארי" (lin), "בלי היעקוביאן" (noJ), "הערך המדויק" (showValue), each
 *     with aria-pressed; "איפוס" (reset) and "מסך מלא" (on the xy panel)
 *   [data-control="preset"] select    the substitution "ההחלפה" (option values are the CV ids)
 *   [data-control="n"] input          n (1 … 16, step 1)
 *   [data-panel="uv"] canvas          the uv-plane: a click (or drag) inside D* selects the cell under the pointer
 *   [data-panel="xy"] canvas          the xy-plane: a click (or drag) inside D selects the cell whose image is under it
 *                                     (through the inverse map)
 *     on either canvas, with focus: ←/→ move the selection one column (u) left / right, ↓/↑ one row (v) down / up
 *     (clamped to the grid)
 *   [data-readout=…]                  map (the map, TeX), inverse (the inverse, TeX), region (D* and D, TeX),
 *                                     jac (∂(x, y)/∂(u, v): its formula, the midpoint (u*, v*) and its value there),
 *                                     jinv (∂(u, v)/∂(x, y): its formula, the image (x*, y*) of the midpoint, its value there and
 *                                     the product of the two values, 1),
 *                                     cell (Δu, Δv and Δu Δv), area (the image's area, numerical), jarea
 *                                     (|∂(x, y)/∂(u, v)| Δu Δv at the midpoint), integrand (f and the transformed integrand,
 *                                     TeX), sum (the midpoint sum over the n × n cells, numerical; with noJ the sum without
 *                                     the Jacobian, its text says it is missing), value (only with showValue: the exact value)
 * How to tick each task from Playwright:
 *   cv-cell    focus `[data-panel="uv"]` and press ArrowRight, ArrowUp, ArrowLeft (three new cells for any n ≥ 3), or click
 *              three cells
 *   cv-refine  set `[data-control="n"] input` to 12 (value, then an `input` event)
 *   cv-noj     click the toggle "בלי היעקוביאן" twice
 *   cv-switch  selectOption on `[data-control="preset"] select` to another CV id
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  CV,
  CV_IDS,
  N_MAX,
  N_MIN,
  cellAt,
  cellAtXY,
  cellBox,
  cellImage,
  cellMid,
  changeSum,
  fixCell,
  fixN,
  gridLines,
  imageArea,
  isCvId,
  jAt,
  jinvAt,
  linCell,
  regionImage,
  rescaleCell,
  steps,
  type Cell,
  type CvId,
  type CvTex,
  type Pt,
} from '~/math/changevar';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './ChangeLab.css';

export type ChangeMode = 'cells';

export interface ChangeLabProps {
  id: string;
  mode?: ChangeMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: ChangeMode[];
  /** a CV id */
  f?: string;
  n?: number;
  /** [column, row] of the selected cell, 0-based */
  cell?: readonly [number, number];
  lin?: boolean;
  noJ?: boolean;
  showValue?: boolean;
  tasks?: string[];
  /** set by ChangeLab.astro: the KaTeX HTML of every preset's readout formulas */
  texHtml?: Record<string, Partial<Record<keyof CvTex, string>>>;
}

interface Setup {
  mode: ChangeMode;
  f: CvId;
  n: number;
  cell: Cell;
  lin: boolean;
  noJ: boolean;
  showValue: boolean;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'cv-cell': `בחרו לפחות שלושה תאים שונים (לחיצה באחד המישורים או החצים במקלדת). היכן התמונה של התא גדולה מהתא עצמו והיכן קטנה ממנו, ואיך זה קשור לערך של ${ltr('|∂(x, y)/∂(u, v)|')} בתא?`,
  'cv-refine': `הגדילו את ${ltr('n')} עד ${ltr('12')} לפחות. למה מתקרב הסכום, ומה קורה לתמונה של תא לעומת המקבילית של הקירוב הלינארי?`,
  'cv-noj': 'הדליקו את "בלי היעקוביאן" ואחר כך כבו אותו. כמה השתנה הסכום, ולמה הסכום בלי היעקוביאן אינו האינטגרל על D?',
  'cv-switch': 'בחרו החלפה אחרת. באיזו החלפה היעקוביאן קבוע ובאיזו הוא משתנה מתא לתא, ואיך רואים את זה בגודל התמונות של התאים?',
};

const MODE_LABEL: Record<ChangeMode, string> = { cells: 'תאים' };

const DEFAULT_N = 4;
const DEFAULT_CELL: Cell = [1, 1];
const REFINE_N = 12;
const CELLS_MIN = 3;
const TAU = 2 * Math.PI;

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const cellOf = (v: unknown): Cell | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const coord = (x: number) => {
  if (Number.isNaN(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

/** the plain-text forms of the readout formulas (the fallback when no KaTeX HTML was handed in) */
function plainOf(id: CvId): CvTex {
  const P = CV[id];
  return {
    map: P.map.text,
    inverse: P.inverse.text,
    J: `∂(x, y)/∂(u, v) = ${P.J.text}`,
    Jinv: `∂(u, v)/∂(x, y) = ${P.Jinv.text}`,
    box: `D* = ${P.box.text}`,
    D: P.D.text,
    fxy: `f(x, y) = ${P.fxy.text}`,
    fJ: `f(x(u, v), y(u, v))·|∂(x, y)/∂(u, v)| = ${P.fJ.text}`,
    value: `∬_D f dA = ${P.value.text}${Number.isInteger(P.value.v) ? '' : ` ≈ ${P.value.v.toFixed(3)}`}`,
  };
}

/** a tick label of an angle axis: a multiple of π/4 */
function angleLabel(v: number): string {
  const k = Math.round(v / (Math.PI / 4));
  if (k === 0) return '0';
  const names: Record<number, string> = { 1: 'π/4', 2: 'π/2', 3: '3π/4', 4: 'π', 6: '3π/2', 8: '2π' };
  return names[k] ?? `${k}π/4`;
}

/* ---- canvas helpers */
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
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }, xl: string, yl: string, yAngle = false): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  const yTicks: number[] = [];
  if (yAngle) {
    const step = win.y[1] > 4 ? Math.PI / 2 : Math.PI / 4;
    for (let v = 0; v <= win.y[1] + 1e-9; v += step) yTicks.push(v);
  }
  return makePlot(
    b,
    { min: win.x[0], max: win.x[1], label: xl, ticks: niceTicks(win.x[0], win.x[1], 6), format },
    { min: win.y[0], max: win.y[1], label: yl, ticks: yAngle ? yTicks : niceTicks(win.y[0], win.y[1], 6), format: yAngle ? angleLabel : format },
  );
}

const panelBox = (view: { w: number; h: number }): Box => ({ x: 46, y: 12, w: Math.max(1, view.w - 46 - 14), h: Math.max(1, view.h - 12 - 46) });
const isAngle = (id: CvId) => id === 'elliptic' || id === 'polar';

/** the coordinate axes through the origin, faint, inside the plot */
function originAxes(ctx: CanvasRenderingContext2D, pl: Plot, p: Palette) {
  ctx.save();
  ctx.strokeStyle = withAlpha(p.ink2, 0.5);
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (pl.y.min < 0 && pl.y.max > 0) {
    ctx.moveTo(pl.box.x, pl.py(0));
    ctx.lineTo(pl.box.x + pl.box.w, pl.py(0));
  }
  if (pl.x.min < 0 && pl.x.max > 0) {
    ctx.moveTo(pl.px(0), pl.box.y);
    ctx.lineTo(pl.px(0), pl.box.y + pl.box.h);
  }
  ctx.stroke();
  ctx.restore();
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function ChangeLab(props: ChangeLabProps) {
  const startMode: ChangeMode = props.mode ?? 'cells';
  const modes: ChangeMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const n = fixN(num(props.n) ?? DEFAULT_N);
    return {
      mode: startMode,
      f: isCvId(props.f) ? props.f : 'rotated',
      n,
      cell: fixCell(cellOf(props.cell) ?? DEFAULT_CELL, n),
      lin: props.lin ?? false,
      noJ: props.noJ ?? false,
      showValue: props.showValue ?? false,
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const mounted = useMounted();
  const root = useRef<HTMLDivElement>(null);
  const uvPlot = useRef<Plot | null>(null);
  const xyPlot = useRef<Plot | null>(null);
  const drag = useRef<'uv' | 'xy' | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** cv-cell: the cells ("n:i,j") the learner has selected since the last step / reset */
  const visited = useRef<Set<string>>(new Set());
  /** cv-noj: the learner turned noJ on since the last step / reset */
  const noJOn = useRef(false);

  const RULES: Record<string, Rule> = {
    'cv-cell': { needs: ['cell'], event: true, state: (s) => s.mode === 'cells' && visited.current.size >= CELLS_MIN },
    'cv-refine': { needs: ['n'], state: (s) => s.mode === 'cells' && s.n >= REFINE_N },
    'cv-noj': { needs: ['noJ'], event: true, state: (s, p, prev) => s.mode === 'cells' && p.noJ === false && prev.noJ && noJOn.current },
    'cv-switch': { needs: ['f'], event: true, state: (s, p, prev) => s.mode === 'cells' && p.f !== undefined && p.f !== prev.f },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const rebase = (s: Setup) => {
    visited.current = new Set();
    noJOn.current = false;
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as ChangeMode) ? (st.mode as ChangeMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isCvId(st.f)) next.f = st.f;
        const sn = num(st.n);
        if (sn !== null) next.n = fixN(sn);
        const sc = cellOf(st.cell);
        next.cell = sc ? fixCell(sc, next.n) : next.n !== prev.n ? rescaleCell(prev.cell, prev.n, next.n) : fixCell(prev.cell, next.n);
        next.lin = bool(st.lin) ?? prev.lin;
        next.noJ = bool(st.noJ) ?? prev.noJ;
        next.showValue = bool(st.showValue) ?? prev.showValue;
        drag.current = null;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const pr = CV[s0.f];

  /* ---------------------------------------------------------------- drawing */
  const drawUV = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const P = CV[s.f];
    const pl = planePlot(panelBox(view), P.uvWindow, 'u', 'v', isAngle(s.f));
    uvPlot.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const to = (q: Pt): [number, number] => [pl.px(q[0]), pl.py(q[1])];
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    originAxes(ctx, pl, p);
    const b = P.box;
    const rect: Pt[] = [
      [b.u[0], b.v[0]],
      [b.u[1], b.v[0]],
      [b.u[1], b.v[1]],
      [b.u[0], b.v[1]],
    ];
    polygon(ctx, rect.map(to), { fill: p.deltaBand, alpha: 1 });
    const lines = gridLines(s.f, s.n, 2);
    for (const g of lines) polyline(ctx, g.uv.map(to), withAlpha(p.ink, 0.32), 1);
    polygon(ctx, rect.map(to), { stroke: p.delta, width: 1.8 });
    const [u0, u1, v0, v1] = cellBox(s.f, s.cell[0], s.cell[1], s.n);
    const cellPts: Pt[] = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];
    polygon(ctx, cellPts.map(to), { fill: p.accent, alpha: 0.3, stroke: p.accent, width: 2.6 });
    const m = to(cellMid(s.f, s.cell[0], s.cell[1], s.n));
    if (Math.min(Math.abs(pl.px(u1) - pl.px(u0)), Math.abs(pl.py(v1) - pl.py(v0))) < 8) ring(ctx, m[0], m[1], 11, p.accent);
    dot(ctx, m[0], m[1], 3.8, p.ink, p.paper);
    ctx.restore();
  };

  const drawXY = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const P = CV[s.f];
    const pl = planePlot(panelBox(view), P.xyWindow, 'x', 'y');
    xyPlot.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const to = (q: Pt): [number, number] => [pl.px(q[0]), pl.py(q[1])];
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    originAxes(ctx, pl, p);
    const D = regionImage(s.f, 160).map(to);
    polygon(ctx, D, { fill: p.deltaBand, alpha: 1 });
    for (const g of gridLines(s.f, s.n, 64)) polyline(ctx, g.xy.map(to), withAlpha(p.ink, 0.32), 1);
    polygon(ctx, D, { stroke: p.delta, width: 1.8 });
    const img = cellImage(s.f, s.cell[0], s.cell[1], s.n, 32).map(to);
    polygon(ctx, img, { fill: p.accent, alpha: 0.3, stroke: p.accent, width: 2.6 });
    if (s.lin) polygon(ctx, linCell(s.f, s.cell[0], s.cell[1], s.n).map(to), { stroke: p.accent, width: 1.8, dash: [6, 4] });
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const q of img) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
    }
    const [mu, mv] = cellMid(s.f, s.cell[0], s.cell[1], s.n);
    const m = to(P.map.fn(mu, mv));
    if (Math.min(x1 - x0, y1 - y0) < 8) ring(ctx, m[0], m[1], 11, p.accent);
    dot(ctx, m[0], m[1], 3.8, p.ink, p.paper);
    ctx.restore();
  };

  const cUV = useFigureCanvas(drawUV, { worldWidth: 1, worldHeight: 1, animate: false });
  const cXY = useFigureCanvas(drawXY, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(() => {
    cUV.invalidate();
    cXY.invalidate();
  }, [setup]);

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    for (const id of props.tasks ?? []) {
      const rule = RULES[id];
      if (!rule) continue;
      if (!rule.state(next, patch, prev)) {
        if (!rule.event) held.current.delete(id);
        continue;
      }
      if (!rule.needs.some((key) => key in patch)) continue;
      if (!rule.event && held.current.has(id)) continue;
      markTask(`${props.id}:${id}`);
    }
  };

  /** the learner selects a cell (click, drag or key) */
  const selectCell = (c: Cell) => {
    const s = cur.current;
    const nc = fixCell(c, s.n);
    if (sameCell(nc, s.cell)) return;
    visited.current.add(`${s.n}:${nc[0]},${nc[1]}`);
    apply({ cell: nc });
  };
  const setN = (v: number) => {
    const s = cur.current;
    const n = fixN(v);
    if (n === s.n) return;
    apply({ n, cell: rescaleCell(s.cell, s.n, n) });
  };
  const setNoJ = (on: boolean) => {
    if (on === cur.current.noJ) return;
    if (on) noJOn.current = true;
    apply({ noJ: on });
    if (!on) noJOn.current = false;
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const pick = (panel: 'uv' | 'xy', e: PointerEvent) => {
    const pl = panel === 'uv' ? uvPlot.current : xyPlot.current;
    if (!pl) return;
    const [a, b] = worldOf(pl, e);
    const s = cur.current;
    const c = panel === 'uv' ? cellAt(s.f, s.n, a, b) : cellAtXY(s.f, s.n, a, b);
    if (c) selectCell(c);
  };
  const onDown = (panel: 'uv' | 'xy') => (e: PointerEvent) => {
    drag.current = panel;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pick(panel, e);
  };
  const onMove = (e: PointerEvent) => {
    if (drag.current) pick(drag.current, e);
  };
  const onUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKey = (e: KeyboardEvent) => {
    const s = cur.current;
    const [i, j] = s.cell;
    let c: Cell;
    if (e.key === 'ArrowLeft') c = [i - 1, j];
    else if (e.key === 'ArrowRight') c = [i + 1, j];
    else if (e.key === 'ArrowUp') c = [i, j + 1];
    else if (e.key === 'ArrowDown') c = [i, j - 1];
    else return;
    e.preventDefault();
    selectCell(c);
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  const html = props.texHtml?.[s0.f];
  const plain = plainOf(s0.f);
  /** a stored formula: its KaTeX (from the wrapper) or, without it, its plain text */
  const F = (q: { k: keyof CvTex }) => {
    const h = html?.[q.k];
    return h ? <span class="cl-tex" dir="ltr" dangerouslySetInnerHTML={{ __html: h }} /> : <M>{plain[q.k]}</M>;
  };

  function describe(s: Setup): string {
    const [u, v] = cellMid(s.f, s.cell[0], s.cell[1], s.n);
    return `התא בעמודה ${s.cell[0] + 1} ובשורה ${s.cell[1] + 1} מתוך ${s.n} × ${s.n}, שמרכזו (u, v) = (${coord(u)}, ${coord(v)}): ∂(x, y)/∂(u, v) = ${fmt(jAt(s.f, u, v))}.`;
  }

  const [ci, cj] = s0.cell;
  const [um, vm] = cellMid(s0.f, ci, cj, s0.n);
  const [xm, ym] = pr.map.fn(um, vm);
  const Jm = jAt(s0.f, um, vm);
  const Jim = jinvAt(s0.f, um, vm);
  const [du, dv] = steps(s0.f, s0.n);
  const area = imageArea(s0.f, ci, cj, s0.n, 64);
  const sum = changeSum(s0.f, s0.n, !s0.noJ);
  const nn = `${s0.n} × ${s0.n}`;

  const rows: ComponentChildren[] = [
    <span class="rtl-row" data-readout="map" key="map">
      ההחלפה: <F k="map" />
    </span>,
    <span class="rtl-row" data-readout="inverse" key="inverse">
      ההעתקה ההפוכה: <F k="inverse" />
    </span>,
    <span class="rtl-row" data-readout="region" key="region">
      המלבן <F k="box" /> במישור <M>uv</M> נשלח אל התחום <M>D</M> שבו <F k="D" />
    </span>,
    <span class="rtl-row" data-readout="jac" key="jac">
      <F k="J" />; במרכז התא <M>{`(u*, v*) = (${coord(um)}, ${coord(vm)})`}</M> הערך הוא <M><b>{fmt(Jm)}</b></M>
    </span>,
    <span class="rtl-row" data-readout="jinv" key="jinv">
      <F k="Jinv" />; בתמונת מרכז התא <M>{`(x*, y*) = (${coord(xm)}, ${coord(ym)})`}</M> הערך הוא <M><b>{fmt(Jim)}</b></M>, ומכפלת שני הערכים היא{' '}
      <M><b>{fmt(Jm * Jim)}</b></M>
    </span>,
    <span class="rtl-row" data-readout="cell" key="cell">
      במישור <M>uv</M> צלעות התא הן <M>{`Δu = ${coord(du)}, Δv = ${coord(dv)}`}</M>, ולכן שטחו <M>
        Δu Δv = <b>{fmt(du * dv)}</b>
      </M>
    </span>,
    <span class="rtl-row" data-readout="area" key="area">
      שטח התמונה של התא: <M><b>{fmt(area)}</b></M> (חישוב נומרי)
    </span>,
    <span class="rtl-row" data-readout="jarea" key="jarea">
      ובקירוב הלינארי במרכז התא: <M>
        |∂(x, y)/∂(u, v)| Δu Δv = <b>{fmt(Math.abs(Jm) * du * dv)}</b>
      </M>
    </span>,
    <span class="rtl-row" data-readout="integrand" key="integrand">
      האינטגרנד <F k="fxy" />, ואחרי ההחלפה <F k="fJ" />
    </span>,
    s0.noJ ? (
      <span class="rtl-row" data-readout="sum" key="sum">
        <b>בלי היעקוביאן</b> (חסר המקדם <M>|∂(x, y)/∂(u, v)|</M>), סכום על <M>{nn}</M> התאים בנקודות האמצע: <M>
          Σ f Δu Δv ≈ <b>{fmt(sum)}</b>
        </M>{' '}
        (חישוב נומרי)
      </span>
    ) : (
      <span class="rtl-row" data-readout="sum" key="sum">
        סכום על <M>{nn}</M> התאים בנקודות האמצע: <M>
          Σ f·|∂(x, y)/∂(u, v)| Δu Δv ≈ <b>{fmt(sum)}</b>
        </M>{' '}
        (חישוב נומרי)
      </span>
    ),
  ];
  if (s0.showValue) {
    rows.push(
      <span class="rtl-row" data-readout="value" key="value">
        הערך המדויק: <F k="value" />
      </span>,
    );
  }

  const uvLabel = `המישור u, v בקנה מידה שווה בשני הצירים: המלבן D* = ${pr.box.text} מחולק ל-${nn} תאים, והתא שבעמודה ${ci + 1} ובשורה ${cj + 1} מודגש עם נקודת האמצע שלו. לחצו על תא כדי לבחור אותו; במקלדת: החצים.`;
  const xyLabel = `איור חי: המישור x, y בקנה מידה שווה בשני הצירים, עם התחום D (${pr.D.text}) שהוא התמונה של המלבן בהחלפה ${pr.map.text}, התמונות של קווי הרשת, והתמונה המדויקת של התא הנבחר${s0.lin ? ' עם המקבילית המקווקוות של הקירוב הלינארי סביב תמונת נקודת האמצע' : ''}. שטח התמונה והסכום מחושבים נומרית. לחצו בתוך D כדי לבחור את התא שהתמונה שלו שם; במקלדת: החצים.`;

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

  return (
    <div class="sim" ref={root} data-f={s0.f} data-n={String(s0.n)} data-cell={`${ci},${cj}`} data-noj={String(s0.noJ)}>
      <div class="sim-stage cl-stage ltr-space">
        <div class="cl-panel">
          <canvas
            ref={cUV.canvasRef}
            data-panel="uv"
            tabIndex={0}
            role="img"
            aria-label={uvLabel}
            style={{ cursor: 'pointer' }}
            onKeyDown={onKey}
            onPointerDown={onDown('uv')}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
        </div>
        <div class="cl-panel">
          <canvas
            ref={cXY.canvasRef}
            data-panel="xy"
            tabIndex={0}
            role="img"
            aria-label={xyLabel}
            style={{ cursor: 'pointer' }}
            onKeyDown={onKey}
            onPointerDown={onDown('xy')}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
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
      </div>
      <div class="sim-readout">
        <div class="rtl-q">{rows}</div>
      </div>
      <div class="sim-controls">
        {modes.length > 1 && (
          <div class="group" role="group" aria-label="מה מציג האיור">
            {modes.map((md) => (
              <Toggle key={md} label={MODE_LABEL[md]} on={setup.mode === md} onChange={() => apply({ mode: md })} />
            ))}
          </div>
        )}
        <label class="cl-select" data-control="preset">
          <span class="cl-lab">ההחלפה</span>
          <select
            dir="ltr"
            value={setup.f}
            onChange={(e) => {
              const id = (e.target as HTMLSelectElement).value;
              if (isCvId(id) && id !== cur.current.f) {
                apply({ f: id });
                setLive(describe(cur.current));
              }
            }}
          >
            {CV_IDS.map((id) => (
              <option key={id} value={id}>
                {CV[id].option}
              </option>
            ))}
          </select>
        </label>
        <div class="group" role="group" aria-label="שכבות">
          <Toggle label="הקירוב הלינארי" on={setup.lin} swatch="var(--accent)" onChange={(on) => apply({ lin: on })} />
          <Toggle label="בלי היעקוביאן" on={setup.noJ} onChange={setNoJ} />
          <Toggle label="הערך המדויק" on={setup.showValue} onChange={(on) => apply({ showValue: on })} />
        </div>
        <div class="cl-ctl" data-control="n">
          <Slider label="מספר החלוקות n" value={setup.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(Math.round(v))} onChange={setN} />
        </div>
        <p class="cl-hint">לחצו על תא באחד המישורים כדי לבחור אותו, או הזיזו אותו בחצים כשהאיור בפוקוס.</p>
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
