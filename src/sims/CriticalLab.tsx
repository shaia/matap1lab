/**
 * CriticalLab (chapter 10.7 critical points and the second-derivative test): two modes. Maths: src/math/critical.ts, whose
 * STORED closed forms and exact critical points give every number a readout shows. One canvas holds two panels, side by side
 * on desktop and stacked at ≤ 560 px. The plane views are math space: LTR, x to the right, y up, EQUAL scales on both axes;
 * sliders for math quantities are `dir="ltr"`. The 3D view is an axonometric projection on a 2D canvas (axo.ts, graph3d.ts),
 * no three.js. Hebrew UI only; numbers use U+2212 for minus.
 *
 * mode 'quadratic' (button "התבנית הריבועית"): left, the level curves of Q(Δx, Δy) = AΔx² + 2BΔxΔy + CΔy² on [−2, 2]²
 *     (positive levels solid, negative levels dashed; the level 0 is not drawn as a curve: where it is a pair of lines, the
 *     asymptotes of the hyperbolas, they are dashed accent), the sign of Q tinted (--pos / --neg) with + and − marks. Right,
 *     the 3D graph of Q (wireframe, cut where |Q| > 10; z drawn at 0.4 of its length) with the xy-plane as a faint grid and the
 *     lines Q = 0 on it (dashed accent). Sliders A, B, C (−3…3, step 0.5). Readout: Q, A B C, D = AC − B², the verdict.
 *     Drag on the 3D panel turns the view (azimuth, elevation 5…80°); ←/→ turn it by 5° (shift 15°), ↑/↓ tilt it, when the
 *     canvas has focus. A slider "סיבוב המבט" turns the azimuth.
 * mode 'classify' (button "סיווג נקודות קריטיות"): left, the contour map of the preset f with EVERY critical point marked and the
 *     selected one ringed (accent). The mark of a point is the second-derivative test's verdict: minimum = filled circle, maximum
 *     = filled triangle, saddle = X, test silent (D = 0) = hollow square. While `reveal` is off the marks are all one neutral dot
 *     (so a lesson step can show the map without giving an answer away) and the readout hides the verdict's name; D is shown.
 *     Right, a zoom window of half-width w around the selected point: the level curves of f (ink, the level f = f₀ bold) and,
 *     with `quad` on, the level curves of f₀ + ½Q (accent, dashed) at the same levels. The learner picks the point from the
 *     select "הנקודה" or clicks it on the map. Readout: the point, f, A B C, D, the verdict (only with reveal).
 *
 * Props (defaults): id (required); mode ('quadratic'); modes (the mode buttons shown; default the starting mode only);
 * tasks ([]). quadratic: A (2), B (0), C (1) (clamped to −3…3; a prop or step value is NOT snapped, the learner's slider is on
 * the 0.5 grid), az (35), el (28). classify: f (a CP id: notes, cubic3, four, xye, quartic, monkey; 'notes'), pt (0, an index
 * into the preset's critical points), w (0.5, 0.05…1), quad (false), reveal (false).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new f without pt puts pt at 0.
 * A step and the reset button "איפוס" (on the canvas) stop nothing else. A state set by a step never ticks a task, and a state
 * that already had a task's property when a step or reset made it must be left and found again.
 *
 * Tasks (ticked only inside the learner's own slider, select, click, button or toggle):
 *   quadratic: qf-saddle (D < 0), qf-zero (D = 0 with (A, B, C) ≠ 0), qf-max (the verdict is maximum)
 *   classify:  cl-zoom (w ≤ 0.1 at a point the test decides), cl-all (preset four or xye: the learner has selected every critical
 *              point; the point selected when a step or reset made the state counts as selected), cl-quad (quad on at a point
 *              whose verdict is saddle)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "התבנית הריבועית", "סיווג נקודות קריטיות"; classify: "קירוב ריבועי" (quad),
 *     "הצגת הסוג" (reveal); "איפוס" (reset, on the canvas). Toggle buttons carry aria-pressed.
 *   [data-control="A"], [data-control="B"], [data-control="C"] input   quadratic: the coefficients (−3…3, step 0.5)
 *   [data-control="az"] input         quadratic: the azimuth in degrees (0…359, step 1)
 *   [data-control="preset"] select    classify: "הפונקציה" (option values are the CP ids)
 *   [data-control="pt"] select        classify: "הנקודה" (option values are the indices 0, 1, …)
 *   [data-control="w"] input          classify: log10 w (log10 0.05…0, step 0.01)
 *   canvas                            classify: a click within 18 px of a critical point selects it; quadratic: a drag turns the view
 *   [data-readout=…]                  quadratic: fn, q, abc, disc, verdict
 *                                     classify: fn, point, value, abc, disc, verdict (its text is "מוסתר" while reveal is off), w
 *   data-reveal="on|off" and data-verdict="min|max|saddle|undecided|hidden" on the [data-readout="verdict"] element
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { CP, CP_IDS, discriminant, isCpId, nullLines, quadForm, verdict as verdictOf, type CpId, type Verdict } from '~/math/critical';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { camera, makeProjector } from './core/axo';
import { contourLines, type ContourLine } from './core/contour';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawWire, graphWire } from './core/graph3d';
import { drawAxes, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './CriticalLab.css';

export type CriticalMode = 'quadratic' | 'classify';

export interface CriticalLabProps {
  id: string;
  mode?: CriticalMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: CriticalMode[];
  A?: number;
  B?: number;
  C?: number;
  az?: number;
  el?: number;
  /** a CP id */
  f?: string;
  pt?: number;
  w?: number;
  quad?: boolean;
  reveal?: boolean;
  tasks?: string[];
}

