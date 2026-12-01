/**
 * MassLab (chapter 12.7, the centre of mass and the moment of inertia of a plate): two modes. Maths: src/math/lamina.ts,
 * whose STORED closed forms of M, x̄, ȳ, I_x, I_y, I_z and of the geometric centroid give every exact value a readout
 * shows; the sense of the tipping comes from the EXACT net moment momentAbout = M(x̄ − c); the two side moments (the bars)
 * are nested Simpson sums and the Riemann sum of I is a sum over the n × n cells clipped to the plate (numerical probes,
 * labelled "חישוב נומרי"). One plane panel, math space: LTR, x to the right, y up, EQUAL scales on both axes. Sliders for
 * math quantities are `dir="ltr"`. A mathematics figure: no units, no kg.
 * Colour and shape code (never colour alone): the plate's boundary = `--delta`; the density ρ (balance) or the contribution
 * d²ρ of each cell (inertia) = a single-hue ramp of accent from transparent (smallest) to 0.55 alpha (largest), with a
 * legend in the readout ("צפיפות: נמוכה … גבוהה" / "התרומה d²ρ: נמוכה … גבוהה"; a constant ρ is one flat tint and the
 * legend says "צפיפות קבועה"); the balance line = accent, bold, with a filled accent triangle (the knife edge) at its foot;
 * the centre of mass = an ink FILLED disc with a cross; the geometric centroid (only when ρ is not constant) = an ink
 * HOLLOW ring; the axis of rotation = accent: 'z' a ⊙ at the origin, 'x' / 'y' the coordinate axis drawn bold; the
 * highlighted cell = accent, bold outline, its sample point an ink dot and its distance d to the axis an ink DASHED segment
 * labelled d; the two moment bars (balance) = accent, the larger one darker with a bold outline.
 *
 * mode 'balance' (button "שיווי משקל"): the plate shaded by ρ and a balance line: the vertical line x = c (axis 'x', button
 *     "קו אנכי") or the horizontal line y = c (axis 'y', button "קו אופקי"). Beside the plate two bars: the moment about the
 *     line of the part on each side (left / right of x = c, below / above y = c; each ∬ |s − c| ρ dA over its side), on a
 *     fixed scale per plate and direction. The readout says how the plate tips: "נוטה שמאלה" / "נוטה ימינה" / "מאוזן"
 *     ('y': "נוטה למטה" / "נוטה למעלה" / "מאוזן"); "מאוזן" means |c − x̄| ≤ 0.02 (|c − ȳ| for 'y'), the tolerance of the
 *     task ba-find. With `cm` ("מרכז המסה") the centre of mass and, when ρ is not constant, the centroid are drawn and the
 *     readout gives M, (x̄, ȳ) and the centroid exactly.
 * mode 'inertia' (button "מומנט התמד"): the plate cut into the n × n cells of its bounding box (clipped to the plate),
 *     each shaded by d²ρ at its sample point (the centroid of the clipped cell), d the distance to the axis: 'z' (button
 *     "ציר z", perpendicular to the plate through the origin: d² = x² + y²), 'x' ("ציר x": d² = y²), 'y' ("ציר y": d² = x²).
 *     One cell is highlighted with its d drawn. Readout: I = ∬ d²ρ dA for the axis with its integrand, the highlighted cell's
 *     d and d²ρ ΔA, the Riemann sum Σ d²ρ ΔA (numerical) and, with `showValue` ("הערך המדויק"), the exact I.
 *
 * Props (defaults): id (required); mode ('balance'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f (an LM id: plate-y, tri-x, disk-1x, semidisk, notes79, square, disk; ONE preset for both modes, default
 * 'plate-y' when the figure starts in balance, 'disk' when it starts in inertia). balance: axis ('x'), c (the preset's
 * default for the axis, never at the centre of mass), cm (false). inertia: axis ('z'), n (8; 2 … 24), showValue (false).
 * The default c of each preset (x = c for axis 'x' / y = c for axis 'y'; the balance point in brackets):
 *     plate-y   0.8 (x̄ = 3/2)          / 0.2 (ȳ = 5/9 ≈ 0.556)
 *     tri-x     1.5 (x̄ = 1)            / 1.2 (ȳ = 1/2)
 *     disk-1x   −0.4 (x̄ = 1/4)         / 0.5 (ȳ = 0)
 *     semidisk  −0.8 (x̄ = 0)           / 0.3 (ȳ = 8/(3π) ≈ 0.849)
 *     notes79   1.3 (x̄ ≈ 1.677)        / 3 (ȳ ≈ 1.738)
 *     square    0.6 (x̄ = 0)            / −0.5 (ȳ = 0)
 *     disk      0.9 (x̄ = 0)            / −0.7 (ȳ = 0)
 * c ranges over the plate's extent in that direction (its bounding box: plate-y x 0 … 3, y 0 … 1; tri-x 0 … 2 both;
 * disk-1x and square −1 … 1; semidisk x −2 … 2, y 0 … 2; notes79 x 1 … 2, y 0.5 … 4; disk −2 … 2).
 * THE KEY `axis` BELONGS TO THE MODE: as a prop it sets the starting mode's axis (balance 'x' | 'y', inertia 'x' | 'y' |
 * 'z'; the other mode starts at its default); as a step key it sets the axis of the step's mode (the step's `mode` if it
 * has one, else the current mode); a value the mode does not have is ignored. Every prop is also a step key
 * (`<Step fig=… set={{…}}>`: mode, f, axis, c, cm, n, showValue); a key left out keeps its value, except that a new f or a
 * new balance axis without `c` puts the line at that preset's default c for the direction. Values from props and steps are
 * clamped to their ranges (c into the plate's extent, n into 2 … 24 and rounded) but never snapped to the learner's grid.
 * A step and the reset button ("איפוס") end any drag. A state set by a step never ticks a task, and a state that already
 * had a task's property when a step or reset made it must be left and found again. The learner picks the plate from a
 * select "הלוח".
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button or toggle):
 *   balance: ba-find (the learner brings c to within 0.02 of the balance point, x̄ or ȳ, after the plate tipped: the state
 *            a step or reset made counts as tipped when it was not balanced),
 *            ba-axis (the learner switches the line's direction with "קו אנכי" / "קו אופקי", then brings c to within 0.05
 *            of the new balance point),
 *            ba-dense (preset plate-y or disk-1x with `cm` on: the learner turns "מרכז המסה" on with such a preset, or picks
 *            such a preset while it is on)
 *   inertia: in-axis (the learner changes the axis), in-refine (the learner raises n to ≥ 16)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "שיווי משקל", "מומנט התמד"; balance: "קו אנכי", "קו אופקי" (inside
 *     [data-control="axis"]), the toggle "מרכז המסה"; inertia: "ציר z", "ציר x", "ציר y" (inside [data-control="axis"]),
 *     the toggle "הערך המדויק"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    both modes: the plate "הלוח" (LM ids as option values)
 *   [data-control="c"] input          balance: the line's position c (the plate's extent, step 0.01)
 *   [data-control="n"] input          inertia: n (2 … 24, step 1)
 *   canvas                            balance: a drag moves the line to the pointer (snapped to 0.01); ←/↓ and →/↑ move c
 *                                     by 0.01 (shift: 0.1). inertia: hover or drag highlights the cell under the pointer;
 *                                     ←/→/↑/↓ move the highlight by one cell
 *   [data-readout=…]                  both: plate (the plate and ρ), legend (the shading's legend)
 *                                     balance: line ("x = c" / "y = c" with its value), sense (exactly one of the words
 *                                     "נוטה שמאלה", "נוטה ימינה", "נוטה למטה", "נוטה למעלה", "מאוזן"), moments (the two
 *                                     side moments, numerical); with cm also mass (M exact), cm ((x̄, ȳ) exact) and, when ρ
 *                                     is not constant, centroid (the centroid of the same plate with ρ = 1, exact)
 *                                     inertia: integral (I_axis = ∬ integrand dA), dist (d² for the axis), cell (the
 *                                     highlighted cell's d and d²ρ ΔA, numerical), sum (the Riemann sum on n × n cells,
 *                                     numerical); with showValue also value (the exact I)
 * Playwright, from the defaults (plate-y, axis 'x', c = 0.8): ba-find = set [data-control="c"] to 1.5 by an input event
 *   (or focus the canvas and press → 70 times); ba-axis = click "קו אופקי" (c goes to 0.2), then set c to 0.56; ba-dense =
 *   click "מרכז המסה"; in-axis = click "ציר x"; in-refine = set [data-control="n"] to 16.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  LAMINA_IDS,
  LM,
  balancePoint,
  cRange,
  constantRho,
  dist2,
  fixC,
  inertia,
  integrand,
  isLaminaId,
  laminaCells,
  momentAbout,
  momentScale,
  outline,
  rho,
  sideMoments,
  DIST2,
  type Cell,
  type Exact,
  type LaminaId,
  type LineAxis,
  type Pt,
  type SpinAxis,
} from '~/math/lamina';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { depthGlyph, withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './MassLab.css';

export type MassMode = 'balance' | 'inertia';

export interface MassLabProps {
  id: string;
  mode?: MassMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: MassMode[];
  /** an LM id */
  f?: string;
  /** the starting mode's axis: balance 'x' | 'y' (the line x = c / y = c), inertia 'x' | 'y' | 'z' */
  axis?: string;
  c?: number;
  cm?: boolean;
  n?: number;
  showValue?: boolean;
  tasks?: string[];
}

