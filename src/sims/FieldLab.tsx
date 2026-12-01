/**
 * FieldLab (chapter 11.1, vector fields and flow lines; 11.6, divergence and curl): three modes on one plane field of the
 * registry VF. Maths: src/math/vfields.ts, whose STORED closed forms of P, Q, their partials, ∇·F, the curl's z-component
 * Q_x − P_y, the potential and the exact flow lines give every value a readout calls exact; the RK4 flow lines (source,
 * wave), the outflow and the circulation on a circle (Simpson, 256 panels) are numerical probes and the readout and the
 * caption say "חישוב נומרי". The plane is math space: LTR, x to the right, y up, EQUAL scales on both axes (a right angle is
 * drawn at its true size). Sliders for math quantities are `dir="ltr"`. One square panel, one canvas; the arrow grid is
 * 11 × 11 on desktop and 9 × 9 when the canvas is narrower than 520 px (a phone).
 * Colour and shape code (never colour alone): the field's arrows = --curve (ink), thin, filled heads; the arrow AT the
 * probe point p (and the velocity of the moving point) = accent, bold, filled head; flow lines = --limit, solid, with
 * chevrons every quarter of their length pointing the way t grows; the moving point = ink, filled; seeds = --limit dots;
 * the potential's level curves = --curve faint with LTR labels; positive / negative parts on the probe circle (outward /
 * inward, counter-clockwise / clockwise) = --pos with a SOLID shaft / --neg with a DASHED shaft; a singular point (vortex,
 * source: the origin) = a hollow ring labelled "לא מוגדר", and no grid arrow is drawn within 0.25 of it. The arrow factor is
 * fixed per preset and printed (data-readout="scale"), or `unit` draws every arrow at one length and the readout says
 * "חצים באורך אחיד": the figure never rescales an arrow by itself.
 *
 * mode 'arrows' (button "חצים", 11.1): the arrow grid, the draggable probe point p with F(p) bold accent; with `levels`
 *     (only presets with a potential: const, radial, saddle, source) the level curves of f with F = ∇f, labelled, and the
 *     readout "החצים ניצבים לקווי הגובה".
 * mode 'flow' (button "קווי זרימה", 11.1): the arrow grid faint, the flow lines through up to 4 seeds (a click on the
 *     plane adds one, a fifth replaces the oldest, "ניקוי" clears them all), each over t ∈ [−T, T] (T per preset; the line
 *     stops at the window's edge and before it comes within 0.25 of a singular point); the first seed's line carries the
 *     moving point r(t) with its velocity r′(t) = F(r(t)) (accent, bold: the field arrow there, at the preset's factor).
 *     Play ("הפעלה" / "עצירה") runs t over the line's range in 8 s and loops. With `levels` the level curves as in arrows.
 * mode 'probe' (button "מעגל קטן", 11.6): the arrow grid faint, the draggable probe p with a circle of radius ρ (a log slider
 *     0.05 … 1.5). show 'div': at 16 points of the circle the normal part of F (outward --pos solid, inward --neg dashed);
 *     show 'curl': the tangential part (counter-clockwise --pos solid, clockwise --neg dashed) and a paddle wheel at p (4
 *     vanes) with a curved arrow showing its sense; play turns it at the angular speed curl/2 (rad per second of play).
 *
 * Props (defaults): id (required); mode ('arrows'); modes (the mode buttons shown; default the starting mode only); tasks
 * ([]). f (a VF id: const, radial, rotation, spiral, shear, saddle, vortex, source, wave; default 'rotation', or 'radial'
 * when the starting mode is probe); p ([1, 1]: the probe point of arrows and probe); unit (false); levels (false); seeds
 * ([[1, 0]]: up to 4 points [x, y]); t (0: the parameter of the moving point, clamped to the first line's range); rho (0.5,
 * 0.05 … 1.5); show ('div' | 'curl'; 'div').
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), and `mode`; a key left out keeps its value; a new f keeps p and
 * the seeds (a seed within 0.25 of the new field's singular point is dropped) and puts t at 0 unless the step gives t; new
 * seeds put t at 0 unless the step gives t. Props and step values are only clamped to the window and ranges, never snapped;
 * the learner's drags snap p and a new seed to 0.1, the ρ slider rounds ρ to 0.001. A step and the reset button ("איפוס")
 * stop play and end any drag. A state set by a step never ticks a task, and a state that already had a task's property when
 * a step or reset made it must be left and found again. The learner picks the field from a select "השדה" (all nine presets).
 *
 * Tasks (ticked only inside the learner's own drag, click, key, slider, select, button, toggle or play):
 *   arrows: ar-probe (the learner's drags of p total ≥ 2 units since the last step / reset), ar-unit (the learner turns
 *           `unit` on), ar-perp (levels on, a preset with a potential, the learner drags p to a point where |F| > 0.05)
 *   flow:   fl-seed (the learner adds a seed), fl-play (the learner's t has moved ≥ 2 in total since the last step / reset /
 *           field change, by play, slider or keys), fl-grad (preset saddle or radial with levels on, the learner adds a seed)
 *   probe:  pr-shrink (ρ ≤ 0.1), pr-curl (show curl on shear or wave, the learner's drags of p total ≥ 1 unit while those
 *           hold), pr-vortex (preset vortex, show curl, the learner drags p to where the circle neither encloses the origin
 *           nor passes within 0.1 of it: the circulation reads ≈ 0)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "חצים", "קווי זרימה", "מעגל קטן"; arrows: the toggle "חצים באורך אחיד"; arrows
 *     and flow (presets with a potential only): the toggle "קווי הגובה"; flow: "ניקוי"; flow, and probe with show curl, when
 *     motion is allowed (not in still mode): "הפעלה" and, while playing, "עצירה"; "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    the field "השדה" (option values are the VF ids)
 *   [data-control="show"] select      probe: "מה מודדים" (option values div, curl)
 *   [data-control="t"] input          flow: t (the first line's range, step 0.01; only while there is a seed)
 *   [data-control="rho"] input        probe: log10 ρ (log10 0.05 … log10 1.5, step 0.01)
 *   canvas                            arrows, probe: drag moves p (snaps to 0.1); ←/→/↑/↓ move p by 0.1; flow: a click
 *                                     adds a seed (snaps to 0.1; ignored within 0.25 of a singular point or within 10 px
 *                                     of a seed); ←/→ move t by 0.05
 *   [data-readout=…]                  arrows: fn, scale, point, value (F(p)), len (|F(p)|), undefined (p within 0.25 of a
 *                                     singular point: no arrow there), levels (with levels and a potential)
 *                                     flow: fn, scale, kind ("נוסחה מדויקת" / "חישוב נומרי"), seeds, empty (no seed), t, r,
 *                                     dr (r′(t)), F (F(r(t))), levels (with levels and a potential)
 *                                     probe: fn, scale, point, rho, encloses (vortex and source), near (circle within 0.1
 *                                     of a singular point: the probes print "—"); div: flux, flux-area, div; curl: circ,
 *                                     circ-area, curl, sense (in .rtl-q: "נגד כיוון השעון" / "עם כיוון השעון" / "לא
 *                                     מסתובב")
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  SING_R,
  VF,
  VF_IDS,
  WHEEL_SENSE_HE,
  arrowGrid,
  circleNearSingular,
  circleParts,
  circulation,
  drawnArrow,
  encloses,
  field,
  fieldLen,
  flowAt,
  flowLineOf,
  isVfId,
  nearSingular,
  outflow,
  wheelSense,
  type FlowLine,
  type Pt,
  type VfId,
} from '~/math/vfields';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { contourLines } from './core/contour';
import { sci } from './core/format';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './FieldLab.css';

export type FieldMode = 'arrows' | 'flow' | 'probe';
export type FieldShow = 'div' | 'curl';

export interface FieldLabProps {
  id: string;
  mode?: FieldMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: FieldMode[];
  /** a VF id */
  f?: string;
  p?: readonly [number, number];
  unit?: boolean;
  levels?: boolean;
  seeds?: readonly (readonly [number, number])[];
  t?: number;
  rho?: number;
  show?: FieldShow;
  tasks?: string[];
}