interface Setup {
  mode: CriticalMode;
  A: number;
  B: number;
  C: number;
  az: number;
  el: number;
  f: CpId;
  pt: number;
  w: number;
  quad: boolean;
  reveal: boolean;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'qf-saddle': `הזיזו את ${ltr('A')}, ${ltr('B')}, ${ltr('C')} כך ש-${ltr('D = AC − B²')} יהיה שלילי. איך נראים קווי הגובה של ${ltr('Q')}, ומה קורה בגרף התלת-ממדי?`,
  'qf-zero': `מצאו ${ltr('(A, B, C)')} שאינה אפס כולה, שבה ${ltr('D = 0')}. מה קורה לקווי הגובה ולגרף?`,
  'qf-max': `מצאו ערכים של ${ltr('A')}, ${ltr('B')}, ${ltr('C')} שבהם יש מקסימום. מה סימן ${ltr('A')} ומה סימן ${ltr('D')}?`,
  'cl-zoom': `בחרו נקודה שהמבחן מכריע בה וכווצו את ${ltr('w')} אל מתחת ל-0.1. מה קורה לקווי הגובה של ${ltr('f')}?`,
  'cl-all': `עברו על כל הנקודות הקריטיות של הפונקציה (בחירה ברשימה או לחיצה על הנקודה במפה). מה סוג כל אחת?`,
  'cl-quad': `בנקודת אוכף, הדליקו את "קירוב ריבועי". מה דומה ומה שונה בין הקווים המקווקווים לבין הקווים של ${ltr('f')}?`,
};

const MODE_LABEL: Record<CriticalMode, string> = { quadratic: 'התבנית הריבועית', classify: 'סיווג נקודות קריטיות' };
const VERDICT_HE: Record<Verdict, string> = { min: 'מינימום', max: 'מקסימום', saddle: 'אוכף', undecided: 'D = 0: המבחן לא מכריע' };

const TAU = 2 * Math.PI;
const COEF_MIN = -3;
const COEF_MAX = 3;
const W_MIN = 0.05;
const W_MAX = 1;
const ZOOM_TASK_W = 0.1;
const NARROW = 560;
const PICK_PX = 18;
const WIN_Q = 2;
const Z_CUT = 10;
const Z_SCALE = 0.4;
const VIEW_R = 5;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const wrapAz = (a: number) => ((Math.round(a) % 360) + 360) % 360;
const clampEl = (e: number) => clamp(Math.round(e), 5, 80);
const fixCoef = (v: number) => clamp(v, COEF_MIN, COEF_MAX);
const fixW = (w: number) => clamp(Number(w.toPrecision(3)), W_MIN, W_MAX);
const fixPt = (f: CpId, i: number) => clamp(Math.round(i), 0, CP[f].points.length - 1);