interface Setup {
  mode: MassMode;
  f: LaminaId;
  baxis: LineAxis;
  c: number;
  cm: boolean;
  iaxis: SpinAxis;
  n: number;
  showValue: boolean;
  /** inertia: the point whose nearest cell is highlighted (not a prop) */
  hp: Pt;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ba-find': `הלוח נוטה. הזיזו את הקו עד שהלוח מאוזן. היכן עובר הקו עכשיו, ומה שני המומנטים?`,
  'ba-axis': `עברו לקו בכיוון השני ואזנו את הלוח שוב. איזו נקודה במישור קובעים שני קווי האיזון יחד?`,
  'ba-dense': `בחרו לוח שצפיפותו אינה קבועה (${ltr('ρ = 1 + y')} או ${ltr('ρ = 1 + x')}) והציגו את מרכז המסה. לאיזה צד של מרכז הלוח האחיד (הטבעת) הוא זז, ולמה?`,
  'in-axis': 'החליפו את הציר. אילו תאים תורמים עכשיו הכי הרבה, ולמה?',
  'in-refine': `הגדילו את ${ltr('n')} ל-16 לפחות. מה קורה לסכום רימן?`,
};

const MODE_LABEL: Record<MassMode, string> = { balance: 'שיווי משקל', inertia: 'מומנט התמד' };
const LINE_LABEL: Record<LineAxis, string> = { x: 'קו אנכי', y: 'קו אופקי' };
const SPIN_LABEL: Record<SpinAxis, string> = { z: 'ציר z', x: 'ציר x', y: 'ציר y' };
const SENSE: Record<LineAxis, { lower: string; upper: string }> = {
  x: { lower: 'נוטה שמאלה', upper: 'נוטה ימינה' },
  y: { lower: 'נוטה למטה', upper: 'נוטה למעלה' },
};
const SIDE: Record<LineAxis, { lower: string; upper: string }> = {
  x: { lower: 'שמאל', upper: 'ימין' },
  y: { lower: 'למטה', upper: 'למעלה' },
};
const BALANCED = 'מאוזן';

