/**
 * PolarLab (chapter 12.3, double integrals in polar coordinates and the Gaussian integral): two modes. Maths:
 * src/math/polarint.ts, whose STORED closed forms (each region's bounds r₁(θ), r₂(θ), its area, the integrands in x, y and in
 * r, θ, and the exact table PX of ∬_D f dA) give every value a readout calls exact; the polar Riemann sum, I(T)² and the value
 * of a pair outside PX (cardioid or offset with e^{x²+y²}) are numerical probes and say so ("חישוב נומרי"). The plane panel is
 * math space: LTR, x to the right, y up, EQUAL scales on both axes, so a cell is drawn at its true proportions. Sliders for
 * math quantities are `dir="ltr"`. One panel per mode, one canvas; nothing moves by itself (no animation, no play button).
 * Colour and shape code (never colour alone): the region = `--delta-band` fill with a `--delta` boundary; the polar grid =
 * ink, thin, faint; the selected cell = accent, translucent fill with a BOLD accent boundary, its sides labelled Δr and rΔθ
 * (LTR); the ray = accent, thin outside the region and bold inside it, its two ends `--limit` filled dots labelled with their
 * formulas (r = r₁(θ) … r = r₂(θ)); gauss: e^{−(x²+y²)} = a faint accent ramp (alpha ∝ the value), the square [0, T]² =
 * accent, solid, bold; the quarter-disk of radius T = `--pos`, SOLID; the quarter-disk of radius T√2 = `--neg`, DASHED.
 *
 * mode 'grid' (button "רשת קוטבית"): the region (select "התחום": PR ids disk, annulus, half-ring, sector, cardioid,
 *     offset) cut into nt wedges of equal Δθ; in each wedge the ray at its middle angle θ* runs from r₁(θ*) to r₂(θ*) and is
 *     cut into nr equal cells (so a curved boundary becomes a staircase: exactly the cells of the polar Riemann sum). One cell
 *     is selected (click or drag on the panel selects the cell under the pointer, the nearest one outside the region; ↑/↓
 *     move it outward / inward along its wedge, →/← to the next / previous wedge, i.e. θ growing / shrinking). A new nr or nt
 *     keeps the selected cell where it was (its indices are rescaled). With `ray` a ray from the origin at angle θ₀ enters
 *     the region at r₁(θ₀) and leaves at r₂(θ₀). The integrand from the select "הפונקציה" (PF ids one, r, exp, inv, 2x-y,
 *     x2; `inv` = 1/(x² + y²) is offered only on annulus and half-ring, the regions away from the origin: a region change or
 *     a step that would pair inv with another region sets f to 'one').
 * mode 'gauss' (button "אינטגרל גאוס"): the first quadrant [0, 3.2]²: the faint shading of e^{−(x²+y²)}, the square [0, T]²,
 *     the quarter-disks of radius T and T√2. T by slider, drag on the panel (T = the larger coordinate of the pointer) or
 *     ←/→ (0.05).
 *
 * Props (defaults): id (required); mode ('grid'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * grid: region ('disk'), f ('one'), nr (4; integer 1 … 24), nt (12; integer 1 … 48), ray (null = off, or θ₀ in radians,
 * clamped to the region's [α, β]), noR (false), showValue (false). gauss: T (1; 0.3 … 3), showValue (false; one key for both
 * modes). Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; `ray: null` turns the
 * ray off. Values from props and steps are clamped to their ranges (nr, nt also rounded to integers) but never snapped to
 * the learner's grids (the learner's ray slider moves by 1°, T by 0.05). cell ([i, j], the selected cell, 0-based: i the
 * radial index, 0 = the innermost cell of its wedge; j the angular index, 0 = the first wedge from α; integers, clamped to
 * the current grid 0 … nr − 1, 0 … nt − 1; default i = min(1, nr − 1), j = ⌊nt/8⌋: on disk, nr 4, nt 12 that is
 * 0.5 ≤ r ≤ 1, π/6 ≤ θ ≤ π/3). A step with `cell` selects exactly that cell, clamped to the grid AFTER the step's own nr /
 * nt; a step without `cell` that changes nr / nt rescales the cell's indices so it stays where it was (as the learner's
 * sliders do), and one that changes the region without `cell` returns to the default cell; the learner's region change
 * keeps the indices. Reset returns to the prop `cell` (or the default). A step and "איפוס" end any drag.
 * A state set by a step never ticks a task, and a state that already had a task's property when a step or reset made it
 * must be left and found again.
 * TRAP for lesson writers (the default state): on the disk of radius 2 with f = 1 the sum without r is the SAME 4π
 * (∫₀² dr = ∫₀² r dr = 2). To show the slip by `noR`, use another integrand or region (annulus with f = 1: 2π vs 3π).
 *
 * Tasks (ticked only inside the learner's own click, drag, key, slider, select or toggle):
 *   grid:  gr-refine (nr ≥ 12 and nt ≥ 24), gr-cell (the learner moves the selected cell (click, drag or arrow key) to the
 *          outer zone r_mid ≥ 0.8 R after it has been in the inner zone r_mid ≤ 0.5 R, or back, since the last step / reset /
 *          region change; r_mid = the cell's middle radius, R = r₂(θ*) the outer end of its wedge's ray; the state a step or
 *          reset made counts as visited. Reachable on disk, sector, cardioid, offset (r₁ = 0); on annulus and half-ring
 *          r_mid ≥ 1 = 0.5 R is never in the inner zone), gr-ray (region cardioid or offset, the ray on: the learner's slider
 *          moves it ≥ 45° away from where it was when it was turned on or when the last step / reset / region change set it),
 *          gr-nor (the learner turns noR on and then off again)
 *   gauss: ga-grow (T ≥ 2.5)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "רשת קוטבית", "אינטגרל גאוס"; grid: the toggles "קרן מהראשית" (ray),
 *     "בלי הגורם r" (noR), "הערך המדויק" (showValue); gauss: the toggle "הגבול" (showValue); "איפוס" (reset, on the canvas).
 *     Toggles carry aria-pressed.
 *   [data-control="region"] select    grid: the region "התחום" (option values PR ids)
 *   [data-control="f"] select         grid: the integrand "הפונקציה" (option values PF ids, the offered ones only)
 *   [data-control="nr"] input         grid: nr (1 … 24, step 1): cells along each wedge's ray
 *   [data-control="nt"] input         grid: nt (1 … 48, step 1): wedges
 *   [data-control="ray"] input        grid, only while the ray is on: θ₀ IN DEGREES (the region's α … β in degrees, step 1)
 *   [data-control="T"] input          gauss: T (0.3 … 3, step 0.05)
 *   canvas                            grid: click / drag selects a cell; ↑/↓ move it outward / inward, →/← to the next /
 *                                     previous wedge. gauss: drag sets T; ←/→ change T by 0.05
 *   [data-readout=…]                  grid: region (the polar description), integrand (f in x, y and f · r in r, θ; with noR
 *                                     f alone, "בלי הגורם r"), cell (the selected cell's r- and θ-range), cell-area (½(b² −
 *                                     a²)Δθ and r_mid·Δr·Δθ with numbers, equal), sum (the polar Riemann sum and the number of
 *                                     cells, "חישוב נומרי"; with noR labelled "חסר הגורם r"), value (with showValue: the exact
 *                                     PX value, or "חישוב נומרי" for a pair outside PX), ray (while the ray is on: θ₀, r₁(θ₀),
 *                                     r₂(θ₀))
 *                                     gauss: T, inner ((π/4)(1 − e^(−T²)), exact), square (I(T)², numerical), outer
 *                                     ((π/4)(1 − e^(−2T²)), exact), chain (the three numbers with ≤), limit (with showValue:
 *                                     π/4 and ∫₀^∞ e^(−x²) dx = √π/2)
 *   How e2e ticks each task: gr-refine: set [data-control="nr"] to 12 and [data-control="nt"] to 24 (value + input event);
 *     gr-cell (default disk, nr 4: the selected cell i = 1 is inner): focus the canvas and press ArrowUp twice (i = 3,
 *     r_mid = 1.75 ≥ 1.6); gr-ray: choose region cardioid, click "קרן מהראשית" (the learner's toggle starts the ray at 60° on a
 *     full turn, at the middle of [α, β] otherwise: cardioid 60°, offset 90°), set [data-control="ray"] 45° or more away
 *     (cardioid: 120; offset: 30); gr-nor: click
 *     "בלי הגורם r" twice; ga-grow: set [data-control="T"] to 2.5.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  GAUSS_HALF,
  GAUSS_LIMIT,
  GAUSS_WINDOW,
  NR_MAX,
  NR_MIN,
  NT_MAX,
  NT_MIN,
  PF,
  PR,
  REGION_IDS,
  T_MAX,
  T_MIN,
  T_STEP,
  boundary,
  cellArea,
  cellAt,
  cellIndexAt,
  cells,
  exactValue,
  fnsFor,
  gaussQuarter,
  gaussSquare,
  innerBoundary,
  isFnId,
  isRegionId,
  numericValue,
  offered,
  polarSum,
  rMid,
  type FnId,
  type RegionId,
} from '~/math/polarint';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './PolarLab.css';

export type PolarMode = 'grid' | 'gauss';

export interface PolarLabProps {
  id: string;
  mode?: PolarMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: PolarMode[];
  /** a PR id */
  region?: string;
  /** a PF id */
  f?: string;
  nr?: number;
  nt?: number;
  /** null (off) or θ₀ in radians */
  ray?: number | null;
  noR?: boolean;
  showValue?: boolean;
  T?: number;
  /** the selected cell [i (radial, 0 = innermost), j (wedge, 0 = the first from α)] */
  cell?: readonly [number, number];
  tasks?: string[];
}