interface Setup {
  mode: FieldMode;
  f: VfId;
  p: Pt;
  unit: boolean;
  levels: boolean;
  seeds: Pt[];
  t: number;
  rho: number;
  show: FieldShow;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ar-probe': `גררו את הנקודה ${ltr('p')} על פני האיור (שתי יחידות לפחות בסך הכול). איפה החץ ${ltr('F(p)')} ארוך, ואיפה הוא קצר?`,
  'ar-unit': 'הדליקו את "חצים באורך אחיד". מה רואים עכשיו טוב יותר, ואיזה מידע הלך לאיבוד?',
  'ar-perp': `בחרו שדה שיש לו קווי גובה, הדליקו את "קווי הגובה" וגררו את ${ltr('p')}. באיזו זווית החץ ${ltr('F(p)')} חותך את קו הגובה שעובר דרך ${ltr('p')}?`,
  'fl-seed': 'לחצו על נקודה באיור כדי להוסיף קו זרימה. איך הקו נראה ביחס לחצים שלאורכו?',
  'fl-play': `הפעילו את התנועה או הזיזו את ${ltr('t')} (שתי יחידות לפחות בסך הכול). השוו בקריאה את ${ltr('r′(t)')} ל-${ltr('F(r(t))')}.`,
  'fl-grad': `בחרו את ${ltr('(x, y)')} או את ${ltr('(x, −y)')}, הדליקו את "קווי הגובה" והוסיפו קו זרימה. באיזו זווית הוא חותך את קווי הגובה?`,
  'pr-shrink': `הקטינו את הרדיוס ${ltr('ρ')} עד ${ltr('0.1')} או פחות. לאיזה מספר מתקרבת השורה "חלקי שטח העיגול" בקריאה?`,
  'pr-curl': `בחרו "סיבוב" ואת ${ltr('(y, 0)')} או ${ltr('(sin y, sin x)')}, וגררו את ${ltr('p')} (יחידה אחת לפחות). לאן מסתובב גלגל המשוטים, והאם הכיוון משתנה ממקום למקום?`,
  'pr-vortex': `בחרו את המערבולת ואת "סיבוב", וגררו את ${ltr('p')} כך שהמעגל לא מקיף את הראשית. כמה יוצא האינטגרל סביב המעגל?`,
};

const MODE_LABEL: Record<FieldMode, string> = { arrows: 'חצים', flow: 'קווי זרימה', probe: 'מעגל קטן' };
const SHOW_LABEL: Record<FieldShow, string> = { div: 'זרימה החוצה: דיברגנץ', curl: 'סיבוב: רוטור' };