const C_STEP = 0.01;
const FIND_TOL = 0.02;
const AXIS_TOL = 0.05;
const N_MIN = 2;
const N_MAX = 24;
const DEFAULT_N = 8;
const TAU = 2 * Math.PI;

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
const isLine = (v: unknown): v is LineAxis => v === 'x' || v === 'y';
const isSpin = (v: unknown): v is SpinAxis => v === 'x' || v === 'y' || v === 'z';
const fixN = (v: number) => clamp(Math.round(v), N_MIN, N_MAX);
/** an exact value with its number: "3/2 = 1.5", "8/(3π) ≈ 0.8488", "1" */
const exactText = (e: Exact) => {
  const n = fmt(e.value, 4);
  if (e.text === n) return e.text;
  return `${e.text} ${Number(e.value.toPrecision(4)) === e.value ? '=' : '≈'} ${n}`;
};
const defaultHp = (f: LaminaId): Pt => {
  const [x0, x1, y0, y1] = LM[f].box;
  return [x0 + 0.72 * (x1 - x0), y0 + 0.62 * (y1 - y0)];
};
const offBalance = (s: Setup, tol: number) => Math.abs(s.c - balancePoint(s.f, s.baxis)) > tol + 1e-9;
/** the cell whose sample point is nearest to q */
function nearestCell(cells: readonly Cell[], q: Pt): Cell | null {
  let best: Cell | null = null;
  let bd = Infinity;
  for (const c of cells) {
    const d = Math.hypot(c.sx - q[0], c.sy - q[1]);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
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
function pathOf(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) {
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
}
/** the centre of mass: an ink filled disc with a cross */
function cmMark(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = p.ink;
  ctx.strokeStyle = p.paper;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 4.6, y);
  ctx.lineTo(x + 4.6, y);
  ctx.moveTo(x, y - 4.6);
  ctx.lineTo(x, y + 4.6);
  ctx.stroke();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x - 7, y);
  ctx.moveTo(x + 7, y);
  ctx.lineTo(x + 12, y);
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y - 7);
  ctx.moveTo(x, y + 7);
  ctx.lineTo(x, y + 12);
  ctx.stroke();
  ctx.restore();
}
/** the geometric centroid: an ink hollow ring */
function centroidMark(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = withAlpha(p.paper, 0.9);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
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

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function MassLab(props: MassLabProps) {
  const startMode: MassMode = props.mode ?? 'balance';
  const modes: MassMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: LaminaId = isLaminaId(props.f) ? props.f : startMode === 'balance' ? 'plate-y' : 'disk';
    const baxis: LineAxis = startMode === 'balance' && isLine(props.axis) ? props.axis : 'x';
    const iaxis: SpinAxis = startMode === 'inertia' && isSpin(props.axis) ? props.axis : 'z';
    const pc = num(props.c);
    return {
      mode: startMode,
      f,
      baxis,
      c: fixC(f, baxis, pc ?? LM[f].c0[baxis]),
      cm: props.cm ?? false,
      iaxis,
      n: fixN(num(props.n) ?? DEFAULT_N),
      showValue: props.showValue ?? false,
      hp: defaultHp(f),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef<'line' | 'cell' | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** ba-find: the plate has tipped (|c − balance| > 0.02) since the last step / reset */
  const tipped = useRef(false);
  /** ba-axis: the learner has switched the line's direction since the last step / reset */
  const switched = useRef(false);

  const RULES: Record<string, Rule> = {
    'ba-find': { needs: ['c'], event: true, state: (s) => s.mode === 'balance' && !offBalance(s, FIND_TOL) && tipped.current },
    'ba-axis': { needs: ['c', 'baxis'], event: true, state: (s) => s.mode === 'balance' && switched.current && !offBalance(s, AXIS_TOL) },
    'ba-dense': { needs: ['cm', 'f'], state: (s) => s.mode === 'balance' && s.cm && (s.f === 'plate-y' || s.f === 'disk-1x') },
    'in-axis': { needs: ['iaxis'], event: true, state: (s, p, prev) => s.mode === 'inertia' && p.iaxis !== undefined && p.iaxis !== prev.iaxis },
    'in-refine': { needs: ['n'], state: (s) => s.mode === 'inertia' && s.n >= 16 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    tipped.current = offBalance(s, FIND_TOL);
    switched.current = false;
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as MassMode) ? (st.mode as MassMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        let resetC = false;
        if (isLaminaId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          next.hp = defaultHp(st.f);
          resetC = true;
        }
        if (mode === 'balance' && isLine(st.axis) && st.axis !== prev.baxis) {
          next.baxis = st.axis;
          resetC = true;
        }
        if (mode === 'inertia' && isSpin(st.axis)) next.iaxis = st.axis;
        const sc = num(st.c);
        next.c = fixC(next.f, next.baxis, sc ?? (resetC ? LM[next.f].c0[next.baxis] : next.c));
        next.cm = bool(st.cm) ?? prev.cm;
        const sn = num(st.n);
        if (sn !== null) next.n = fixN(sn);
        next.showValue = bool(st.showValue) ?? prev.showValue;
        drag.current = null;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const outlineW = useMemo(() => outline(s0.f, 96), [s0.f]);
  const cells = useMemo(() => laminaCells(s0.f, s0.n), [s0.f, s0.n]);
  const hl = useMemo(() => nearestCell(cells, s0.hp), [cells, s0.hp]);
  const sides = useMemo(() => sideMoments(s0.f, s0.baxis, s0.c), [s0.f, s0.baxis, s0.c]);
  const rsum = useMemo(() => cells.reduce((acc, c) => acc + dist2(s0.iaxis, c.sx, c.sy) * rho(s0.f, c.sx, c.sy) * c.area, 0), [cells, s0.iaxis, s0.f]);

  /* ---------------------------------------------------------------- drawing */
  const plateFill = (ctx: CanvasRenderingContext2D, p: Palette, P: Plot, ring: [number, number][]) => {
    const l = LM[s0.f];
    ctx.save();
    pathOf(ctx, ring);
    if (constantRho(s0.f)) {
      ctx.fillStyle = withAlpha(p.accent, 0.3);
    } else {
      // ρ is linear: a canvas linear gradient along ∇ρ from the plate's smallest ρ (transparent) to its largest (0.55)
      const [, rx, ry] = l.rho.c;
      const vals = outlineW.map((q) => rho(s0.f, q[0], q[1]));
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      const qlo = outlineW[vals.indexOf(lo)];
      const g2 = rx * rx + ry * ry;
      // the point where ρ = hi on the line through qlo along ∇ρ
      const t = (hi - lo) / g2;
      const qhi: Pt = [qlo[0] + rx * t, qlo[1] + ry * t];
      const gr = ctx.createLinearGradient(P.px(qlo[0]), P.py(qlo[1]), P.px(qhi[0]), P.py(qhi[1]));
      gr.addColorStop(0, withAlpha(p.accent, 0));
      gr.addColorStop(1, withAlpha(p.accent, 0.55));
      ctx.fillStyle = gr;
    }
    ctx.fill();
    ctx.restore();
  };

  const drawFrame = (ctx: CanvasRenderingContext2D, p: Palette, P: Plot) => {
    drawAxes(ctx, P, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(P.box.x, P.box.y, P.box.w, P.box.h);
    ctx.clip();
    if (P.y.min < 0 && P.y.max > 0) line(ctx, P.box.x, P.py(0), P.box.x + P.box.w, P.py(0), withAlpha(p.ink2, 0.5), 1);
    if (P.x.min < 0 && P.x.max > 0) line(ctx, P.px(0), P.box.y, P.px(0), P.box.y + P.box.h, withAlpha(p.ink2, 0.5), 1);
    ctx.restore();
  };

  const drawBalance = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const l = LM[s.f];
    const barW = narrow ? 86 : 132;
    const P = planePlot({ x: 48, y: 12, w: Math.max(1, view.w - barW - 60), h: Math.max(1, view.h - 50) }, l.window);
    plotRef.current = P;
    drawFrame(ctx, p, P);
    const ring = outlineW.map((q): [number, number] => [P.px(q[0]), P.py(q[1])]);
    plateFill(ctx, p, P, ring);
    ctx.save();
    pathOf(ctx, ring);
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // the balance line and its knife edge
    const B = P.box;
    if (s.baxis === 'x') {
      const X = P.px(s.c);
      line(ctx, X, B.y, X, B.y + B.h, p.accent, 3);
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(X, B.y + B.h - 16);
      ctx.lineTo(X - 9, B.y + B.h);
      ctx.lineTo(X + 9, B.y + B.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      const right = X < B.x + B.w - 70;
      haloText(ctx, p, `x = ${coord(s.c)}`, X + (right ? 7 : -7), B.y + 12, { font: `700 12px ${p.fontUi}`, color: p.accent, align: right ? 'left' : 'right' });
    } else {
      const Y = P.py(s.c);
      line(ctx, B.x, Y, B.x + B.w, Y, p.accent, 3);
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(B.x + 16, Y);
      ctx.lineTo(B.x, Y - 9);
      ctx.lineTo(B.x, Y + 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      const below = Y < B.y + 26;
      haloText(ctx, p, `y = ${coord(s.c)}`, B.x + B.w - 6, Y + (below ? 12 : -12), { font: `700 12px ${p.fontUi}`, color: p.accent, align: 'right' });
    }

    if (s.cm) {
      if (!constantRho(s.f)) centroidMark(ctx, p, P.px(l.centroid.x.value), P.py(l.centroid.y.value));
      cmMark(ctx, p, P.px(l.xbar.value), P.py(l.ybar.value));
    }

    // the two moment bars, on a fixed scale for the plate and the direction
    const bx = view.w - barW + 4;
    const by = 70; // below the figure's reset and full-screen buttons (top right)
    const bh = Math.max(20, view.h - 50 - by);
    const bw = (barW - 24) / 2;
    const scale = momentScale(s.f, s.baxis) || 1;
    haloText(ctx, p, 'מומנטים', bx + (barW - 8) / 2, 54, { font: `600 12px ${p.fontUi}`, color: p.ink2, dir: 'rtl' });
    line(ctx, bx, by + bh, bx + barW - 8, by + bh, p.ink2, 1.4);
    const sense = Math.sign(-momentAbout(s.f, s.baxis, s.c));
    const bal = !offBalance(s, FIND_TOL);
    const bars: [number, string, boolean][] = [
      [sides.lower, SIDE[s.baxis].lower, !bal && sense > 0],
      [sides.upper, SIDE[s.baxis].upper, !bal && sense < 0],
    ];
    bars.forEach(([v, name, heavy], k) => {
      const x = bx + 4 + k * (bw + 8);
      const h = (clamp(v / scale, 0, 1) * bh) | 0;
      ctx.save();
      ctx.fillStyle = withAlpha(p.accent, heavy ? 0.6 : 0.28);
      ctx.fillRect(x, by + bh - h, bw, h);
      ctx.strokeStyle = heavy ? p.ink : p.ink2;
      ctx.lineWidth = heavy ? 2.2 : 1.2;
      ctx.strokeRect(x + 0.5, by + bh - h + 0.5, bw - 1, Math.max(0, h - 1));
      ctx.restore();
      haloText(ctx, p, name, x + bw / 2, by + bh + 13, { font: `600 12px ${p.fontUi}`, color: p.ink, dir: 'rtl' });
    });
  };

  const drawInertia = (ctx: CanvasRenderingContext2D, p: Palette, view: { w: number; h: number }) => {
    const s = s0;
    const l = LM[s.f];
    const P = planePlot({ x: 48, y: 12, w: Math.max(1, view.w - 64), h: Math.max(1, view.h - 50) }, l.window);
    plotRef.current = P;
    drawFrame(ctx, p, P);
    const ring = outlineW.map((q): [number, number] => [P.px(q[0]), P.py(q[1])]);
    const q = cells.map((c) => dist2(s.iaxis, c.sx, c.sy) * rho(s.f, c.sx, c.sy));
    const qlo = Math.min(...q);
    const qhi = Math.max(...q);
    ctx.save();
    pathOf(ctx, ring);
    ctx.clip();
    cells.forEach((c, k) => {
      const a = qhi > qlo ? (0.55 * (q[k] - qlo)) / (qhi - qlo) : 0.3;
      ctx.fillStyle = withAlpha(p.accent, a);
      const x0 = P.px(c.x0);
      const y0 = P.py(c.y1);
      ctx.fillRect(x0, y0, P.px(c.x1) - x0, P.py(c.y0) - y0);
    });
    // the grid lines of the cells
    const [X0, X1, Y0, Y1] = l.box;
    ctx.strokeStyle = withAlpha(p.ink, 0.28);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= s.n; i++) {
      const x = P.px(X0 + ((X1 - X0) * i) / s.n);
      ctx.moveTo(x, P.py(Y0));
      ctx.lineTo(x, P.py(Y1));
      const y = P.py(Y0 + ((Y1 - Y0) * i) / s.n);
      ctx.moveTo(P.px(X0), y);
      ctx.lineTo(P.px(X1), y);
    }
    ctx.stroke();
    ctx.restore();
    ctx.save();
    pathOf(ctx, ring);
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // the axis of rotation
    const B = P.box;
    if (s.iaxis === 'x') line(ctx, B.x, P.py(0), B.x + B.w, P.py(0), p.accent, 3.2);
    else if (s.iaxis === 'y') line(ctx, P.px(0), B.y, P.px(0), B.y + B.h, p.accent, 3.2);

    // the highlighted cell and its distance d to the axis
    if (hl) {
      const x0 = P.px(hl.x0);
      const y0 = P.py(hl.y1);
      ctx.save();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x0, y0, P.px(hl.x1) - x0, P.py(hl.y0) - y0);
      ctx.restore();
      const foot: Pt = s.iaxis === 'z' ? [0, 0] : s.iaxis === 'x' ? [hl.sx, 0] : [0, hl.sy];
      const sx = P.px(hl.sx);
      const sy = P.py(hl.sy);
      const fx = P.px(foot[0]);
      const fy = P.py(foot[1]);
      line(ctx, sx, sy, fx, fy, p.ink, 1.8, [6, 4]);
      const L = Math.hypot(fx - sx, fy - sy);
      if (L > 14) {
        const nx = -(fy - sy) / L;
        const ny = (fx - sx) / L;
        haloText(ctx, p, 'd', (sx + fx) / 2 + nx * 11, (sy + fy) / 2 + ny * 11, { font: `italic 700 14px ${p.fontUi}`, color: p.ink });
      }
      ctx.save();
      ctx.fillStyle = p.ink;
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (s.iaxis === 'z') {
      depthGlyph(ctx, P.px(0), P.py(0), 9, 'out', p.accent, { fill: p.paper, width: 2.4 });
      haloText(ctx, p, 'z', P.px(0) + 16, P.py(0) - 13, { font: `700 13px ${p.fontUi}`, color: p.accent });
    }
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    if (s0.mode === 'balance') drawBalance(ctx, p, view);
    else drawInertia(ctx, p, view);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.4, worldHeight: 1, animate: false });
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
  const aspect = setup.mode === 'balance' ? (narrow ? 1 : 1.45) : narrow ? 1 : 1.3;

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if ('baxis' in patch && patch.baxis !== prev.baxis) switched.current = true;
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
    // after the check: a tipped state now counts for a later balance
    if (offBalance(next, FIND_TOL)) tipped.current = true;
  };

  const setC = (v: number) => {
    const c = cur.current;
    const nc = fixC(c.f, c.baxis, roundTo(v, C_STEP));
    if (nc !== c.c) apply({ c: nc });
  };
  const setPreset = (id: LaminaId) => {
    const c = cur.current;
    if (id === c.f) return;
    apply({ f: id, c: LM[id].c0[c.baxis], hp: defaultHp(id) });
  };
  const setLineAxis = (a: LineAxis) => {
    const c = cur.current;
    if (a === c.baxis) return;
    apply({ baxis: a, c: LM[c.f].c0[a] });
  };
  const pick = (q: Pt) => {
    const cell = nearestCell(cells, q);
    if (!cell) return;
    const c = cur.current;
    if (c.hp[0] !== cell.sx || c.hp[1] !== cell.sy) apply({ hp: [cell.sx, cell.sy] });
  };

  /* ---------------------------------------------------------------- pointer */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const fromPointer = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl) return;
    const w = worldOf(pl, e);
    if (cur.current.mode === 'balance') setC(cur.current.baxis === 'x' ? w[0] : w[1]);
    else pick(w);
  };
  const onPointerDown = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl || !inBox(pl.box, e.offsetX, e.offsetY)) return;
    drag.current = cur.current.mode === 'balance' ? 'line' : 'cell';
    fromPointer(e);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) fromPointer(e);
    else if (cur.current.mode === 'inertia' && e.pointerType === 'mouse') {
      const pl = plotRef.current;
      if (pl && inBox(pl.box, e.offsetX, e.offsetY)) pick(worldOf(pl, e));
    }
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    const dir = k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : k === 'ArrowRight' || k === 'ArrowUp' ? 1 : 0;
    if (!dir) return;
    if (c.mode === 'balance') setC(c.c + dir * (e.shiftKey ? 10 : 1) * C_STEP);
    else if (hl) {
      const [X0, X1, Y0, Y1] = LM[c.f].box;
      const dx = (X1 - X0) / c.n;
      const dy = (Y1 - Y0) / c.n;
      const horiz = k === 'ArrowLeft' || k === 'ArrowRight';
      // the next cell in that direction (skipping columns / rows the plate misses)
      const ci = hl.i + (horiz ? dir : 0);
      const cj = hl.j + (horiz ? 0 : dir);
      const target = cells
        .filter((q) => (horiz ? (dir > 0 ? q.i >= ci : q.i <= ci) : dir > 0 ? q.j >= cj : q.j <= cj))
        .sort((a, b) => Math.hypot((a.i - hl.i) * dx, (a.j - hl.j) * dy) - Math.hypot((b.i - hl.i) * dx, (b.j - hl.j) * dy))[0];
      if (target) apply({ hp: [target.sx, target.sy] });
    }
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function senseOf(s: Setup): string {
    if (!offBalance(s, FIND_TOL)) return BALANCED;
    return momentAbout(s.f, s.baxis, s.c) > 0 ? SENSE[s.baxis].upper : SENSE[s.baxis].lower;
  }
  function describe(s: Setup): string {
    if (s.mode === 'balance') return `${s.baxis} = ${coord(s.c)}: ${senseOf(s)}.`;
    return `n = ${s.n}, ${SPIN_LABEL[s.iaxis]}: סכום רימן ${fmt(rsum, 4)}.`;
  }

  const l = LM[setup.f];
  const sub = (a: SpinAxis) => (
    <>
      I<sub>{a}</sub>
    </>
  );
  const label =
    setup.mode === 'balance'
      ? `איור חי: הלוח ${l.text} מוצל לפי הצפיפות, וקו איזון ${setup.baxis} = ${coord(setup.c)} עם משולש תמיכה. לידו שני עמודים: המומנט של החלק שמכל צד של הקו. ${setup.cm ? 'מרכז המסה מסומן בעיגול מלא עם צלב' + (constantRho(setup.f) ? '.' : ', ומרכז המסה של אותו לוח עם צפיפות 1 בטבעת ריקה.') : ''}`
      : `איור חי: הלוח ${l.text} מחולק ל-${setup.n} × ${setup.n} תאים, וכל תא מוצל לפי d²ρ, כאשר d המרחק מה${SPIN_LABEL[setup.iaxis]}. תא אחד מודגש והמרחק d שלו מצויר בקו מקווקו. סכום רימן מחושב נומרית.`;

  const constant = constantRho(setup.f);
  const legend = (
    <span class="rtl-row ml-legend" data-readout="legend">
      {setup.mode === 'balance' && constant ? (
        <>
          <span class="ml-ramp ml-flat" aria-hidden="true" />
          צפיפות קבועה
        </>
      ) : (
        <>
          {setup.mode === 'balance' ? 'צפיפות: נמוכה' : <>התרומה <M>d²ρ</M>: נמוכה</>}
          <span class="ml-ramp" aria-hidden="true" />
          גבוהה
        </>
      )}
    </span>
  );
  const plate = (
    <span class="rtl-row" data-readout="plate">
      הלוח: <M>{l.regionText}</M>, הצפיפות <M>ρ = {l.rho.text}</M>
    </span>
  );

  let readout: ComponentChildren;
  if (setup.mode === 'balance') {
    const ax = setup.baxis;
    readout = (
      <>
        {plate}
        <span class="rtl-row" data-readout="line">
          קו האיזון: <M>{ax} = <b>{coord(setup.c)}</b></M>
        </span>
        <span class="rtl-row" data-readout="sense">
          <b>{senseOf(setup)}</b>
        </span>
        <span class="rtl-row" data-readout="moments">
          המומנט של החלק ש{ax === 'x' ? 'משמאל לקו' : 'מתחת לקו'}: <M><b>{fmt(sides.lower, 3)}</b></M>, של החלק ש{ax === 'x' ? 'מימין לקו' : 'מעל הקו'}: <M><b>{fmt(sides.upper, 3)}</b></M> (חישוב נומרי)
        </span>
        {setup.cm && (
          <>
            <span class="rtl-row" data-readout="mass">
              המסה: <M>M = {exactText(l.M)}</M>
            </span>
            <span class="rtl-row" data-readout="cm">
              מרכז המסה: <M>x̄ = {exactText(l.xbar)}</M>, <M>ȳ = {exactText(l.ybar)}</M>
            </span>
            {!constant && (
              <span class="rtl-row" data-readout="centroid">
                מרכז המסה של אותו לוח עם <M>ρ = 1</M> (הטבעת): <M>({l.centroid.x.text}, {l.centroid.y.text})</M>
              </span>
            )}
          </>
        )}
        {legend}
      </>
    );
  } else {
    const a = setup.iaxis;
    const ig = integrand(setup.f, a);
    const I = inertia(setup.f, a);
    const d = hl ? Math.sqrt(dist2(a, hl.sx, hl.sy)) : NaN;
    const contrib = hl ? dist2(a, hl.sx, hl.sy) * rho(setup.f, hl.sx, hl.sy) * hl.area : NaN;
    readout = (
      <>
        {plate}
        <span class="q" data-readout="integral">
          <M>
            {sub(a)} = ∬ {ig.text} dA
          </M>
        </span>
        <span class="rtl-row" data-readout="dist">
          המרחק מה{SPIN_LABEL[a]}: <M>d² = {DIST2[a].text}</M>
        </span>
        <span class="rtl-row" data-readout="cell">
          התא המודגש: <M>d ≈ <b>{fmt(d, 3)}</b></M>, <M>d²ρ ΔA ≈ <b>{fmt(contrib, 3)}</b></M> (חישוב נומרי)
        </span>
        <span class="rtl-row" data-readout="sum">
          סכום רימן על <M>{setup.n} × {setup.n}</M> תאים: <M>Σ d²ρ ΔA ≈ <b>{fmt(rsum, 4)}</b></M> (חישוב נומרי)
        </span>
        {setup.showValue && (
          <span class="rtl-row" data-readout="value">
            הערך המדויק: <M>{sub(a)} = {exactText(I)}</M>
          </span>
        )}
        {legend}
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
      cursor={setup.mode === 'balance' ? (setup.baxis === 'x' ? 'ew-resize' : 'ns-resize') : 'crosshair'}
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
          <label class="ml-select" data-control="preset">
            <span class="ml-lab">הלוח</span>
            <select
              dir="ltr"
              value={setup.f}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isLaminaId(id) && id !== cur.current.f) {
                  setPreset(id);
                  setLive(describe(cur.current));
                }
              }}
            >
              {LAMINA_IDS.map((id) => (
                <option key={id} value={id}>
                  {LM[id].text}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'balance' && (
            <>
              <div class="group" role="group" aria-label="כיוון הקו" data-control="axis">
                {(['x', 'y'] as const).map((a) => (
                  <Toggle key={a} label={LINE_LABEL[a]} on={setup.baxis === a} onChange={() => { setLineAxis(a); setLive(describe(cur.current)); }} />
                ))}
              </div>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="מרכז המסה" on={setup.cm} swatch="var(--ink)" onChange={(on) => apply({ cm: on })} />
              </div>
              <div class="ml-ctl" data-control="c">
                <Slider
                  label={`מיקום הקו ${setup.baxis === 'x' ? 'x' : 'y'} = c`}
                  value={setup.c}
                  min={cRange(setup.f, setup.baxis)[0]}
                  max={cRange(setup.f, setup.baxis)[1]}
                  step={C_STEP}
                  format={(v) => coord(v)}
                  onChange={setC}
                />
              </div>
            </>
          )}
          {setup.mode === 'inertia' && (
            <>
              <div class="group" role="group" aria-label="ציר הסיבוב" data-control="axis">
                {(['z', 'x', 'y'] as const).map((a) => (
                  <Toggle key={a} label={SPIN_LABEL[a]} on={setup.iaxis === a} onChange={() => { if (a !== cur.current.iaxis) apply({ iaxis: a }); setLive(describe(cur.current)); }} />
                ))}
              </div>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="הערך המדויק" on={setup.showValue} swatch="var(--ink-2)" onChange={(on) => apply({ showValue: on })} />
              </div>
              <div class="ml-ctl" data-control="n">
                <Slider label="מספר התאים בכל כיוון n" value={setup.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(Math.round(v))} onChange={(v) => { const nv = fixN(v); if (nv !== cur.current.n) apply({ n: nv }); }} />
              </div>
            </>
          )}
        </>
      }
    />
  );
}