interface Setup {
  mode: PolarMode;
  region: RegionId;
  f: FnId;
  nr: number;
  nt: number;
  /** the selected cell: [i (outward), j (wedge)] */
  cell: readonly [number, number];
  ray: number | null;
  noR: boolean;
  showValue: boolean;
  T: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'gr-refine': 'הגדילו את מספר התאים לאורך כל קרן ל-12 לפחות ואת מספר הגזרות ל-24 לפחות. למה מתקרב סכום רימן הקוטבי?',
  'gr-cell': 'העבירו את התא המסומן מליד הראשית אל ליד השפה החיצונית, או הפוך (לחיצה על תא, גרירה או החצים). מה קורה לשטח התא, ולמה?',
  'gr-ray': `בקרדיואידה או בעיגול המוזז, הדליקו את הקרן מהראשית וסובבו אותה ב-${ltr('45°')} לפחות. איפה היא נכנסת לתחום ואיפה היא יוצאת ממנו?`,
  'gr-nor': 'הדליקו את "בלי הגורם r" וכבו אותו שוב. מה משתנה בסכום, ולמה?',
  'ga-grow': `הגדילו את ${ltr('T')} עד ${ltr('2.5')} לפחות. מה קורה לשלושת המספרים?`,
};

const MODE_LABEL: Record<PolarMode, string> = { grid: 'רשת קוטבית', gauss: 'אינטגרל גאוס' };