const TAU = 2 * Math.PI;
const MAX_SEEDS = 4;
const RHO_MIN = 0.05;
const RHO_MAX = 1.5;
const PLAY_SECONDS = 8;
const T_STEP = 0.01;
const SEED_HIT = 10;
const PARTS = 16;
const ORIGIN: Pt = [0, 0];

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (!Number.isFinite(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const coord = (x: number) => {
  if (!Number.isFinite(x)) return '—';
  if (Math.abs(x) < 5e-4) return '0';
  return minus(x.toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
};
const ptOf = (v: unknown): Pt | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const seedsOf = (v: unknown): Pt[] | null => {
  if (!Array.isArray(v)) return null;
  const out: Pt[] = [];
  for (const q of v) {
    const pq = ptOf(q);
    if (pq) out.push(pq);
  }
  return out.slice(-MAX_SEEDS);
};
const inWin = (id: VfId, q: Pt): Pt => {
  const w = VF[id].window;
  return [clamp(q[0], w.x[0], w.x[1]), clamp(q[1], w.y[0], w.y[1])];
};
const snapPt = (id: VfId, q: Pt): Pt => inWin(id, [roundTo(q[0], 0.1), roundTo(q[1], 0.1)]);
const fixRho = (r: number) => clamp(r, RHO_MIN, RHO_MAX);
const validSeeds = (id: VfId, seeds: Pt[]) => seeds.map((q) => inWin(id, q)).filter((q) => !nearSingular(id, q));
const isShow = (x: unknown): x is FieldShow => x === 'div' || x === 'curl';
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const samePt = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/* ---- flow lines, cached per field and seed */
const lineCache = new Map<string, FlowLine>();
function lineOf(id: VfId, seed: Pt): FlowLine {
  const key = `${id}|${seed[0]}|${seed[1]}`;
  let L = lineCache.get(key);
  if (!L) {
    if (lineCache.size > 64) lineCache.clear();
    L = flowLineOf(id, seed);
    lineCache.set(key, L);
  }
  return L;
}
const clampT = (s: Setup, t: number) => {
  if (s.seeds.length === 0) return t;
  const L = lineOf(s.f, s.seeds[0]);
  return clamp(t, L.tStart, L.tEnd);
};

/* ---- canvas helpers */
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
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.stroke();
  ctx.restore();
}
/** an arrow with a DASHED shaft and a filled head (a negative part) */
function dashedArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width: number, head: number) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 0.5) return;
  const hd = Math.min(head, L * 0.6);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  polyline(ctx, [[x1, y1], [x2 - ux * hd * 0.8, y2 - uy * hd * 0.8]], color, width, [4, 3]);
  arrow(ctx, x2 - ux * hd, y2 - uy * hd, x2, y2, { color, width, head: hd });
}

/** the plane panel: a plot whose two axes have the same scale, centred in `box` */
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