/** Q written out with the current numbers: 2Δx² − ΔxΔy + 0Δy² → "2Δx² − 2ΔxΔy + Δy²" (terms with a zero coefficient dropped) */
function formQ(A: number, B: number, C: number): string {
  const terms: [number, string][] = [
    [A, 'Δx²'],
    [2 * B, 'ΔxΔy'],
    [C, 'Δy²'],
  ];
  let out = '';
  for (const [c, m] of terms) {
    if (Math.abs(c) < 1e-12) continue;
    const mag = Math.abs(c);
    const body = Math.abs(mag - 1) < 1e-12 ? m : `${fmt(mag, 3)}${m}`;
    out += out === '' ? (c < 0 ? `−${body}` : body) : c < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out === '' ? '0' : out;
}

/* ------------------------------------------------------------------ canvas helpers */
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
function ringAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
/** the mark of a critical point's test verdict (shape, never colour alone); `neutral` = one plain dot for every point */
function drawMark(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, v: Verdict | 'neutral') {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (v === 'min') {
    dot(ctx, x, y, 5.5, p.ink, p.paper);
  } else if (v === 'max') {
    ctx.fillStyle = p.ink;
    ctx.strokeStyle = p.paper;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 6.5, y + 5);
    ctx.lineTo(x - 6.5, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v === 'saddle') {
    for (const [lw, col] of [
      [5, p.paper],
      [2.4, p.ink],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x - 5.5, y - 5.5);
      ctx.lineTo(x + 5.5, y + 5.5);
      ctx.moveTo(x + 5.5, y - 5.5);
      ctx.lineTo(x - 5.5, y + 5.5);
      ctx.stroke();
    }
  } else if (v === 'undecided') {
    ctx.fillStyle = p.paper;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.rect(x - 5.5, y - 5.5, 11, 11);
    ctx.fill();
    ctx.stroke();
  } else {
    dot(ctx, x, y, 4.2, p.ink, p.paper);
  }
  ctx.restore();
}

/** a plot of the rectangle x × y inside `box` with the SAME scale on both axes, centred */
function fitPlot(box: Box, x: readonly [number, number], y: readonly [number, number]): Plot {
  const wx = x[1] - x[0];
  const wy = y[1] - y[0];
  const sc = Math.min(box.w / wx, box.h / wy);
  const cx = (x[0] + x[1]) / 2;
  const cy = (y[0] + y[1]) / 2;
  return makePlot(box, { min: cx - box.w / (2 * sc), max: cx + box.w / (2 * sc) }, { min: cy - box.h / (2 * sc), max: cy + box.h / (2 * sc) });
}
function strokeLines(ctx: CanvasRenderingContext2D, pl: Plot, lines: ContourLine[], o: { color: string; width: number; dash?: number[]; skip?: (k: number) => boolean; bold?: (k: number) => boolean; dashNeg?: boolean }) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const ln of lines) {
    if (o.skip?.(ln.k)) continue;
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.bold?.(ln.k) ? o.width * 1.9 : o.width;
    ctx.setLineDash(o.dashNeg && ln.k < 0 ? [5, 4] : (o.dash ?? []));
    ctx.beginPath();
    ln.points.forEach((q, i) => {
      const sx = pl.px(q[0]);
      const sy = pl.py(q[1]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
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
const boxOf = (pl: Plot) => ({ xmin: pl.x.min, xmax: pl.x.max, ymin: pl.y.min, ymax: pl.y.max });

/** the two panels of the canvas: side by side, or stacked when narrow */
interface Layout {
  narrow: boolean;
  left: Box;
  right: Box;
}
function layoutOf(w: number, h: number): Layout {
  const gap = 12;
  if (w < NARROW) {
    const ph = (h - gap) / 2;
    return { narrow: true, left: { x: 0, y: 0, w, h: ph }, right: { x: 0, y: ph + gap, w, h: ph } };
  }
  const pw = (w - gap) / 2;
  return { narrow: false, left: { x: 0, y: 0, w: pw, h }, right: { x: pw + gap, y: 0, w: pw, h } };
}
/** the plot area inside a panel: room for the tick numbers at left and bottom */
const innerOf = (P: Box): Box => ({ x: P.x + 34, y: P.y + 8, w: Math.max(1, P.w - 34 - 12), h: Math.max(1, P.h - 8 - 26) });
const inside = (P: Box, x: number, y: number) => x >= P.x && x <= P.x + P.w && y >= P.y && y <= P.y + P.h;

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function CriticalLab(props: CriticalLabProps) {
  const startMode: CriticalMode = props.mode ?? 'quadratic';
  const modes: CriticalMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: CpId = isCpId(props.f) ? props.f : 'notes';
    return {
      mode: startMode,
      A: fixCoef(props.A ?? 2),
      B: fixCoef(props.B ?? 0),
      C: fixCoef(props.C ?? 1),
      az: wrapAz(props.az ?? 35),
      el: clampEl(props.el ?? 28),
      f,
      pt: fixPt(f, props.pt ?? 0),
      w: fixW(props.w ?? 0.5),
      quad: props.quad ?? false,
      reveal: props.reveal ?? false,
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const layout = useRef<Layout>({ narrow: false, left: { x: 0, y: 0, w: 1, h: 1 }, right: { x: 0, y: 0, w: 1, h: 1 } });
  const plots = useRef<{ left: Plot | null }>({ left: null });
  const drag = useRef<{ x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const visited = useRef<Set<number>>(new Set());

  const sel = (s: Setup) => CP[s.f].points[s.pt];
  const RULES: Record<string, Rule> = {
    'qf-saddle': { needs: ['A', 'B', 'C'], state: (s) => s.mode === 'quadratic' && discriminant(s.A, s.B, s.C) < -1e-9 },
    'qf-zero': { needs: ['A', 'B', 'C'], state: (s) => s.mode === 'quadratic' && Math.abs(discriminant(s.A, s.B, s.C)) < 1e-9 && (s.A !== 0 || s.B !== 0 || s.C !== 0) },
    'qf-max': { needs: ['A', 'B', 'C'], state: (s) => s.mode === 'quadratic' && verdictOf(s.A, s.B, s.C) === 'max' },
    'cl-zoom': { needs: ['w', 'pt', 'f'], state: (s) => s.mode === 'classify' && s.w <= ZOOM_TASK_W + 1e-9 && sel(s).decided },
    'cl-all': { needs: ['pt'], event: true, state: (s) => s.mode === 'classify' && (s.f === 'four' || s.f === 'xye') && visited.current.size >= CP[s.f].points.length },
    'cl-quad': { needs: ['quad', 'pt', 'f'], state: (s) => s.mode === 'classify' && s.quad && verdictOf(sel(s).A, sel(s).B, sel(s).C) === 'saddle' },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    visited.current = new Set([s.pt]);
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as CriticalMode) ? (st.mode as CriticalMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        const newF = isCpId(st.f) && st.f !== prev.f;
        if (isCpId(st.f)) next.f = st.f;
        next.A = fixCoef(num(st.A) ?? prev.A);
        next.B = fixCoef(num(st.B) ?? prev.B);
        next.C = fixCoef(num(st.C) ?? prev.C);
        next.az = wrapAz(num(st.az) ?? prev.az);
        next.el = clampEl(num(st.el) ?? prev.el);
        next.pt = fixPt(next.f, num(st.pt) ?? (newF ? 0 : prev.pt));
        next.w = fixW(num(st.w) ?? prev.w);
        next.quad = bool(st.quad) ?? prev.quad;
        next.reveal = bool(st.reveal) ?? prev.reveal;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* the wireframe of Q: recomputed only when A, B or C change */
  const wire = useMemo(
    () => graphWire((x, y) => quadForm(s0.A, s0.B, s0.C, x, y), { x0: -WIN_Q, x1: WIN_Q, y0: -WIN_Q, y1: WIN_Q, zMin: -Z_CUT, zMax: Z_CUT }, { lines: 13, samples: 56, zScale: Z_SCALE }),
    [s0.A, s0.B, s0.C],
  );

  /* ---------------------------------------------------------------- drawing */
  const drawQuadratic = (ctx: CanvasRenderingContext2D, p: Palette, L: Layout) => {
    const { A, B, C } = s0;
    // left: the plane
    const inner = innerOf(L.left);
    const pl = fitPlot(inner, [-WIN_Q, WIN_Q], [-WIN_Q, WIN_Q]);
    plots.current.left = pl;
    drawAxes(ctx, pl, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    const q = (x: number, y: number) => quadForm(A, B, C, x, y);
    // the sign of Q: a tint on a coarse grid
    const n = 40;
    const x0 = Math.max(pl.x.min, -WIN_Q);
    const x1 = Math.min(pl.x.max, WIN_Q);
    const y0 = Math.max(pl.y.min, -WIN_Q);
    const y1 = Math.min(pl.y.max, WIN_Q);
    let maxAbs = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const xa = x0 + ((x1 - x0) * i) / n;
        const ya = y0 + ((y1 - y0) * j) / n;
        const v = q(xa + (x1 - x0) / (2 * n), ya + (y1 - y0) / (2 * n));
        maxAbs = Math.max(maxAbs, Math.abs(v));
        if (Math.abs(v) < 1e-9) continue;
        ctx.fillStyle = withAlpha(v > 0 ? p.pos : p.neg, 0.12);
        ctx.fillRect(pl.px(xa), pl.py(ya + (y1 - y0) / n), pl.px(xa + (x1 - x0) / n) - pl.px(xa) + 0.6, pl.py(ya) - pl.py(ya + (y1 - y0) / n) + 0.6);
      }
    }
    if (maxAbs > 1e-9) {
      const lines = contourLines(q, { xmin: x0, xmax: x1, ymin: y0, ymax: y1 }, { nx: 70, ny: 70, step: maxAbs / 4, offset: 0 });
      strokeLines(ctx, pl, lines, { color: p.curve, width: 1.6, skip: (k) => k === 0, dashNeg: true });
    }
    // the lines Q = 0
    for (const th of nullLines(A, B, C)) {
      const c = Math.cos(th);
      const s = Math.sin(th);
      const t = WIN_Q * 1.6;
      line(ctx, pl.px(-t * c), pl.py(-t * s), pl.px(t * c), pl.py(t * s), p.accent, 1.8, [6, 4]);
    }
    // + and − marks
    for (let k = 0; k < 8; k++) {
      const th = (k * Math.PI) / 4 + Math.PI / 8;
      const v = q(1.45 * Math.cos(th), 1.45 * Math.sin(th));
      if (Math.abs(v) < 1e-9) continue;
      haloText(ctx, p, v > 0 ? '+' : '−', pl.px(1.45 * Math.cos(th)), pl.py(1.45 * Math.sin(th)), { font: `700 15px ${p.fontUi}`, color: p.ink2 });
    }
    dot(ctx, pl.px(0), pl.py(0), 4.6, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, 'Δx', inner.x + inner.w - 12, pl.py(0) - 10, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    haloText(ctx, p, 'Δy', pl.px(0) + 14, inner.y + 9, { font: `700 12px ${p.fontUi}`, color: p.ink2 });

    // right: the 3D graph of Q
    const R = L.right;
    const cam = camera(s0.az, s0.el);
    const scale = (Math.min(R.w, R.h) * 0.5 * 0.9) / VIEW_R;
    const P3 = makeProjector(cam, { cx: R.x + R.w / 2, cy: R.y + R.h / 2 + 6, scale });
    const floor = (a: number, b: number): [number, number, number] => [a, b, 0];
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.x, R.y, R.w, R.h);
    ctx.clip();
    for (let i = -2; i <= 2; i++) {
      const a1 = P3([i, -2, 0]);
      const a2 = P3([i, 2, 0]);
      line(ctx, a1[0], a1[1], a2[0], a2[1], withAlpha(p.ink3, i === 0 ? 0.7 : 0.35), 1);
      const b1 = P3([-2, i, 0]);
      const b2 = P3([2, i, 0]);
      line(ctx, b1[0], b1[1], b2[0], b2[1], withAlpha(p.ink3, i === 0 ? 0.7 : 0.35), 1);
    }
    for (const th of nullLines(A, B, C)) {
      const c = Math.cos(th);
      const s = Math.sin(th);
      const t = WIN_Q / Math.max(Math.abs(c), Math.abs(s));
      const a1 = P3(floor(-t * c, -t * s));
      const a2 = P3(floor(t * c, t * s));
      line(ctx, a1[0], a1[1], a2[0], a2[1], p.accent, 2, [6, 4]);
    }
    for (const wl of wire) drawWire(ctx, wl.runs, P3, [-VIEW_R, VIEW_R], { color: p.curve, width: 1.2, alpha: 0.95, fade: 0.55 });
    const O = P3([0, 0, 0]);
    for (const [end, lab] of [
      [[2.7, 0, 0], 'Δx'],
      [[0, 2.7, 0], 'Δy'],
      [[0, 0, 4.6], 'Q'],
    ] as const) {
      const e = P3(end);
      line(ctx, O[0], O[1], e[0], e[1], withAlpha(p.ink2, 0.8), 1.3);
      haloText(ctx, p, lab, e[0] + (e[0] >= O[0] ? 9 : -9), e[1] - 4, { font: `700 12px ${p.fontUi}`, color: p.ink2 });
    }
    dot(ctx, O[0], O[1], 4.4, p.ink, p.paper);
    ctx.restore();
  };

  const drawClassify = (ctx: CanvasRenderingContext2D, p: Palette, L: Layout) => {
    const sp = CP[s0.f];
    const q = sel(s0);
    // left: the contour map
    const inner = innerOf(L.left);
    const pl = fitPlot(inner, sp.window.x, sp.window.y);
    plots.current.left = pl;
    drawAxes(ctx, pl, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 24; i++) {
      for (let j = 0; j <= 24; j++) {
        const v = sp.f(pl.x.min + ((pl.x.max - pl.x.min) * i) / 24, pl.y.min + ((pl.y.max - pl.y.min) * j) / 24);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    const lines = contourLines(sp.f, boxOf(pl), { nx: 90, ny: 90, step: Math.max((hi - lo) / 16, 1e-9), offset: 0.5 });
    strokeLines(ctx, pl, lines, { color: withAlpha(p.curve, 0.75), width: 1.1 });
    labelLevels(ctx, p, pl, lines, Math.max((hi - lo) / 16, 1e-9), 0.5, sp.points.map((c) => [pl.px(c.p[0]), pl.py(c.p[1])] as const));
    sp.points.forEach((c, i) => {
      const sx = pl.px(c.p[0]);
      const sy = pl.py(c.p[1]);
      if (i === s0.pt) ringAt(ctx, sx, sy, 12, p.accent, 2.4);
      drawMark(ctx, p, sx, sy, s0.reveal ? verdictOf(c.A, c.B, c.C) : 'neutral');
    });
    // the zoom window, outlined on the map
    const wx = pl.px(q.p[0] - s0.w);
    const wy = pl.py(q.p[1] + s0.w);
    ctx.strokeStyle = withAlpha(p.accent, 0.9);
    ctx.lineWidth = 1.3;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(wx, wy, pl.px(q.p[0] + s0.w) - wx, pl.py(q.p[1] - s0.w) - wy);
    ctx.restore();

    // right: the zoom window
    const innerR = innerOf(L.right);
    const zp = fitPlot(innerR, [q.p[0] - s0.w, q.p[0] + s0.w], [q.p[1] - s0.w, q.p[1] + s0.w]);
    // the zoom window [q ± w] fits the shorter side; the longer side shows more of the same picture at the same scale
    drawAxes(ctx, zp, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerR.x, innerR.y, innerR.w, innerR.h);
    ctx.clip();
    const g = (x: number, y: number) => sp.f(x, y) - q.value;
    const Q = (x: number, y: number) => 0.5 * quadForm(q.A, q.B, q.C, x - q.p[0], y - q.p[1]);
    let gmax = 0;
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const x = q.p[0] - s0.w + (2 * s0.w * i) / 20;
        const y = q.p[1] - s0.w + (2 * s0.w * j) / 20;
        gmax = Math.max(gmax, Math.abs(g(x, y)), s0.quad ? Math.abs(Q(x, y)) : 0);
      }
    }
    if (gmax > 1e-12) {
      const step = gmax / 5;
      strokeLines(ctx, zp, contourLines(g, boxOf(zp), { nx: 80, ny: 80, step, offset: 0 }), { color: p.ink, width: 1.4, bold: (k) => k === 0 });
      if (s0.quad && (q.A !== 0 || q.B !== 0 || q.C !== 0)) {
        strokeLines(ctx, zp, contourLines(Q, boxOf(zp), { nx: 80, ny: 80, step, offset: 0 }), { color: p.accent, width: 1.8, dash: [6, 4] });
      }
    }
    dot(ctx, zp.px(q.p[0]), zp.py(q.p[1]), 4.6, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, `w = ${fmt(s0.w, 2)}`, innerR.x + 6, innerR.y + 10, { font: `700 12px ${p.fontUi}`, color: p.ink2, align: 'left' });
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const L = layoutOf(view.w, view.h);
    layout.current = L;
    for (const P of [L.left, L.right]) {
      ctx.save();
      ctx.strokeStyle = withAlpha(p.rule, 0.8);
      ctx.lineWidth = 1;
      ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1);
      ctx.restore();
    }
    if (s0.mode === 'quadratic') drawQuadratic(ctx, p, L);
    else drawClassify(ctx, p, L);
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
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    if ('f' in patch) visited.current = new Set([next.pt]);
    else if ('pt' in patch) visited.current.add(next.pt);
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

  const setCoef = (key: 'A' | 'B' | 'C', v: number) => {
    const nv = fixCoef(v);
    if (nv !== cur.current[key]) apply({ [key]: nv } as Partial<Setup>);
  };

  const onPointerDown = (e: PointerEvent) => {
    const c = cur.current;
    const L = layout.current;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (c.mode === 'quadratic') {
      if (inside(L.right, e.offsetX, e.offsetY)) drag.current = { x: e.clientX, y: e.clientY };
      return;
    }
    const pl = plots.current.left;
    if (!pl || !inside(L.left, e.offsetX, e.offsetY)) return;
    let best = -1;
    let bd = PICK_PX * PICK_PX;
    CP[c.f].points.forEach((q, i) => {
      const d = (pl.px(q.p[0]) - e.offsetX) ** 2 + (pl.py(q.p[1]) - e.offsetY) ** 2;
      if (d <= bd) {
        bd = d;
        best = i;
      }
    });
    if (best >= 0 && best !== c.pt) {
      apply({ pt: best });
      setLive(describe(cur.current));
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    drag.current = { x: e.clientX, y: e.clientY };
    apply({ az: wrapAz(cur.current.az - dx * 0.5), el: clampEl(cur.current.el + dy * 0.4) });
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (cur.current.mode !== 'quadratic') return;
    const k = e.shiftKey ? 15 : 5;
    if (e.key === 'ArrowLeft') apply({ az: wrapAz(cur.current.az - k) });
    else if (e.key === 'ArrowRight') apply({ az: wrapAz(cur.current.az + k) });
    else if (e.key === 'ArrowUp') apply({ el: clampEl(cur.current.el + k) });
    else if (e.key === 'ArrowDown') apply({ el: clampEl(cur.current.el - k) });
    else return;
    e.preventDefault();
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'quadratic') {
      const v = verdictOf(s.A, s.B, s.C);
      return `A = ${fmt(s.A, 3)}, B = ${fmt(s.B, 3)}, C = ${fmt(s.C, 3)}: D = ${fmt(discriminant(s.A, s.B, s.C), 3)}, ${VERDICT_HE[v]}.`;
    }
    const q = sel(s);
    return `הנקודה ${q.ptext}: D = ${fmt(q.D, 3)}${s.reveal ? `, ${VERDICT_HE[verdictOf(q.A, q.B, q.C)]}` : ''}.`;
  }

  const sp = CP[setup.f];
  const label =
    setup.mode === 'quadratic'
      ? 'איור חי: מימין תבנית ריבועית Q לפי המקדמים A, B, C: קווי הגובה שלה במישור והגרף שלה בתלת-ממד. הקווים המקווקווים הם הישרים שבהם Q = 0, והסימנים + ו- − מראים את סימן Q.'
      : `איור חי: מפת קווי הגובה של ${sp.text} עם הנקודות הקריטיות שלה, ומימין חלון הגדלה סביב הנקודה הנבחרת${setup.quad ? ', עם קווי הגובה של הקירוב הריבועי בקו מקווקו' : ''}.`;

  let readout: ComponentChildren;
  if (setup.mode === 'quadratic') {
    const D = discriminant(setup.A, setup.B, setup.C);
    const v = verdictOf(setup.A, setup.B, setup.C);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>Q(Δx, Δy) = AΔx² + 2BΔxΔy + CΔy²</M>
        </span>
        <span class="q" data-readout="q">
          <M>
            Q = <b>{formQ(setup.A, setup.B, setup.C)}</b>
          </M>
        </span>
        <span class="q" data-readout="abc">
          <M>
            A = <b>{fmt(setup.A, 3)}</b>, B = <b>{fmt(setup.B, 3)}</b>, C = <b>{fmt(setup.C, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="disc">
          <M>
            D = AC − B² = <b>{fmt(D, 4)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="verdict" data-verdict={v}>
          המבחן: <b>{VERDICT_HE[v]}</b>
        </span>
      </>
    );
  } else {
    const q = sel(setup);
    const v = verdictOf(q.A, q.B, q.C);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {sp.text}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            (x₀, y₀) = <b>{q.ptext}</b>
          </M>
        </span>
        <span class="q" data-readout="value">
          <M>
            f(x₀, y₀) = <b>{fmt(q.value, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="abc">
          <M>
            A = <b>{fmt(q.A, 3)}</b>, B = <b>{fmt(q.B, 3)}</b>, C = <b>{fmt(q.C, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="disc">
          <M>
            D = AC − B² = <b>{fmt(q.D, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="w">
          <M>
            w = <b>{fmt(setup.w, 3)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="verdict" data-reveal={setup.reveal ? 'on' : 'off'} data-verdict={setup.reveal ? v : 'hidden'}>
          המבחן: <b>{setup.reveal ? VERDICT_HE[v] : 'מוסתר'}</b>
        </span>
      </>
    );
  }

  const aspect = narrow ? 0.62 : 2;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'quadratic' ? 'grab' : 'pointer'}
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
                <Toggle key={m} label={MODE_LABEL[m]} on={setup.mode === m} onChange={() => apply({ mode: m })} />
              ))}
            </div>
          )}
          {setup.mode === 'quadratic' && (
            <>
              {(['A', 'B', 'C'] as const).map((k) => (
                <div class="cl-ctl cl-ctl-third" data-control={k} key={k}>
                  <Slider label={`המקדם ${k}`} value={setup[k]} min={COEF_MIN} max={COEF_MAX} step={0.5} format={(x) => fmt(x, 3)} onChange={(x) => setCoef(k, x)} />
                </div>
              ))}
              <div class="cl-ctl" data-control="az">
                <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={(x) => apply({ az: wrapAz(x) })} />
              </div>
            </>
          )}
          {setup.mode === 'classify' && (
            <>
              <label class="cl-select" data-control="preset">
                <span class="cl-lab">הפונקציה</span>
                <select
                  dir="ltr"
                  value={setup.f}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isCpId(id) && id !== cur.current.f) {
                      apply({ f: id, pt: 0 });
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {CP_IDS.map((id) => (
                    <option key={id} value={id}>
                      {`f = ${CP[id].text}`}
                    </option>
                  ))}
                </select>
              </label>
              <label class="cl-select" data-control="pt">
                <span class="cl-lab">הנקודה</span>
                <select
                  dir="ltr"
                  value={String(setup.pt)}
                  onChange={(e) => {
                    const i = Number((e.target as HTMLSelectElement).value);
                    if (Number.isInteger(i) && i !== cur.current.pt) {
                      apply({ pt: fixPt(cur.current.f, i) });
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {sp.points.map((c, i) => (
                    <option key={i} value={String(i)}>
                      {c.ptext}
                    </option>
                  ))}
                </select>
              </label>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label="קירוב ריבועי" on={setup.quad} swatch="var(--accent)" onChange={(on) => apply({ quad: on })} />
                <Toggle label="הצגת הסוג" on={setup.reveal} onChange={(on) => apply({ reveal: on })} />
              </div>
              <div class="cl-ctl" data-control="w">
                <Slider
                  label="חצי רוחב החלון w"
                  value={Math.log10(setup.w)}
                  min={Math.log10(W_MIN)}
                  max={0}
                  step={0.01}
                  format={() => fmt(setup.w, 2)}
                  onChange={(u) => {
                    const nw = fixW(10 ** u);
                    if (nw !== cur.current.w) apply({ w: nw });
                  }}
                />
              </div>
            </>
          )}
        </>
      }
    />
  );
}