const DEFAULT_NR = 4;
const DEFAULT_NT = 12;
const DEFAULT_T = 1;
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const RAY_TURN = Math.PI / 4;
const T_GROW = 2.5;
const INNER = 0.5;
const OUTER = 0.8;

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
const fixNr = (v: number) => clamp(Math.round(v), NR_MIN, NR_MAX);
const fixNt = (v: number) => clamp(Math.round(v), NT_MIN, NT_MAX);
const fixT = (v: number) => clamp(v, T_MIN, T_MAX);
const fixRay = (region: RegionId, v: number) => clamp(v, PR[region].alpha.value, PR[region].beta.value);
/** where the learner's toggle turns the ray on: 60° on a full turn (θ = π is the cardioid's cusp, where r₁ = r₂ = 0),
 *  else the middle of [α, β] */
const rayStart = (region: RegionId) => {
  const g = PR[region];
  return g.beta.value - g.alpha.value > 6 ? Math.PI / 3 : (g.alpha.value + g.beta.value) / 2;
};
const defaultCell = (nr: number, nt: number): readonly [number, number] => [Math.min(1, nr - 1), Math.min(nt - 1, Math.floor(nt / 8))];
/** keep the selected cell where it was when the grid changes */
const rescale = (k: number, n0: number, n1: number) => clamp(Math.floor(((k + 0.5) / n0) * n1), 0, n1 - 1);
/** a [i, j] pair from a prop or a step, clamped to the grid; null when it is not a pair of numbers */
const cellOf = (v: unknown, nr: number, nt: number): readonly [number, number] | null =>
  Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number' && Number.isFinite(v[0]) && Number.isFinite(v[1])
    ? [clamp(Math.round(v[0]), 0, nr - 1), clamp(Math.round(v[1]), 0, nt - 1)]
    : null;