export default function FieldLab(props: FieldLabProps) {
  const startMode: FieldMode = props.mode ?? 'arrows';
  const modes: FieldMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: VfId = isVfId(props.f) ? props.f : startMode === 'probe' ? 'radial' : 'rotation';
    const s: Setup = {
      mode: startMode,
      f,
      p: inWin(f, ptOf(props.p) ?? [1, 1]),
      unit: props.unit ?? false,
      levels: props.levels ?? false,
      seeds: validSeeds(f, seedsOf(props.seeds) ?? [[1, 0]]),
      t: props.t ?? 0,
      rho: fixRho(props.rho ?? 0.5),
      show: isShow(props.show) ? props.show : 'div',
    };
    s.t = clampT(s, s.t);
    return s;
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mounted = useMounted();
  const plane = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const wheel = useRef(0);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  /** the learner's travel since the last step / reset: p (any), p while pr-curl's conditions hold, t */
  const acc = useRef({ probe: 0, curl: 0, t: 0 });
  const adding = useRef(false);

  const curlOn = (s: Setup) => s.mode === 'probe' && s.show === 'curl' && (s.f === 'shear' || s.f === 'wave');
  const RULES: Record<string, Rule> = {
    'ar-probe': { needs: ['p'], event: true, state: (s) => s.mode === 'arrows' && acc.current.probe >= 2 - 1e-9 },
    'ar-unit': { needs: ['unit'], state: (s) => s.mode === 'arrows' && s.unit },
    'ar-perp': { needs: ['p'], event: true, state: (s) => s.mode === 'arrows' && s.levels && VF[s.f].potential !== null && fieldLen(s.f, s.p[0], s.p[1]) > 0.05 },
    'fl-seed': { needs: ['seeds'], event: true, state: (s) => s.mode === 'flow' && adding.current },
    'fl-play': { needs: ['t'], event: true, state: (s) => s.mode === 'flow' && acc.current.t >= 2 - 1e-9 },
    'fl-grad': { needs: ['seeds'], event: true, state: (s) => s.mode === 'flow' && adding.current && s.levels && (s.f === 'saddle' || s.f === 'radial') },
    'pr-shrink': { needs: ['rho'], state: (s) => s.mode === 'probe' && s.rho <= 0.1 + 1e-12 },
    'pr-curl': { needs: ['p'], event: true, state: (s) => curlOn(s) && acc.current.curl >= 1 - 1e-9 },
    'pr-vortex': {
      needs: ['p'],
      event: true,
      state: (s) => s.mode === 'probe' && s.show === 'curl' && s.f === 'vortex' && !encloses(s.p, s.rho, ORIGIN) && !circleNearSingular(s.f, s.p, s.rho),
    },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    acc.current = { probe: 0, curl: 0, t: 0 };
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as FieldMode) ? (st.mode as FieldMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        let tReset = false;
        if (isVfId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          tReset = true;
        }
        const pp = ptOf(st.p);
        next.p = inWin(next.f, pp ?? next.p);
        next.unit = bool(st.unit) ?? prev.unit;
        next.levels = bool(st.levels) ?? prev.levels;
        const ss = seedsOf(st.seeds);
        if (ss) {
          next.seeds = ss;
          tReset = true;
        }
        next.seeds = validSeeds(next.f, next.seeds);
        const sr = num(st.rho);
        if (sr !== null) next.rho = fixRho(sr);
        if (isShow(st.show)) next.show = st.show;
        const stt = num(st.t);
        next.t = clampT(next, stt ?? (tReset ? 0 : next.t));
        dragging.current = false;
        setPlaying(false);
        wheel.current = 0;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* ---------------------------------------------------------------- drawing */
  const drawArrowGrid = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, s: Setup, alpha: number, unit: boolean) => {
    const n = narrow ? 9 : 11;
    for (const q of arrowGrid(s.f, n)) {
      const a = drawnArrow(s.f, q, unit);
      const x1 = pl.px(q[0]);
      const y1 = pl.py(q[1]);
      const x2 = pl.px(q[0] + a[0]);
      const y2 = pl.py(q[1] + a[1]);
      if (Math.hypot(x2 - x1, y2 - y1) < 3) {
        dot(ctx, x1, y1, 1.6, withAlpha(p.curve, alpha), p.paper);
        continue;
      }
      arrow(ctx, x1, y1, x2, y2, { color: p.curve, width: 1.3, head: 7, alpha });
    }
  };

  const drawLevels = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, s: Setup) => {
    const v = VF[s.f];
    if (!s.levels || !v.potential || !v.levelStep) return;
    const phi = v.potential.f;
    const box = { xmin: pl.x.min, xmax: pl.x.max, ymin: pl.y.min, ymax: pl.y.max };
    const lines = contourLines(phi, box, { nx: 140, ny: 140, step: v.levelStep, offset: 0, mask: (x, y) => nearSingular(s.f, [x, y], SING_R * 0.8) });
    const longest = new Map<number, { pts: [number, number][]; len: number }>();
    for (const ln of lines) {
      const pts = ln.points.map((q) => [pl.px(q[0]), pl.py(q[1])] as [number, number]);
      polyline(ctx, pts, withAlpha(p.curve, 0.42), 1.1);
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const best = longest.get(ln.k);
      if (!best || len > best.len) longest.set(ln.k, { pts, len });
    }
    for (const [k, b] of longest) {
      if (b.len < 60 || k % 2 !== 0) continue;
      const m = b.pts[Math.floor(b.pts.length * 0.3)];
      haloText(ctx, p, minus(String(Number((k * v.levelStep).toPrecision(6)))), m[0], m[1], { font: `600 10px ${p.fontUi}`, color: p.ink2 });
    }
  };

  const drawSingular = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, s: Setup) => {
    for (const q of VF[s.f].singular) {
      const x = pl.px(q[0]);
      const y = pl.py(q[1]);
      ring(ctx, x, y, 6, p.ink, p.paper, 2);
      haloText(ctx, p, 'לא מוגדר', x, y + 17, { font: `600 11px ${p.fontUi}`, color: p.ink2, rtl: true });
    }
  };

  /** a flow line with chevrons at a quarter, a half and three quarters of its drawn length */
  const drawFlowLine = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, L: FlowLine, bold: boolean) => {
    const pts = L.pts.map((q) => [pl.px(q.x), pl.py(q.y)] as [number, number]);
    if (pts.length < 2) return;
    polyline(ctx, pts, p.paper, bold ? 5.5 : 4.5);
    polyline(ctx, pts, p.limit, bold ? 2.6 : 2);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    if (total < 24) return;
    for (const frac of [0.25, 0.5, 0.75]) {
      const target = frac * total;
      let i = 1;
      while (i < pts.length - 1 && cum[i] < target) i++;
      const dx = pts[i][0] - pts[i - 1][0];
      const dy = pts[i][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dy);
      if (l < 1e-9) continue;
      const u = (target - cum[i - 1]) / l;
      chevron(ctx, pts[i - 1][0] + u * dx, pts[i - 1][1] + u * dy, dx / l, dy / l, 7, p.limit);
    }
  };

  const drawWheel = (ctx: CanvasRenderingContext2D, p: Palette, pl: Plot, s: Setup) => {
    if (nearSingular(s.f, s.p, 1e-9)) return;
    const cz = VF[s.f].curl.f(s.p[0], s.p[1]);
    const sense = wheelSense(cz);
    const cx = pl.px(s.p[0]);
    const cy = pl.py(s.p[1]);
    const ppu = pl.box.w / (pl.x.max - pl.x.min);
    const R = clamp(0.6 * s.rho * ppu, 11, 26);
    const ang = wheel.current;
    ctx.save();
    ctx.strokeStyle = p.ink;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const a = ang + (k * Math.PI) / 2;
      const ex = cx + R * Math.cos(a);
      const ey = cy - R * Math.sin(a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      // the paddle: a short bar across the vane's end
      const nx = -Math.sin(a);
      const ny = -Math.cos(a);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(ex - 0.45 * R * Math.cos(a) + 3.5 * nx, ey + 0.45 * R * Math.sin(a) + 3.5 * ny);
      ctx.lineTo(ex - 0.45 * R * Math.cos(a) - 3.5 * nx, ey + 0.45 * R * Math.sin(a) - 3.5 * ny);
      ctx.stroke();
    }
    ctx.restore();
    dot(ctx, cx, cy, 3.6, p.accent, p.paper);
    if (sense === 0) return;
    // the curved arrow of its sense: 120° of a circle around the wheel, the head where it turns to
    const Rr = R + 8;
    const a0 = Math.PI / 6;
    const arc: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const a = a0 + (sense * (2 * Math.PI) / 3) * (i / 24);
      arc.push([cx + Rr * Math.cos(a), cy - Rr * Math.sin(a)]);
    }
    polyline(ctx, arc.slice(0, -2), p.accent, 2);
    const [x1, y1] = arc[arc.length - 4];
    const [x2, y2] = arc[arc.length - 1];
    arrow(ctx, x1, y1, x2, y2, { color: p.accent, width: 2, head: 9 });
  };

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const v = VF[s.f];
    const box: Box = { x: 46, y: 10, w: Math.max(1, view.w - 46 - 12), h: Math.max(1, view.h - 10 - 40) };
    const pl = planePlot(box, v.window);
    plane.current = pl;
    drawAxes(ctx, pl, p, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
    ctx.clip();
    if (s.mode !== 'probe') drawLevels(ctx, p, pl, s);
    drawArrowGrid(ctx, p, pl, s, s.mode === 'arrows' ? 0.95 : 0.4, s.mode === 'arrows' && s.unit);
    drawSingular(ctx, p, pl, s);

    if (s.mode === 'arrows') {
      const q = s.p;
      if (!nearSingular(s.f, q)) {
        const a = drawnArrow(s.f, q, s.unit);
        arrow(ctx, pl.px(q[0]), pl.py(q[1]), pl.px(q[0] + a[0]), pl.py(q[1] + a[1]), { color: p.accent, width: 3.2, head: 12 });
        const lx = pl.px(q[0] + a[0]);
        const ly = pl.py(q[1] + a[1]);
        haloText(ctx, p, 'F(p)', lx + (a[0] >= 0 ? 16 : -16), ly - 9, { font: `700 13px ${p.fontUi}`, color: p.accent });
      }
      dot(ctx, pl.px(q[0]), pl.py(q[1]), 5.6, p.ink, p.paper);
      haloText(ctx, p, 'p', pl.px(q[0]) - 11, pl.py(q[1]) + 12, { font: `700 13px ${p.fontUi}` });
    } else if (s.mode === 'flow') {
      s.seeds.forEach((sd, i) => drawFlowLine(ctx, p, pl, lineOf(s.f, sd), i === 0));
      s.seeds.forEach((sd) => dot(ctx, pl.px(sd[0]), pl.py(sd[1]), 3.4, p.limit, p.paper));
      if (s.seeds.length > 0) {
        const L = lineOf(s.f, s.seeds[0]);
        const at = flowAt(s.f, L, s.seeds[0], s.t);
        const x1 = pl.px(at.r[0]);
        const y1 = pl.py(at.r[1]);
        const k = v.scale;
        arrow(ctx, x1, y1, pl.px(at.r[0] + k * at.dr[0]), pl.py(at.r[1] + k * at.dr[1]), { color: p.accent, width: 3.2, head: 12 });
        dot(ctx, x1, y1, 6, p.ink, p.paper);
        haloText(ctx, p, 'r(t)', x1 - 14, y1 + 13, { font: `700 12px ${p.fontUi}` });
      }
    } else {
      const q = s.p;
      const cx = pl.px(q[0]);
      const cy = pl.py(q[1]);
      const ppu = pl.box.w / (pl.x.max - pl.x.min);
      ctx.save();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, s.rho * ppu, 0, TAU);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < PARTS; i++) {
        const a = (TAU * i) / PARTS;
        const part = circleParts(s.f, q, s.rho, a);
        if (nearSingular(s.f, part.q)) continue;
        const val = s.show === 'div' ? part.normal : part.tangential;
        const dir: Pt = s.show === 'div' ? [Math.cos(a), Math.sin(a)] : [-Math.sin(a), Math.cos(a)];
        const L = v.scale * val;
        const x1 = pl.px(part.q[0]);
        const y1 = pl.py(part.q[1]);
        const x2 = pl.px(part.q[0] + L * dir[0]);
        const y2 = pl.py(part.q[1] + L * dir[1]);
        if (Math.hypot(x2 - x1, y2 - y1) < 2.5) {
          dot(ctx, x1, y1, 2, p.ink2, p.paper);
          continue;
        }
        if (val > 0) arrow(ctx, x1, y1, x2, y2, { color: p.pos, width: 2.2, head: 8 });
        else dashedArrow(ctx, x1, y1, x2, y2, p.neg, 2.2, 8);
      }
      if (s.show === 'curl') drawWheel(ctx, p, pl, s);
      else dot(ctx, cx, cy, 5, p.ink, p.paper);
      haloText(ctx, p, 'p', cx - 12, cy + 13, { font: `700 13px ${p.fontUi}` });
    }
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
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

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>, tTravel?: number) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    if ('f' in patch && patch.f !== prev.f) acc.current.t = 0;
    if (('f' in patch && patch.f !== prev.f) || ('show' in patch && patch.show !== prev.show)) acc.current.curl = 0;
    if ('p' in patch) {
      const d = dist(prev.p, next.p);
      acc.current.probe += d;
      if (curlOn(next) && curlOn(prev)) acc.current.curl += d;
    }
    if ('t' in patch) acc.current.t += tTravel ?? Math.abs(next.t - prev.t);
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

  const setP = (q: Pt) => {
    const c = cur.current;
    const nv = snapPt(c.f, q);
    if (!samePt(nv, c.p)) apply({ p: nv });
  };
  const setT = (t: number) => {
    const c = cur.current;
    const nv = clampT(c, t);
    if (nv !== c.t) apply({ t: nv });
  };
  const setRho = (r: number) => {
    const nv = fixRho(roundTo(r, 0.001));
    if (nv !== cur.current.rho) apply({ rho: nv });
  };
  const setField = (id: VfId) => {
    const c = cur.current;
    if (id === c.f) return;
    const seeds = validSeeds(id, c.seeds);
    const p = inWin(id, c.p);
    const draft: Setup = { ...c, f: id, seeds, p };
    wheel.current = 0;
    apply({ f: id, seeds, p, t: clampT(draft, 0) });
  };
  const addSeed = (q: Pt) => {
    const c = cur.current;
    const nv = snapPt(c.f, q);
    if (nearSingular(c.f, nv)) {
      setLive('השדה לא מוגדר בראשית: בחרו נקודה רחוקה ממנה.');
      return;
    }
    const seeds = [...c.seeds, nv].slice(-MAX_SEEDS);
    const draft: Setup = { ...c, seeds };
    const firstChanged = c.seeds.length === 0 || !samePt(seeds[0], c.seeds[0]);
    adding.current = true;
    apply({ seeds, t: firstChanged ? clampT(draft, 0) : c.t });
    adding.current = false;
    setLive(`נוסף קו זרימה דרך (${coord(nv[0])}, ${coord(nv[1])}). ${seeds.length} קווים באיור.`);
  };
  const clearSeeds = () => {
    setPlaying(false);
    apply({ seeds: [], t: 0 });
    setLive('הקווים נמחקו. לחצו על האיור כדי להוסיף קו זרימה.');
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
      if (c.mode === 'flow') {
        if (c.seeds.length === 0) {
          setPlaying(false);
          return;
        }
        const L = lineOf(c.f, c.seeds[0]);
        const span = L.tEnd - L.tStart;
        if (span < 1e-9) {
          setPlaying(false);
          return;
        }
        const step = (dt * span) / PLAY_SECONDS;
        let t = c.t + step;
        if (t > L.tEnd) t = L.tStart + (t - L.tEnd);
        // the loop's jump back is not travel: count the step only
        apply({ t: clamp(t, L.tStart, L.tEnd) }, step);
      } else if (c.mode === 'probe' && c.show === 'curl') {
        if (!nearSingular(c.f, c.p, 1e-9)) wheel.current += (dt * VF[c.f].curl.f(c.p[0], c.p[1])) / 2;
        invalidate();
      } else {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  const play = () => {
    if (!motionAllowed()) {
      setLive('מצב שקט: התנועה לא מוצגת.');
      return;
    }
    setPlaying(true);
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const worldOf = (pl: Plot, e: PointerEvent): Pt => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const inBox = (b: Box, x: number, y: number) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const onPointerDown = (e: PointerEvent) => {
    const pl = plane.current;
    if (!pl || !inBox(pl.box, e.offsetX, e.offsetY)) return;
    const c = cur.current;
    if (c.mode === 'flow') {
      if (c.seeds.some((sd) => Math.hypot(pl.px(sd[0]) - e.offsetX, pl.py(sd[1]) - e.offsetY) <= SEED_HIT)) return;
      addSeed(worldOf(pl, e));
      return;
    }
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setP(worldOf(pl, e));
  };
  const onPointerMove = (e: PointerEvent) => {
    const pl = plane.current;
    if (!dragging.current || !pl) return;
    setP(worldOf(pl, e));
  };
  const onPointerUp = () => {
    if (dragging.current) setLive(describe(cur.current));
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    if (c.mode === 'flow') {
      if (k !== 'ArrowLeft' && k !== 'ArrowRight') return;
      if (c.seeds.length === 0) return;
      setT(roundTo(c.t + (k === 'ArrowLeft' ? -0.05 : 0.05), 0.0001));
    } else {
      const d: Record<string, Pt> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
      if (!d[k]) return;
      setP([c.p[0] + d[k][0], c.p[1] + d[k][1]]);
    }
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  const pair = (a: Pt) => `(${coord(a[0])}, ${coord(a[1])})`;

  function describe(s: Setup): string {
    if (s.mode === 'flow') {
      if (s.seeds.length === 0) return 'אין קווי זרימה באיור.';
      const at = flowAt(s.f, lineOf(s.f, s.seeds[0]), s.seeds[0], s.t);
      return `t = ${coord(at.t)}: r(t) = ${pair(at.r)}, r′(t) = ${pair(at.dr)}.`;
    }
    if (nearSingular(s.f, s.p, 1e-9)) return `p = ${pair(s.p)}: השדה לא מוגדר כאן.`;
    if (s.mode === 'arrows') return `p = ${pair(s.p)}: F(p) = ${pair(field(s.f, s.p[0], s.p[1]))}.`;
    const v = VF[s.f];
    if (s.show === 'div') return `p = ${pair(s.p)}, ρ = ${coord(s.rho)}: ∇·F(p) = ${coord(v.div.f(s.p[0], s.p[1]))}.`;
    const cz = v.curl.f(s.p[0], s.p[1]);
    return `p = ${pair(s.p)}, ρ = ${coord(s.rho)}: Q_x − P_y = ${coord(cz)}, הגלגל ${WHEEL_SENSE_HE[String(wheelSense(cz)) as '1' | '-1' | '0']}.`;
  }

  const v = VF[setup.f];
  const numeric = 'חישוב נומרי';
  const label =
    setup.mode === 'arrows'
      ? `איור חי: השדה הווקטורי F(x, y) = ${v.formula} כחצים על שבכה, בקנה מידה שווה בשני הצירים${setup.unit ? ', כל החצים באותו אורך' : ', מוגדלים כולם באותו מקדם'}. נקודה p הניתנת לגרירה, והחץ F(p) בה מודגש.${setup.levels && v.potential ? ` קווי הגובה של f = ${v.potential.text}, שהשדה הוא הגרדיאנט שלה: החצים ניצבים להם.` : ''}`
      : setup.mode === 'flow'
        ? `איור חי: השדה F(x, y) = ${v.formula} בחצים חיוורים, וקווי זרימה דרך נקודות שבוחרים בלחיצה, עם חיצים קטנים שמראים את כיוון התנועה. על הקו הראשון נקודה נעה r(t) והמהירות שלה r′(t), שהיא החץ של השדה באותה נקודה.${v.flow ? ' הקווים מחושבים מנוסחה מדויקת.' : ` הקווים הם ${numeric}.`}`
        : `איור חי: השדה F(x, y) = ${v.formula}, נקודה p ומעגל ברדיוס ρ סביבה. ${setup.show === 'div' ? 'על המעגל החלק של השדה בכיוון הניצב: החוצה בקו מלא, פנימה בקו מקווקו. הזרימה החוצה, חלקי שטח העיגול, מחושבת נומרית ומושווית לדיברגנץ המדויק.' : 'על המעגל החלק של השדה בכיוון המשיק: נגד כיוון השעון בקו מלא, עם כיוון השעון בקו מקווקו, וגלגל משוטים בנקודה p עם חץ מעוגל שמראה לאן הוא מסתובב. הזרימה סביב המעגל, חלקי שטח העיגול, מחושבת נומרית ומושווית לרוטור המדויק.'}`;

  const fnRow = (
    <span class="q" data-readout="fn">
      <M>F(x, y) = {v.formula}</M>
    </span>
  );
  const scaleRow =
    setup.mode === 'arrows' && setup.unit ? (
      <span class="rtl-row" data-readout="scale">
        <b>חצים באורך אחיד</b>: כל חץ מראה רק את הכיוון של <M>F</M>; האורך <M>|F|</M> כתוב בקריאה
      </span>
    ) : (
      <span class="rtl-row" data-readout="scale">
        כל החצים מוגדלים באותו מקדם: יחידה אחת של <M>|F|</M> מצוירת באורך <M>{coord(v.scale)}</M> יחידות
      </span>
    );
  const levelsRow = (() => {
    if (!setup.levels || !v.potential) return null;
    const st = coord(v.levelStep ?? 1);
    const fp = v.potential.f(setup.p[0], setup.p[1]);
    // each line a block of its own, each math run an LTR <bdi>: bidi cannot reorder them around the punctuation
    return (
      <span class="rtl-row fld-lines" data-readout="levels">
        <span class="fld-line">
          <M>F = ∇f</M>, כאשר <M>f(x, y) = {v.potential.text}</M>
        </span>
        <span class="fld-line">
          קווי הגובה המצוירים: <M>f = …, −{st}, 0, {st}, …</M>
        </span>
        {setup.mode === 'arrows' ? (
          <>
            <span class="fld-line">
              <b>החצים ניצבים לקווי הגובה.</b>
            </span>
            {!nearSingular(setup.f, setup.p) && (
              <span class="fld-line">
                ב-<M>p</M>: <M>f(p) = {coord(fp)}</M>, והחץ ניצב לקו הגובה שעובר שם
              </span>
            )}
          </>
        ) : (
          <span class="fld-line">
            <b>קווי הזרימה חותכים את קווי הגובה בזווית ישרה.</b>
          </span>
        )}
      </span>
    );
  })();

  let readout: ComponentChildren;
  if (setup.mode === 'arrows') {
    const q = setup.p;
    const undef = nearSingular(setup.f, q);
    const F = field(setup.f, q[0], q[1]);
    readout = (
      <>
        {fnRow}
        {scaleRow}
        <span class="q" data-readout="point">
          <M>
            p = (<b>{coord(q[0])}</b>, <b>{coord(q[1])}</b>)
          </M>
        </span>
        {undef && (
          <span class="rtl-row" data-readout="undefined">
            {nearSingular(setup.f, q, 1e-9) ? (
              <b>השדה לא מוגדר בראשית</b>
            ) : (
              <>
                ליד הראשית <M>|F|</M> גדל בלי גבול: החץ לא מצויר כאן
              </>
            )}
          </span>
        )}
        <span class="q" data-readout="value">
          <M>
            F(p) = (<b>{coord(F[0])}</b>, <b>{coord(F[1])}</b>)
          </M>
        </span>
        <span class="q" data-readout="len">
          <M>
            |F(p)| = <b>{coord(Math.hypot(F[0], F[1]))}</b>
          </M>
        </span>
        {levelsRow}
      </>
    );
  } else if (setup.mode === 'flow') {
    const has = setup.seeds.length > 0;
    const L = has ? lineOf(setup.f, setup.seeds[0]) : null;
    const at = L ? flowAt(setup.f, L, setup.seeds[0], setup.t) : null;
    const Fr = at ? field(setup.f, at.r[0], at.r[1]) : null;
    readout = (
      <>
        {fnRow}
        {scaleRow}
        <span class="rtl-row" data-readout="kind">
          {v.flow ? (
            <>
              קווי הזרימה: <b>נוסחה מדויקת</b>
            </>
          ) : (
            <>
              קווי הזרימה: <b>{numeric}</b> (צעדים קטנים של <M>0.01</M> בזמן): בדיקה ולא הוכחה
            </>
          )}
        </span>
        <span class="rtl-row" data-readout="seeds">
          קווי זרימה באיור: <M>{setup.seeds.length}</M> מתוך <M>{MAX_SEEDS}</M> (לחיצה על האיור מוסיפה קו)
        </span>
        {!has && (
          <span class="rtl-row" data-readout="empty">
            אין קווים: לחצו על נקודה באיור כדי להוסיף קו זרימה דרכה
          </span>
        )}
        {at && Fr && (
          <>
            <span class="q" data-readout="t">
              <M>
                t = <b>{coord(at.t)}</b>
              </M>
            </span>
            <span class="q" data-readout="r">
              <M>
                r(t) = (<b>{coord(at.r[0])}</b>, <b>{coord(at.r[1])}</b>)
              </M>
            </span>
            <span class="q" data-readout="dr">
              <M>
                r′(t) = (<b>{coord(at.dr[0])}</b>, <b>{coord(at.dr[1])}</b>)
              </M>
            </span>
            <span class="q" data-readout="F">
              <M>
                F(r(t)) = (<b>{coord(Fr[0])}</b>, <b>{coord(Fr[1])}</b>)
              </M>
            </span>
          </>
        )}
        {levelsRow}
      </>
    );
  } else {
    const q = setup.p;
    const area = Math.PI * setup.rho * setup.rho;
    const nearS = circleNearSingular(setup.f, q, setup.rho);
    const atSing = nearSingular(setup.f, q, 1e-9);
    const sing = v.singular.length > 0;
    const exactVal = (fn: (x: number, y: number) => number) => (atSing ? 'לא מוגדר' : coord(fn(q[0], q[1])));
    let rows: ComponentChildren;
    if (setup.show === 'div') {
      const fl = nearS ? NaN : outflow(setup.f, q, setup.rho);
      rows = (
        <>
          <span class="rtl-row" data-readout="flux">
            הזרימה החוצה דרך המעגל <M>∮ F·n ds</M> = <M><b>{fmt(fl, 4)}</b></M> ({numeric})
          </span>
          <span class="rtl-row" data-readout="flux-area">
            חלקי שטח העיגול <M>πρ²</M>: <M><b>{fmt(fl / area, 4)}</b></M> ({numeric})
          </span>
          <span class="rtl-row" data-readout="div">
            <M>
              ∇·F(p) = P<sub>x</sub> + Q<sub>y</sub> = <b>{exactVal(v.div.f)}</b>
            </M>{' '}
            (מדויק)
          </span>
        </>
      );
    } else {
      const ci = nearS ? NaN : circulation(setup.f, q, setup.rho);
      const cz = atSing ? NaN : v.curl.f(q[0], q[1]);
      const sense = wheelSense(cz);
      rows = (
        <>
          <span class="rtl-row" data-readout="circ">
            הזרימה סביב המעגל, נגד כיוון השעון, <M>∮ F·dr</M> = <M><b>{fmt(ci, 4)}</b></M> ({numeric})
          </span>
          <span class="rtl-row" data-readout="circ-area">
            חלקי שטח העיגול <M>πρ²</M>: <M><b>{fmt(ci / area, 4)}</b></M> ({numeric})
          </span>
          <span class="rtl-row" data-readout="curl">
            רכיב <M>z</M> של הרוטור:{' '}
            <M>
              Q<sub>x</sub> − P<sub>y</sub> = <b>{exactVal(v.curl.f)}</b>
            </M>{' '}
            (מדויק)
          </span>
          {!atSing && (
            <span class="rtl-row" data-readout="sense">
              גלגל המשוטים ב-<M>p</M>: <b>{WHEEL_SENSE_HE[String(sense) as '1' | '-1' | '0']}</b>
              {sense !== 0 && (
                <>
                  , במהירות זוויתית <M>|Q<sub>x</sub> − P<sub>y</sub>|/2 = {coord(Math.abs(cz) / 2)}</M>
                </>
              )}
            </span>
          )}
        </>
      );
    }
    readout = (
      <>
        {fnRow}
        <span class="rtl-row" data-readout="scale">
          החצים על המעגל הם החלק {setup.show === 'div' ? 'הניצב' : 'המשיק'} של <M>F</M>, באותו מקדם: יחידה אחת מצוירת באורך <M>{coord(v.scale)}</M>
        </span>
        <span class="q" data-readout="point">
          <M>
            p = (<b>{coord(q[0])}</b>, <b>{coord(q[1])}</b>)
          </M>
        </span>
        <span class="q" data-readout="rho">
          <M>
            ρ = <b>{coord(setup.rho)}</b>
          </M>
        </span>
        {sing && (
          <span class="rtl-row" data-readout="encloses">
            {encloses(q, setup.rho, ORIGIN) ? <b>המעגל מקיף את הראשית</b> : <b>המעגל לא מקיף את הראשית</b>}
          </span>
        )}
        {nearS && (
          <span class="rtl-row" data-readout="near">
            המעגל עובר קרוב מדי לראשית: החישוב הנומרי לא מדויק שם
          </span>
        )}
        {rows}
      </>
    );
  }

  const hasT = setup.mode === 'flow' && setup.seeds.length > 0;
  const lineNow = hasT ? lineOf(setup.f, setup.seeds[0]) : null;
  const showPlay = mounted && motionAllowed() && ((setup.mode === 'flow' && hasT) || (setup.mode === 'probe' && setup.show === 'curl'));
  const canLevels = v.potential !== null && setup.mode !== 'probe';

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1}
      live={live}
      tasks={tasks}
      cursor="crosshair"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const init = initial();
        dragging.current = false;
        setPlaying(false);
        wheel.current = 0;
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
          <label class="fld-select" data-control="preset">
            <span class="fld-lab">השדה</span>
            <select
              dir="ltr"
              value={setup.f}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isVfId(id) && id !== cur.current.f) {
                  setField(id);
                  setLive(describe(cur.current));
                }
              }}
            >
              {VF_IDS.map((id) => (
                <option key={id} value={id}>
                  {`F = ${VF[id].formula}`}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'probe' && (
            <label class="fld-select" data-control="show">
              <span class="fld-lab">מה מודדים</span>
              <select
                value={setup.show}
                onChange={(e) => {
                  const val = (e.target as HTMLSelectElement).value;
                  if (isShow(val) && val !== cur.current.show) {
                    if (val === 'div') setPlaying(false);
                    apply({ show: val });
                    setLive(describe(cur.current));
                  }
                }}
              >
                {(['div', 'curl'] as const).map((k) => (
                  <option key={k} value={k}>
                    {SHOW_LABEL[k]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(setup.mode === 'arrows' || canLevels) && (
            <div class="group" role="group" aria-label="שכבות">
              {setup.mode === 'arrows' && <Toggle label="חצים באורך אחיד" on={setup.unit} swatch="var(--curve)" onChange={(on) => apply({ unit: on })} />}
              {canLevels && <Toggle label="קווי הגובה" on={setup.levels} swatch="var(--curve)" onChange={(on) => apply({ levels: on })} />}
            </div>
          )}
          {setup.mode === 'flow' && (
            <div class="group" role="group" aria-label="קווי הזרימה">
              <button type="button" class="btn" onClick={clearSeeds} disabled={setup.seeds.length === 0}>
                ניקוי
              </button>
            </div>
          )}
          {hasT && lineNow && (
            <div class="fld-ctl" data-control="t">
              <Slider
                label="הזמן t"
                value={setup.t}
                min={lineNow.tStart}
                max={lineNow.tEnd}
                step={T_STEP}
                format={(x) => coord(x)}
                onChange={(x) => {
                  setPlaying(false);
                  setT(x);
                }}
              />
            </div>
          )}
          {setup.mode === 'probe' && (
            <div class="fld-ctl" data-control="rho">
              <Slider label="הרדיוס ρ" value={Math.log10(setup.rho)} min={Math.log10(RHO_MIN)} max={Math.log10(RHO_MAX)} step={0.01} format={() => coord(setup.rho)} onChange={(u) => setRho(10 ** u)} />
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