const fixF = (region: RegionId, f: FnId): FnId => (offered(region, f) ? f : 'one');
type Zone = 'in' | 'out' | null;
function zoneOf(s: Setup): Zone {
  const c = cellAt(s.region, s.nr, s.nt, s.cell[0], s.cell[1]);
  if (!(c.r2 > 0)) return null;
  const rm = rMid(c.rIn, c.rOut);
  if (rm <= INNER * c.r2 + 1e-9) return 'in';
  if (rm >= OUTER * c.r2 - 1e-9) return 'out';
  return null;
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
function polyPath(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) {
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
}

/** a plane panel: a plot whose two axes have the same scale, centred in `box` */
function planePlot(box: Box, win: { x: readonly [number, number]; y: readonly [number, number] }): Plot {
  const xs = win.x[1] - win.x[0];
  const ys = win.y[1] - win.y[0];
  const s = Math.min(box.w / xs, box.h / ys);
  const w = xs * s;
  const h = ys * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  const format = (v: number) => minus(String(Number(v.toFixed(2))));
  return makePlot(b, { min: win.x[0], max: win.x[1], label: 'x', ticks: niceTicks(win.x[0], win.x[1], 6), format }, { min: win.y[0], max: win.y[1], label: 'y', ticks: niceTicks(win.y[0], win.y[1], 6), format });
}

/** the annular sector [rIn, rOut] × [th0, th1] as a path (screen: y down, so the canvas angle is −θ) */
function sectorPath(ctx: CanvasRenderingContext2D, pl: Plot, rIn: number, rOut: number, th0: number, th1: number) {
  const ox = pl.px(0);
  const oy = pl.py(0);
  const k = pl.box.w / (pl.x.max - pl.x.min);
  ctx.moveTo(ox + rIn * k * Math.cos(th0), oy - rIn * k * Math.sin(th0));
  ctx.lineTo(ox + rOut * k * Math.cos(th0), oy - rOut * k * Math.sin(th0));
  ctx.arc(ox, oy, Math.max(0, rOut * k), -th0, -th1, true);
  ctx.lineTo(ox + rIn * k * Math.cos(th1), oy - rIn * k * Math.sin(th1));
  if (rIn > 0) ctx.arc(ox, oy, rIn * k, -th1, -th0, false);
  ctx.closePath();
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function PolarLab(props: PolarLabProps) {
  const startMode: PolarMode = props.mode ?? 'grid';
  const modes: PolarMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const region: RegionId = isRegionId(props.region) ? props.region : 'disk';
    const f: FnId = fixF(region, isFnId(props.f) ? props.f : 'one');
    const nr = fixNr(num(props.nr) ?? DEFAULT_NR);
    const nt = fixNt(num(props.nt) ?? DEFAULT_NT);
    const ray = num(props.ray);
    return {
      mode: startMode,
      region,
      f,
      nr,
      nt,
      cell: cellOf(props.cell, nr, nt) ?? defaultCell(nr, nt),
      ray: ray === null ? null : fixRay(region, ray),
      noR: props.noR ?? false,
      showValue: props.showValue ?? false,
      T: fixT(num(props.T) ?? DEFAULT_T),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef(false);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** gr-cell: the zones the selected cell has been in since the last step / reset / region change */
  const visited = useRef<Set<'in' | 'out'>>(new Set());
  /** gr-ray: the ray's angle when it was turned on or set by a step / reset / region change */
  const rayAnchor = useRef<number | null>(null);
  /** gr-nor: the learner turned noR on (and has not yet turned it off) */
  const norOn = useRef(false);

  const RULES: Record<string, Rule> = {
    'gr-refine': { needs: ['nr', 'nt'], state: (s) => s.mode === 'grid' && s.nr >= 12 && s.nt >= 24 },
    'gr-cell': {
      needs: ['cell'],
      event: true,
      // only a move of the cell itself: a new nr, nt or region carries the cell along but is not a move
      state: (s, patch) => {
        if (s.mode !== 'grid' || 'nr' in patch || 'nt' in patch || 'region' in patch) return false;
        const z = zoneOf(s);
        return (z === 'in' && visited.current.has('out')) || (z === 'out' && visited.current.has('in'));
      },
    },
    'gr-ray': {
      needs: ['ray'],
      event: true,
      state: (s) => s.mode === 'grid' && (s.region === 'cardioid' || s.region === 'offset') && s.ray !== null && rayAnchor.current !== null && Math.abs(s.ray - rayAnchor.current) >= RAY_TURN - 1e-9,
    },
    'gr-nor': { needs: ['noR'], event: true, state: (s, patch, prev) => s.mode === 'grid' && patch.noR === false && prev.noR && norOn.current },
    'ga-grow': { needs: ['T'], state: (s) => s.mode === 'gauss' && s.T >= T_GROW - 1e-9 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const resetVisited = (s: Setup) => {
    const z = zoneOf(s);
    visited.current = new Set(z ? [z] : []);
  };
  const rebase = (s: Setup) => {
    resetVisited(s);
    rayAnchor.current = s.ray;
    norOn.current = false;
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as PolarMode) ? (st.mode as PolarMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isRegionId(st.region)) next.region = st.region;
        if (isFnId(st.f)) next.f = st.f;
        next.f = fixF(next.region, next.f);
        const snr = num(st.nr);
        const snt = num(st.nt);
        if (snr !== null) next.nr = fixNr(snr);
        if (snt !== null) next.nt = fixNt(snt);
        const sc = cellOf(st.cell, next.nr, next.nt);
        if (sc) next.cell = sc;
        else if (next.region !== prev.region) next.cell = defaultCell(next.nr, next.nt);
        else next.cell = [rescale(prev.cell[0], prev.nr, next.nr), rescale(prev.cell[1], prev.nt, next.nt)];
        if ('ray' in st) {
          const r = num(st.ray);
          next.ray = r === null ? null : fixRay(next.region, r);
        } else if (next.ray !== null) next.ray = fixRay(next.region, next.ray);
        next.noR = bool(st.noR) ?? prev.noR;
        next.showValue = bool(st.showValue) ?? prev.showValue;
        const sT = num(st.T);
        if (sT !== null) next.T = fixT(sT);
        drag.current = false;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* ---------------------------------------------------------------- drawing */
  const panel = (view: { w: number; h: number }): Box => ({ x: 46, y: 10, w: Math.max(1, view.w - 58), h: Math.max(1, view.h - 50) });

  const drawGrid = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const g = PR[s.region];
    const pl = planePlot(panel(view), g.window);
    plotRef.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    const k = pl.box.w / (pl.x.max - pl.x.min);
    const toS = (q: readonly [number, number]): [number, number] => [pl.px(q[0]), pl.py(q[1])];
    const ox = pl.px(0);
    const oy = pl.py(0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    line(ctx, pl.px(pl.x.min), oy, pl.px(pl.x.max), oy, withAlpha(p.ink2, 0.5), 1);
    line(ctx, ox, pl.py(pl.y.min), ox, pl.py(pl.y.max), withAlpha(p.ink2, 0.5), 1);

    // the region: fill (with its hole) and boundary
    const outer = boundary(s.region).map(toS);
    const hole = innerBoundary(s.region)?.map(toS) ?? null;
    ctx.save();
    ctx.beginPath();
    polyPath(ctx, outer);
    if (hole) polyPath(ctx, hole);
    ctx.fillStyle = p.deltaBand;
    ctx.fill('evenodd');
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // the polar grid: every cell of the staircase, thin
    ctx.save();
    ctx.strokeStyle = withAlpha(p.ink, 0.38);
    ctx.lineWidth = s.nr * s.nt > 400 ? 0.7 : 1;
    ctx.beginPath();
    for (const c of cells(s.region, s.nr, s.nt)) {
      if (c.rOut - c.rIn <= 0) continue;
      sectorPath(ctx, pl, c.rIn, c.rOut, c.th0, c.th1);
    }
    ctx.stroke();
    ctx.restore();

    // the selected cell, its sides labelled Δr and rΔθ
    const sc = cellAt(s.region, s.nr, s.nt, s.cell[0], s.cell[1]);
    if (sc.rOut - sc.rIn > 0) {
      ctx.save();
      ctx.beginPath();
      sectorPath(ctx, pl, sc.rIn, sc.rOut, sc.th0, sc.th1);
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = p.accent;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (sc.rOut - sc.rIn > 0) {
      const font = `700 12px ${p.fontUi}`;
      // Δr: beside the radial side at θ₀, pushed to the clockwise side
      const rm = rMid(sc.rIn, sc.rOut);
      const ax = ox + rm * k * Math.cos(sc.th0);
      const ay = oy - rm * k * Math.sin(sc.th0);
      const nx = Math.sin(sc.th0);
      const ny = Math.cos(sc.th0);
      haloText(ctx, p, 'Δr', ax + nx * 14, ay + ny * 14, { font, color: p.accent });
      // rΔθ: outside the outer arc at the middle angle
      const bx = ox + (sc.rOut * k + 14) * Math.cos(sc.thMid);
      const by = oy - (sc.rOut * k + 14) * Math.sin(sc.thMid);
      haloText(ctx, p, 'rΔθ', bx, by, { font, color: p.accent });
    }

    // the ray from the origin
    if (s.ray !== null) {
      const th = s.ray;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const far = 2 * Math.max(Math.abs(pl.x.min), Math.abs(pl.x.max), Math.abs(pl.y.min), Math.abs(pl.y.max));
      const r1 = g.r1.f(th);
      const r2 = g.r2.f(th);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      line(ctx, ox, oy, ox + far * k * c, oy - far * k * sn, p.accent, 1.3);
      line(ctx, ox + r1 * k * c, oy - r1 * k * sn, ox + r2 * k * c, oy - r2 * k * sn, p.accent, 3.4);
      ctx.restore();
      const font = `600 12px ${p.fontUi}`;
      const lab = (r: number, text: string, out: boolean) => {
        const x = ox + r * k * c;
        const y = oy - r * k * sn;
        dot(ctx, x, y, 5, p.limit, p.paper);
        // labels beside the ray (perpendicular), the outer one on the other side of the inner one
        const side = out ? 1 : -1;
        const lx = x + side * sn * 16 + (out ? c * 10 : 0);
        const ly = y + side * c * 16 - (out ? sn * 10 : 0);
        haloText(ctx, p, text, lx, ly, { font, color: p.limit, align: 'center' });
      };
      lab(r1, `r = ${g.r1.text}`, false);
      if (r2 > r1) lab(r2, `r = ${g.r2.text}`, true);
    }
    dot(ctx, ox, oy, 3.2, p.ink, p.paper);
  };

  const drawGauss = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const W = GAUSS_WINDOW;
    const pl = planePlot(panel(view), { x: [0, W], y: [0, W] });
    plotRef.current = pl;
    // the shading of e^{−(x²+y²)}: a single-hue ramp of accent, alpha ∝ the value
    const n = 64;
    const h = W / n;
    const cw = pl.box.w / n;
    ctx.save();
    ctx.fillStyle = p.accent;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = (i + 0.5) * h;
        const y = (j + 0.5) * h;
        const a = 0.42 * Math.exp(-(x * x + y * y));
        if (a < 0.004) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(pl.box.x + i * cw, pl.py((j + 1) * h), cw + 0.5, cw + 0.5);
      }
    }
    ctx.restore();
    drawAxes(ctx, pl, p, { grid: false });
    const k = pl.box.w / W;
    const ox = pl.px(0);
    const oy = pl.py(0);
    const T = s.T;
    const quarter = (R: number, color: string, dash: number[]) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(ox + R * k, oy);
      ctx.arc(ox, oy, R * k, 0, -Math.PI / 2, true);
      ctx.stroke();
      ctx.restore();
    };
    quarter(T, p.pos, []);
    quarter(T * Math.SQRT2, p.neg, [8, 6]);
    // the square [0, T]²
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.strokeRect(ox, pl.py(T), T * k, T * k);
    ctx.restore();
    dot(ctx, ox + T * k, pl.py(T), 4.6, p.accent, p.paper);
    const font = `700 12px ${p.fontUi}`;
    // the corner's label: to its right, or to its left near the window's right edge
    const right = T < 0.7 * W;
    haloText(ctx, p, '(T, T)', ox + T * k + (right ? 8 : -8), pl.py(T) - 12, { font, color: p.accent, align: right ? 'left' : 'right' });
    // the radii, labelled on their arcs at 75°, inside the window
    const lab = (R: number, text: string, color: string, ang: number) => {
      const x = ox + R * k * Math.cos(ang);
      const y = oy - R * k * Math.sin(ang);
      if (x > pl.box.x + pl.box.w - 4 || y < pl.box.y + 4) return;
      haloText(ctx, p, text, x + 8, y - 8, { font, color, align: 'left' });
    };
    lab(T, 'r = T', p.pos, 75 * DEG);
    // the larger arc leaves the window through its top for T√2 > 0.9 W / sin 75°: label it lower down, at height 0.9 W
    const R2 = T * Math.SQRT2;
    lab(R2, 'r = T√2', p.neg, R2 * Math.sin(75 * DEG) < W * 0.9 ? 75 * DEG : Math.asin((W * 0.9) / R2));
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'grid') drawGrid(ctx, p, view);
    else drawGauss(ctx, p, view);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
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
  const aspect = narrow ? 0.95 : setup.mode === 'gauss' ? 1.15 : 1.3;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if ('region' in patch && patch.region !== prev.region) {
      resetVisited(next);
      rayAnchor.current = next.ray;
    }
    if ('ray' in patch && prev.ray === null && next.ray !== null) rayAnchor.current = next.ray;
    if ('ray' in patch && next.ray === null) rayAnchor.current = null;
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
    // after the check: the zone reached now counts for a later move
    const z = zoneOf(next);
    if (z) visited.current.add(z);
    if ('noR' in patch) norOn.current = next.noR;
  };

  const setCell = (i: number, j: number) => {
    const c = cur.current;
    const ni = clamp(i, 0, c.nr - 1);
    const nj = clamp(j, 0, c.nt - 1);
    if (ni !== c.cell[0] || nj !== c.cell[1]) apply({ cell: [ni, nj] });
  };
  const setGrid = (nr: number, nt: number) => {
    const c = cur.current;
    const a = fixNr(nr);
    const b = fixNt(nt);
    if (a === c.nr && b === c.nt) return;
    apply({ nr: a, nt: b, cell: [rescale(c.cell[0], c.nr, a), rescale(c.cell[1], c.nt, b)] });
  };
  const setRegion = (id: RegionId) => {
    const c = cur.current;
    if (id === c.region) return;
    apply({ region: id, f: fixF(id, c.f), cell: [clamp(c.cell[0], 0, c.nr - 1), clamp(c.cell[1], 0, c.nt - 1)], ray: c.ray === null ? null : fixRay(id, c.ray) });
  };
  const setT = (v: number) => {
    const nv = fixT(roundTo(v, T_STEP));
    if (nv !== cur.current.T) apply({ T: nv });
  };

  /* ---------------------------------------------------------------- pointer */
  const worldOf = (pl: Plot, e: PointerEvent): [number, number] => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const pointAt = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl) return;
    const [x, y] = worldOf(pl, e);
    const c = cur.current;
    if (c.mode === 'grid') {
      const q = cellIndexAt(c.region, c.nr, c.nt, x, y);
      setCell(q.i, q.j);
    } else setT(Math.max(x, y));
  };
  const onPointerDown = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl) return;
    const b = pl.box;
    if (e.offsetX < b.x - 6 || e.offsetX > b.x + b.w + 6 || e.offsetY < b.y - 6 || e.offsetY > b.y + b.h + 6) return;
    drag.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointAt(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) pointAt(e);
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    if (c.mode === 'grid') {
      if (k === 'ArrowUp') setCell(c.cell[0] + 1, c.cell[1]);
      else if (k === 'ArrowDown') setCell(c.cell[0] - 1, c.cell[1]);
      else if (k === 'ArrowRight') setCell(c.cell[0], c.cell[1] + 1);
      else if (k === 'ArrowLeft') setCell(c.cell[0], c.cell[1] - 1);
      else return;
    } else if (k === 'ArrowRight' || k === 'ArrowLeft') setT(c.T + (k === 'ArrowRight' ? T_STEP : -T_STEP));
    else return;
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  /** "r = 1 + cos θ = 1.5", or "r = 2" for a constant bound */
  const boundText = (text: string, v: number) => (Number.isFinite(Number(text)) ? `r = ${text}` : `r = ${text} = ${coord(v)}`);

  function describe(s: Setup): string {
    if (s.mode === 'grid') {
      const c = cellAt(s.region, s.nr, s.nt, s.cell[0], s.cell[1]);
      return `התא ${coord(c.rIn)} ≤ r ≤ ${coord(c.rOut)}, ${coord(c.th0)} ≤ θ ≤ ${coord(c.th1)}: שטח ${fmt(cellArea(c.rIn, c.rOut, c.th1 - c.th0), 4)}. הסכום ${fmt(polarSum(s.region, s.f, s.nr, s.nt, !s.noR), 4)}.`;
    }
    return `T = ${coord(s.T)}: ${fmt(gaussQuarter(s.T), 4)} ≤ ${fmt(gaussSquare(s.T), 4)} ≤ ${fmt(gaussQuarter(s.T * Math.SQRT2), 4)}.`;
  }

  const g = PR[setup.region];
  const fn = PF[setup.f];
  const label =
    setup.mode === 'grid'
      ? `איור חי: התחום ${g.text}, בקוטביות ${g.desc}, מחולק ל-${setup.nt} גזרות ובכל גזרה ל-${setup.nr} תאים לאורך הקרן שבאמצע הגזרה. תא אחד מסומן, וצלעותיו מסומנות Δr ו-rΔθ.${setup.ray !== null ? ' קרן מהראשית נכנסת לתחום ב-r₁(θ) ויוצאת ממנו ב-r₂(θ).' : ''} סכום רימן הקוטבי מחושב נומרית.`
      : `איור חי: הרביע הראשון עם הצללה של e^(−(x² + y²)), הריבוע [0, T]² ושני רבעי עיגול: ברדיוס T בקו מלא וברדיוס T√2 בקו מקווקו. הריבוע כלוא בין שני רבעי העיגול, ולכן גם האינטגרל עליו. האינטגרל על הריבוע מחושב נומרית.`;

  let readout: ComponentChildren;
  if (setup.mode === 'grid') {
    const c = cellAt(setup.region, setup.nr, setup.nt, setup.cell[0], setup.cell[1]);
    const dth = c.th1 - c.th0;
    const dr = c.rOut - c.rIn;
    const rm = rMid(c.rIn, c.rOut);
    const sum = polarSum(setup.region, setup.f, setup.nr, setup.nt, !setup.noR);
    const ex = exactValue(setup.region, setup.f);
    const withR = fn.polarText === '1' ? 'r' : `(${fn.polarText}) · r`;
    readout = (
      <>
        <span class="rtl-row" data-readout="region">
          התחום בקוטביות: <M>{g.desc}</M>
        </span>
        <span class="rtl-row" data-readout="integrand">
          <M>f(x, y) = {fn.text}</M>
          {setup.noR ? (
            <>
              ; בקוטביות בלי הגורם <M>r</M>: <M>{fn.polarText}</M>
            </>
          ) : (
            <>
              ; בקוטביות, כפול הגורם <M>r</M>: <M>{withR}</M>
            </>
          )}
        </span>
        <span class="rtl-row" data-readout="cell">
          התא המסומן: <M>{coord(c.rIn)} ≤ r ≤ {coord(c.rOut)}</M> ו-<M>{coord(c.th0)} ≤ θ ≤ {coord(c.th1)}</M>, כלומר <M>Δr = {coord(dr)}</M> ו-<M>Δθ = {coord(dth)}</M>
        </span>
        <span class="rtl-row" data-readout="cell-area">
          שטח התא: <M>½({coord(c.rOut)}² − {coord(c.rIn)}²) · {coord(dth)} = <b>{fmt(cellArea(c.rIn, c.rOut, dth), 4)}</b></M>; רדיוס האמצע כפול <M>Δr Δθ</M>: <M>{coord(rm)} · {coord(dr)} · {coord(dth)} = <b>{fmt(rm * dr * dth, 4)}</b></M>
        </span>
        <span class="rtl-row" data-readout="sum">
          {setup.noR ? 'הסכום בלי הגורם r (חסר הגורם r)' : 'סכום רימן הקוטבי'} על <M>{setup.nr * setup.nt}</M> תאים: <M><b>{fmt(sum, 4)}</b></M> (חישוב נומרי)
        </span>
        {setup.showValue && (
          <span class="rtl-row" data-readout="value">
            {ex ? (
              <>
                הערך המדויק: <M>∬ f dA = {ex.text} ≈ <b>{fmt(ex.value, 4)}</b></M>
              </>
            ) : (
              <>
                הערך: <M>∬ f dA ≈ <b>{fmt(numericValue(setup.region, setup.f), 4)}</b></M> (חישוב נומרי)
              </>
            )}
          </span>
        )}
        {setup.ray !== null && (
          <span class="rtl-row" data-readout="ray">
            הקרן בזווית <M>θ₀ = {coord(setup.ray)}</M> נכנסת לתחום ב-<M>{boundText(g.r1.text, g.r1.f(setup.ray))}</M> ויוצאת ממנו ב-<M>{boundText(g.r2.text, g.r2.f(setup.ray))}</M>
          </span>
        )}
      </>
    );
  } else {
    const T = setup.T;
    const lo = gaussQuarter(T);
    const mid = gaussSquare(T);
    const hi = gaussQuarter(T * Math.SQRT2);
    readout = (
      <>
        <span class="q" data-readout="T">
          <M>
            T = <b>{coord(T)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="inner">
          על רבע העיגול ברדיוס <M>T</M> (מדויק): <M>(π/4)(1 − e^(−T²)) = <b>{fmt(lo, 4)}</b></M>
        </span>
        <span class="rtl-row" data-readout="square">
          על הריבוע: <M>I(T)² = (∫₀ᵀ e^(−x²) dx)² = <b>{fmt(mid, 4)}</b></M> (חישוב נומרי)
        </span>
        <span class="rtl-row" data-readout="outer">
          על רבע העיגול ברדיוס <M>T√2</M> (מדויק): <M>(π/4)(1 − e^(−2T²)) = <b>{fmt(hi, 4)}</b></M>
        </span>
        <span class="q" data-readout="chain">
          <M>
            {fmt(lo, 4)} ≤ {fmt(mid, 4)} ≤ {fmt(hi, 4)}
          </M>
        </span>
        {setup.showValue && (
          <span class="rtl-row" data-readout="limit">
            שני הקצוות שואפים ל-<M>{GAUSS_LIMIT.text} ≈ {fmt(GAUSS_LIMIT.value, 4)}</M>, ולכן <M>∫₀^∞ e^(−x²) dx = {GAUSS_HALF.text} ≈ {fmt(GAUSS_HALF.value, 4)}</M>
          </span>
        )}
      </>
    );
  }

  const degOf = (rad: number) => rad / DEG;
  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor="crosshair"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
        drag.current = false;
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
          {setup.mode === 'grid' && (
            <>
              <label class="pl-select" data-control="region">
                <span class="pl-lab">התחום</span>
                <select
                  value={setup.region}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isRegionId(id) && id !== cur.current.region) {
                      setRegion(id);
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {REGION_IDS.map((id) => (
                    <option key={id} value={id}>
                      {PR[id].text}
                    </option>
                  ))}
                </select>
              </label>
              <label class="pl-select" data-control="f">
                <span class="pl-lab">הפונקציה</span>
                <select
                  dir="ltr"
                  value={setup.f}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isFnId(id) && id !== cur.current.f && offered(cur.current.region, id)) {
                      apply({ f: id });
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {fnsFor(setup.region).map((id) => (
                    <option key={id} value={id}>
                      {`f = ${PF[id].text}`}
                    </option>
                  ))}
                </select>
              </label>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="קרן מהראשית" on={setup.ray !== null} swatch="var(--accent)" onChange={(on) => apply({ ray: on ? rayStart(cur.current.region) : null })} />
                <Toggle label="בלי הגורם r" on={setup.noR} onChange={(on) => apply({ noR: on })} />
                <Toggle label="הערך המדויק" on={setup.showValue} onChange={(on) => apply({ showValue: on })} />
              </div>
              <div class="pl-ctl" data-control="nr">
                <Slider label="תאים לאורך כל קרן" value={setup.nr} min={NR_MIN} max={NR_MAX} step={1} format={(v) => String(Math.round(v))} onChange={(v) => setGrid(v, cur.current.nt)} />
              </div>
              <div class="pl-ctl" data-control="nt">
                <Slider label="גזרות" value={setup.nt} min={NT_MIN} max={NT_MAX} step={1} format={(v) => String(Math.round(v))} onChange={(v) => setGrid(cur.current.nr, v)} />
              </div>
              {setup.ray !== null && (
                <div class="pl-ctl" data-control="ray">
                  <Slider
                    label="זווית הקרן θ₀"
                    value={degOf(setup.ray)}
                    min={Math.round(degOf(g.alpha.value))}
                    max={Math.round(degOf(g.beta.value))}
                    step={1}
                    format={(v) => `${Math.round(v)}° = ${coord(v * DEG)}`}
                    onChange={(v) => {
                      const c = cur.current;
                      const nv = fixRay(c.region, Math.round(v) * DEG);
                      if (c.ray !== null && nv !== c.ray) apply({ ray: nv });
                    }}
                  />
                </div>
              )}
            </>
          )}
          {setup.mode === 'gauss' && (
            <>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="הגבול" on={setup.showValue} onChange={(on) => apply({ showValue: on })} />
              </div>
              <div class="pl-ctl" data-control="T">
                <Slider label="צלע הריבוע T" value={setup.T} min={T_MIN} max={T_MAX} step={T_STEP} format={(v) => coord(v)} onChange={setT} />
              </div>
            </>
          )}
        </>
      }
    />
  );
}
