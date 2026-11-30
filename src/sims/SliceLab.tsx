/**
 * SliceLab (chapter 10.2, partial and directional derivatives as slopes of slices, and the mixed second partial as four
 * corners): three modes on one function f of the registry SP. Maths: src/math/partials.ts, whose STORED closed forms of f,
 * f_x, f_y and the second partials give every slope and every number a readout shows; the difference quotients are finite
 * differences of the stored f by definition and are labelled quotients, never "the derivative". The contour map is drawn by
 * marching squares (a drawing aid). Canvases are math space: LTR, x to the right, y up, EQUAL scales on both axes in the plane
 * view; sliders for math quantities are `dir="ltr"`. The panels are laid out inside ONE canvas (as in ParamLab): side by
 * side on a desktop, stacked when the canvas is narrower than 560 px (a phone), so nothing overflows sideways.
 * Colour and shape code (never colour alone): the level curves = ink, thin, with a few labelled values, over a fixed grey tint
 * that is STRONGER where f is larger; the point a = ink, filled; the unit direction û = ink, a thin SOLID shaft with an OPEN
 * (chevron) head, one world unit long; the line a + tû = ink, dashed; the section line through a and the tangent line of the
 * section = accent; a second point (a + hû, the chord's other end) = a hollow ring; the secant chord = ink, dashed; the four
 * corners of `mixed`: + = filled dot, − = hollow ring (each also carries its sign as a character).
 *
 * mode 'partial' (button "נגזרת חלקית"): left the contour map with the point a (drag; snapped to 0.05) and the section line
 *     through it (the line y = a_y when differentiating in x, x = a_x when differentiating in y); right the section graph
 *     z = f(x, a_y) against x (or f(a_x, y) against y) with the point and its tangent line (accent) of slope f_x(a) (f_y(a)).
 *     A select "גוזרים לפי" (axis 'x' or 'y'). Readout: a, f(a), the section's formula, the slope. Arrow keys move a by 0.05.
 * mode 'direction' (button "נגזרת כיוונית"): left the map, the point a, û at the angle `deg` (drag its head, or the slider, whole
 *     degrees) and the line a + tû; right the slice φ(t) = f(a + tû) on t ∈ [−1.5, 1.5] with its tangent at t = 0 of slope
 *     D_û f(a) = ∇f(a)·û (the formula, exact). `secant` adds the point (h, φ(h)), the second point a + hû on the map and the chord
 *     of slope (φ(h) − φ(0))/h; h by a log slider (0.001…1, shared with `mixed`). Readout: û, ∇f(a), D_û f, with `secant` the
 *     quotient and how far it is from D_û f. ←/→ turn û by 1°.
 * mode 'mixed' (button "נגזרת מעורבת"): the map with the square of four corners (x, y), (x + h, y), (x, y + h), (x + h, y + h)
 *     marked +, −, −, + (a is the lower left corner; drag it; h by a log slider 0.001…1). Readout: the four values, the mixed
 *     quotient, f_xy(a) and f_yx(a) (exact, equal), and the two orders "x ואז y" and "y ואז x" with their (equal) numbers.
 *
 * Props (defaults): id (required); mode ('partial'); modes (the mode buttons shown; default the starting mode only);
 * tasks ([]). f (an SP id: bowl, poly, x2y, xexp, wave; 'bowl'); axis ('x'); a ([x, y], the preset's a0, clamped to the
 * window); deg (0; whole degrees, 0…359); secant (false); h (0.5; 0.001…1).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new f without a puts a at that
 * preset's a0. A state set by a step never ticks a task, and a state that already had a task's property when a step or reset
 * made it must be left and found again (the turning of û is counted from the value at the last step, reset or mode change).
 * The learner can also pick the function from a select "הפונקציה". A figure snaps only the learner's drag and slider input.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or button):
 *   partial:   pa-switch (the learner switches `axis`), pa-flat (a point other than the preset's a0 where |slope| ≤ 0.02)
 *   direction: dr-turn (û turned by ≥ 90° from where it was at the last step / reset / mode change), dr-zero (|∇f| > 0.1 and
 *              |D_û f| ≤ max(0.02, 0.0175·|∇f|): the tolerance scales with |∇f| because û moves in whole degrees, so
 *              |D_û f| ≤ 0.02 alone could not be met where the gradient is long; 0.0175 = sin 1°), dr-secant (secant on, h ≤ 0.01)
 *   mixed:     mx-shrink (h ≤ 0.01)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "נגזרת חלקית", "נגזרת כיוונית", "נגזרת מעורבת"; direction: the toggle
 *     "מנת הפרש" (secant); "איפוס" (reset, on the canvas)
 *   [data-control="preset"] select    the function "הפונקציה" (option values are the SP ids)
 *   [data-control="axis"] select      partial: "גוזרים לפי" (values 'x', 'y')
 *   [data-control=…] input            deg (direction; 0…359, step 1), h (direction with secant, and mixed: log10 h, −3…0,
 *                                     step 0.01)
 *   canvas                            drag: moves a on the map (all modes) or turns û when started on its head (direction);
 *                                     in the right panel of `partial` and `direction` nothing is draggable
 *   [data-readout=…]                  partial: fn, a, value, section, slope
 *                                     direction: fn, a, u, grad, dirderiv, quotient and gap (with secant)
 *                                     mixed: fn, a, h, corners, quotient, fxy, order-xy, order-yx, same
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { SP, SP_IDS, dirDeriv, grad, isSpId, mixedQuotient, partialSlope, quotient, sliceAt, unit, type SpId, type Vec2 } from '~/math/partials';
import type { Win } from '~/math/levels';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { contourLines, type ContourLine } from './core/contour';
import { chevron, withAlpha } from './core/ink';
import { drawCurve, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { autoRange, axisLines, bool, clamp, coord, dot, fmt, graphPlot, haloText, levelLabel, mapPlot, num, poly, ring, roundTo, seg, shadeMap, toWorldXY } from './MapLab';
import './SliceLab.css';

export type SliceMode = 'partial' | 'direction' | 'mixed';

export interface SliceLabProps {
  id: string;
  mode?: SliceMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: SliceMode[];
  /** an SP id */
  f?: string;
  axis?: 'x' | 'y';
  a?: [number, number];
  deg?: number;
  secant?: boolean;
  h?: number;
  tasks?: string[];
}

interface Setup {
  mode: SliceMode;
  f: SpId;
  axis: 'x' | 'y';
  a: Vec2;
  deg: number;
  secant: boolean;
  h: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'pa-switch': `החליפו בין "גוזרים לפי ${ltr('x')}" לבין "גוזרים לפי ${ltr('y')}". איזה משתנה נשאר קבוע בכל אחד, ומה משתנה בגרף החתך?`,
  'pa-flat': 'גררו את הנקודה אל מקום שבו המשיק לחתך שטוח (שיפוע 0 עד 0.02). מה אפשר להגיד שם על הנגזרת החלקית?',
  'dr-turn': 'סובבו את וקטור הכיוון ב-90 מעלות לפחות. איך משתנה השיפוע של המשיק לחתך?',
  'dr-zero': 'מצאו כיוון שבו הנגזרת הכיוונית היא 0 (המשיק לחתך שטוח), בנקודה שבה הגרדיאנט אינו 0. איך נראה החתך בכיוון הזה?',
  'dr-secant': `הדליקו את "מנת הפרש" והקטינו את ${ltr('h')} עד 0.01 לפחות. מה קורה לשיפוע המיתר?`,
  'mx-shrink': `הקטינו את ${ltr('h')} עד 0.01 לפחות. מה קורה למנה המעורבת, ולמה היא קרובה ל-${ltr('f_xy')}?`,
};

const MODE_LABEL: Record<SliceMode, string> = { partial: 'נגזרת חלקית', direction: 'נגזרת כיוונית', mixed: 'נגזרת מעורבת' };

const NARROW_W = 560;
const A_STEP = 0.05;
const H_MIN = 0.001;
const H_MAX = 1;
const FLAT_TOL = 0.02;
const TURN_TASK = 90;
const HEAD_GRAB = 22;
const SIN1 = 0.0175;
const T_MAX = 1.5;

const wrapDeg = (d: number) => ((Math.round(d) % 360) + 360) % 360;
const degDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const fixH = (h: number) => clamp(Number(h.toPrecision(3)), H_MIN, H_MAX);
const hLog = (h: number) => Math.log10(h);
const win4 = (id: SpId): Win => SP[id].window;
const vec = (u: Vec2, sig = 3) => `(${fmt(u[0], sig)}, ${fmt(u[1], sig)})`;

/* ---- the contour lines of every preset (marching squares), and the range of f over its window */
interface Cmap {
  lines: ContourLine[];
  lo: number;
  hi: number;
}
const CACHE = new Map<SpId, Cmap>();
function cmapOf(id: SpId): Cmap {
  let m = CACHE.get(id);
  if (m) return m;
  const s = SP[id];
  const w = s.window;
  const lines = contourLines(s.f, { xmin: w[0], xmax: w[1], ymin: w[2], ymax: w[3] }, { nx: 120, ny: 120, step: s.step, offset: 0 });
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 40; i++)
    for (let j = 0; j <= 40; j++) {
      const v = s.f(w[0] + ((w[1] - w[0]) * i) / 40, w[2] + ((w[3] - w[2]) * j) / 40);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  m = { lines, lo, hi };
  CACHE.set(id, m);
  return m;
}

function layout(mode: SliceMode, w: number, h: number): { map: Box; graph?: Box } {
  const narrow = w < NARROW_W;
  if (mode === 'mixed') return { map: { x: 0, y: 0, w, h } };
  return narrow ? { map: { x: 0, y: 0, w, h: h * 0.55 }, graph: { x: 0, y: h * 0.55, w, h: h * 0.45 } } : { map: { x: 0, y: 0, w: w * 0.46, h }, graph: { x: w * 0.46, y: 0, w: w * 0.54, h } };
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function SliceLab(props: SliceLabProps) {
  const startMode: SliceMode = props.mode ?? 'partial';
  const modes: SliceMode[] = props.modes ?? [startMode];
  const fixA = (id: SpId, q: readonly number[]): Vec2 => {
    const w = SP[id].window;
    return [clamp(q[0], w[0], w[1]), clamp(q[1], w[2], w[3])];
  };
  const initial = (): Setup => {
    const f: SpId = isSpId(props.f) ? props.f : 'bowl';
    return {
      mode: startMode,
      f,
      axis: props.axis === 'y' ? 'y' : 'x',
      a: Array.isArray(props.a) && props.a.length === 2 && props.a.every((v) => Number.isFinite(v)) ? fixA(f, props.a) : [...SP[f].a0],
      deg: wrapDeg(props.deg ?? 0),
      secant: props.secant ?? false,
      h: fixH(props.h ?? 0.5),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const hit = useRef<{ map: Plot | null }>({ map: null });
  const drag = useRef<'a' | 'head' | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const deg0 = useRef(setup.deg);

  const RULES: Record<string, Rule> = {
    'pa-switch': { needs: ['axis'], event: true, state: (s, p, prev) => s.mode === 'partial' && p.axis !== undefined && p.axis !== prev.axis },
    'pa-flat': {
      needs: ['a', 'axis', 'f'],
      state: (s) => s.mode === 'partial' && Math.abs(partialSlope(s.f, s.axis, s.a)) <= FLAT_TOL + 1e-9 && !(s.a[0] === SP[s.f].a0[0] && s.a[1] === SP[s.f].a0[1]),
    },
    'dr-turn': { needs: ['deg'], event: true, state: (s) => s.mode === 'direction' && degDiff(s.deg, deg0.current) >= TURN_TASK },
    'dr-zero': {
      needs: ['deg', 'a', 'f'],
      state: (s) => {
        if (s.mode !== 'direction') return false;
        const g = grad(s.f, s.a[0], s.a[1]);
        const gl = Math.hypot(g[0], g[1]);
        return gl > 0.1 && Math.abs(dirDeriv(s.f, s.a, s.deg)) <= Math.max(0.02, SIN1 * gl) + 1e-9;
      },
    },
    'dr-secant': { needs: ['h', 'secant'], state: (s) => s.mode === 'direction' && s.secant && s.h <= 0.01 + 1e-9 },
    'mx-shrink': { needs: ['h'], state: (s) => s.mode === 'mixed' && s.h <= 0.01 + 1e-9 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
    deg0.current = s.deg;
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as SliceMode) ? (st.mode as SliceMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        const newF = isSpId(st.f) && st.f !== prev.f;
        if (isSpId(st.f)) next.f = st.f;
        if (st.axis === 'x' || st.axis === 'y') next.axis = st.axis;
        if (Array.isArray(st.a) && st.a.length === 2 && st.a.every((v) => typeof v === 'number' && Number.isFinite(v))) next.a = fixA(next.f, st.a as number[]);
        else next.a = newF ? [...SP[next.f].a0] : fixA(next.f, prev.a);
        const sd = num(st.deg);
        if (sd !== null) next.deg = wrapDeg(sd);
        next.secant = bool(st.secant) ?? prev.secant;
        const sh = num(st.h);
        if (sh !== null && sh > 0) next.h = fixH(sh);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;

  /* ---------------------------------------------------------------- drawing */
  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const sp = SP[s.f];
    const lay = layout(s.mode, view.w, view.h);
    const win = win4(s.f);
    const cm = cmapOf(s.f);
    const pl = mapPlot(lay.map, win);
    hit.current = { map: pl };
    const fnt = (w8: number, size = 12) => `${w8} ${size}px ${p.fontUi}`;
    const clipMap = () => {
      ctx.beginPath();
      ctx.rect(pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      ctx.clip();
    };
    // the map: shading, level lines with a few labels
    ctx.save();
    clipMap();
    shadeMap(ctx, p, pl, sp.f, cm.lo, cm.hi);
    ctx.restore();
    axisLines(ctx, p, pl);
    ctx.save();
    clipMap();
    const labelled = new Map<number, ContourLine>();
    for (const ln of cm.lines) {
      poly(ctx, ln.points.map((q): [number, number] => [pl.px(q[0]), pl.py(q[1])]), withAlpha(p.ink, 0.62), 1);
      const best = labelled.get(ln.k);
      if (ln.k % 2 === 0 && (!best || ln.points.length > best.points.length)) labelled.set(ln.k, ln);
    }
    for (const [k, ln] of labelled) {
      const q = ln.points[Math.floor(ln.points.length * 0.5)];
      haloText(ctx, p, levelLabel(k * sp.step), pl.px(q[0]), pl.py(q[1]), { font: fnt(600, 10), color: p.ink2 });
    }
    const [ax, ay] = s.a;
    const [sx, sy] = [pl.px(ax), pl.py(ay)];
    const unitPx = pl.box.w / (win[1] - win[0]);

    if (s.mode === 'partial') {
      if (s.axis === 'x') seg(ctx, pl.box.x, sy, pl.box.x + pl.box.w, sy, p.accent, 3);
      else seg(ctx, sx, pl.box.y, sx, pl.box.y + pl.box.h, p.accent, 3);
    } else if (s.mode === 'direction') {
      const u = unit(s.deg);
      const L = (win[1] - win[0] + win[3] - win[2]) * 2;
      seg(ctx, pl.px(ax - L * u[0]), pl.py(ay - L * u[1]), pl.px(ax + L * u[0]), pl.py(ay + L * u[1]), withAlpha(p.ink, 0.8), 1.3, [6, 5]);
      const tx = sx + unitPx * u[0];
      const ty = sy - unitPx * u[1];
      seg(ctx, sx, sy, tx, ty, p.ink, 1.8);
      chevron(ctx, tx, ty, u[0], -u[1], 9, p.ink);
      if (s.secant) {
        const hx = sx + unitPx * s.h * u[0];
        const hy = sy - unitPx * s.h * u[1];
        ring(ctx, hx, hy, 5, p.ink, p.paper, 2);
      }
    } else {
      // the four corners of the mixed quotient
      const x2 = ax + s.h;
      const y2 = ay + s.h;
      const [bx, by] = [pl.px(x2), pl.py(y2)];
      ctx.save();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(Math.min(sx, bx), Math.min(sy, by), Math.abs(bx - sx), Math.abs(by - sy));
      ctx.restore();
      const corners: [number, number, number, number, string][] = [
        [sx, sy, -1, 1, '+'],
        [bx, sy, 1, 1, '−'],
        [sx, by, -1, -1, '−'],
        [bx, by, 1, -1, '+'],
      ];
      for (const [cx, cy, ox, oy, sign] of corners) {
        if (sign === '+') dot(ctx, cx, cy, 5, p.ink, p.paper);
        else ring(ctx, cx, cy, 5, p.ink, p.paper, 2);
        haloText(ctx, p, sign, cx + ox * 12, cy + oy * 12, { font: fnt(800, 15), color: p.accent });
      }
    }
    dot(ctx, sx, sy, 5.8, p.ink, p.paper);
    ctx.restore();
    haloText(ctx, p, `a = (${coord(ax)}, ${coord(ay)})`, clamp(sx + 10, pl.box.x + 4, pl.box.x + pl.box.w - 96), clamp(sy + 16, pl.box.y + 10, pl.box.y + pl.box.h - 8), { font: fnt(700), align: 'left' });

    if (s.mode === 'partial' && lay.graph) {
      const axisIsX = s.axis === 'x';
      const sec = axisIsX ? (u: number) => sp.f(u, ay) : (u: number) => sp.f(ax, u);
      const xr: [number, number] = axisIsX ? [win[0], win[1]] : [win[2], win[3]];
      const x0 = axisIsX ? ax : ay;
      const z0 = sp.f(ax, ay);
      const m = partialSlope(s.f, s.axis, s.a);
      const gp = graphPlot(ctx, p, lay.graph, xr, autoRange(sec, xr[0], xr[1], [z0], 1));
      drawCurve(ctx, gp, sec, { color: p.curve, width: 2.8, samples: 240 });
      ctx.save();
      ctx.beginPath();
      ctx.rect(gp.box.x, gp.box.y, gp.box.w, gp.box.h);
      ctx.clip();
      seg(ctx, gp.px(xr[0]), gp.py(z0 + m * (xr[0] - x0)), gp.px(xr[1]), gp.py(z0 + m * (xr[1] - x0)), p.accent, 2.2);
      dot(ctx, gp.px(x0), gp.py(z0), 5.8, p.ink, p.paper);
      ctx.restore();
      haloText(ctx, p, 'z', gp.box.x + 8, gp.box.y + 9, { font: fnt(700, 13), color: p.ink2 });
      haloText(ctx, p, axisIsX ? 'x' : 'y', gp.box.x + gp.box.w - 8, gp.box.y + gp.box.h - 9, { font: fnt(700, 13), color: p.ink2 });
    } else if (s.mode === 'direction' && lay.graph) {
      const phi = (t: number) => sliceAt(s.f, s.a, s.deg, t);
      const D = dirDeriv(s.f, s.a, s.deg);
      const z0 = phi(0);
      const gp = graphPlot(ctx, p, lay.graph, [-T_MAX, T_MAX], autoRange(phi, -T_MAX, T_MAX, [z0], 1));
      drawCurve(ctx, gp, phi, { color: p.curve, width: 2.8, samples: 240 });
      ctx.save();
      ctx.beginPath();
      ctx.rect(gp.box.x, gp.box.y, gp.box.w, gp.box.h);
      ctx.clip();
      if (s.secant) {
        const zh = phi(s.h);
        const q = (zh - z0) / s.h;
        seg(ctx, gp.px(-T_MAX), gp.py(z0 - q * T_MAX), gp.px(T_MAX), gp.py(z0 + q * T_MAX), withAlpha(p.ink, 0.85), 1.5, [6, 5]);
        ring(ctx, gp.px(s.h), gp.py(zh), 5, p.ink, p.paper, 2);
      }
      seg(ctx, gp.px(-T_MAX), gp.py(z0 - D * T_MAX), gp.px(T_MAX), gp.py(z0 + D * T_MAX), p.accent, 2.2);
      dot(ctx, gp.px(0), gp.py(z0), 5.8, p.ink, p.paper);
      ctx.restore();
      haloText(ctx, p, 'φ', gp.box.x + 8, gp.box.y + 9, { font: fnt(700, 13), color: p.ink2 });
      haloText(ctx, p, 't', gp.box.x + gp.box.w - 8, gp.box.y + gp.box.h - 9, { font: fnt(700, 13), color: p.ink2 });
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.6, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => setNarrow(el.getBoundingClientRect().width < NARROW_W);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspect = setup.mode === 'mixed' ? (narrow ? 1.0 : 1.7) : narrow ? 0.62 : 1.9;

  /* ---------------------------------------------------------------- learner changes */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    if (patch.mode !== undefined && patch.mode !== prev.mode) deg0.current = next.deg;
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
  const setA = (q: readonly number[]) => {
    const c = cur.current;
    const w = SP[c.f].window;
    const na: Vec2 = [clamp(roundTo(q[0], A_STEP), w[0], w[1]), clamp(roundTo(q[1], A_STEP), w[2], w[3])];
    if (na[0] !== c.a[0] || na[1] !== c.a[1]) apply({ a: na });
  };
  const setDeg = (d: number) => {
    const nd = wrapDeg(d);
    if (nd !== cur.current.deg) apply({ deg: nd });
  };
  const setH = (h: number) => {
    const nh = fixH(h);
    if (nh !== cur.current.h) apply({ h: nh });
  };

  /* ---------------------------------------------------------------- pointer */
  const onPointerDown = (e: PointerEvent) => {
    const pl = hit.current.map;
    const c = cur.current;
    if (!pl || e.offsetX < pl.box.x - 6 || e.offsetX > pl.box.x + pl.box.w + 6 || e.offsetY < pl.box.y - 6 || e.offsetY > pl.box.y + pl.box.h + 6) return;
    let kind: 'a' | 'head' = 'a';
    if (c.mode === 'direction') {
      const u = unit(c.deg);
      const unitPx = pl.box.w / (pl.x.max - pl.x.min);
      const hx = pl.px(c.a[0]) + unitPx * u[0];
      const hy = pl.py(c.a[1]) - unitPx * u[1];
      if (Math.hypot(e.offsetX - hx, e.offsetY - hy) <= HEAD_GRAB) kind = 'head';
    }
    drag.current = kind;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    fromPointer(e);
  };
  const fromPointer = (e: PointerEvent) => {
    const pl = hit.current.map;
    const c = cur.current;
    if (!pl || !drag.current) return;
    if (drag.current === 'head') {
      const dx = e.offsetX - pl.px(c.a[0]);
      const dy = -(e.offsetY - pl.py(c.a[1]));
      if (Math.hypot(dx, dy) > 3) setDeg((Math.atan2(dy, dx) * 180) / Math.PI);
    } else {
      const [wx, wy] = toWorldXY(pl, e.offsetX, e.offsetY);
      setA([wx, wy]);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) fromPointer(e);
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const c = cur.current;
    const k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
    const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
    const dy = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
    if (c.mode === 'direction' && dx) setDeg(c.deg - dx);
    else setA([c.a[0] + dx * A_STEP, c.a[1] + dy * A_STEP]);
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    const sp = SP[s.f];
    const [x, y] = s.a;
    if (s.mode === 'partial') return `a = (${coord(x)}, ${coord(y)}), f(a) = ${fmt(sp.f(x, y), 4)}, ${s.axis === 'x' ? 'f_x' : 'f_y'}(a) = ${fmt(partialSlope(s.f, s.axis, s.a), 4)}.`;
    if (s.mode === 'direction') return `α = ${s.deg}°: D_û f(a) = ${fmt(dirDeriv(s.f, s.a, s.deg), 4)}.`;
    return `h = ${fmt(s.h, 3)}: המנה המעורבת ${fmt(mixedQuotient(s.f, s.a, s.h), 5)}, f_xy(a) = ${fmt(sp.fxy(x, y), 5)}.`;
  }

  const sp = SP[setup.f];
  const [ax, ay] = setup.a;
  const fa = sp.f(ax, ay);
  const label =
    setup.mode === 'partial'
      ? `איור חי: מפת קווי גובה של ${sp.plain} עם הנקודה a והקו ${setup.axis === 'x' ? 'y' : 'x'} = ${coord(setup.axis === 'x' ? ay : ax)} דרכה, ומימין (בטלפון: מתחת) גרף החתך ${setup.axis === 'x' ? 'z = f(x, y₀)' : 'z = f(x₀, y)'} עם המשיק לו בנקודה, ששיפועו הנגזרת החלקית. ככל שהגוון האפור חזק יותר, ערך הפונקציה גדול יותר.`
      : setup.mode === 'direction'
        ? `איור חי: מפת קווי גובה של ${sp.plain}, הנקודה a, וקטור היחידה û בזווית ${setup.deg} מעלות והקו המקווקו a + tû, ומימין גרף החתך φ(t) = f(a + tû) עם המשיק לו ב-t = 0, ששיפועו הנגזרת הכיוונית.${setup.secant ? ' מיתר דרך הנקודה השנייה h מראה את מנת ההפרש.' : ''}`
        : `איור חי: מפת קווי גובה של ${sp.plain} וריבוע ארבע הפינות (x, y), (x + h, y), (x, y + h), (x + h, y + h), מסומנות + − − +, שמהן נבנית המנה המעורבת.`;

  let readout: ComponentChildren;
  if (setup.mode === 'partial') {
    const axisIsX = setup.axis === 'x';
    const slope = partialSlope(setup.f, setup.axis, setup.a);
    const eqn = sp.sectionEq(axisIsX ? 'x' : 'y', axisIsX ? ay : ax);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {sp.plain}</M>
        </span>
        <span class="q" data-readout="a">
          <M>
            a = (<b>{coord(ax)}</b>, <b>{coord(ay)}</b>)
          </M>
        </span>
        <span class="q" data-readout="value">
          <M>
            f(a) = <b>{fmt(fa, 4)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="section">
          החתך {axisIsX ? 'y' : 'x'} = <M>{coord(axisIsX ? ay : ax)}</M>: <M>{eqn.text}</M>
        </span>
        <span class="q" data-readout="slope">
          <M>
            {axisIsX ? 'f_x' : 'f_y'}(a) = <b>{fmt(slope, 4)}</b>
          </M>
        </span>
      </>
    );
  } else if (setup.mode === 'direction') {
    const u = unit(setup.deg);
    const g = grad(setup.f, ax, ay);
    const D = dirDeriv(setup.f, setup.a, setup.deg);
    const qq = quotient(setup.f, setup.a, setup.deg, setup.h);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {sp.plain}</M>
        </span>
        <span class="q" data-readout="a">
          <M>
            a = (<b>{coord(ax)}</b>, <b>{coord(ay)}</b>)
          </M>
        </span>
        <span class="q" data-readout="u">
          <M>
            û = (cos {setup.deg}°, sin {setup.deg}°) = <b>{vec(u)}</b>
          </M>
        </span>
        <span class="q" data-readout="grad">
          <M>
            ∇f(a) = <b>{vec(g, 4)}</b>
          </M>
        </span>
        <span class="q" data-readout="dirderiv">
          <M>
            D<sub>û</sub>f(a) = ∇f(a)·û = <b>{fmt(D, 4)}</b>
          </M>
        </span>
        {setup.secant && (
          <>
            <span class="q" data-readout="quotient">
              <M>
                (φ(h) − φ(0))/h = <b>{fmt(qq, 5)}</b>, h = {fmt(setup.h, 3)}
              </M>
            </span>
            <span class="q" data-readout="gap">
              <M>
                |מנה − D<sub>û</sub>f| = <b>{fmt(Math.abs(qq - D), 3)}</b>
              </M>
            </span>
          </>
        )}
      </>
    );
  } else {
    const h = setup.h;
    const f = sp.f;
    const [v00, v10, v01, v11] = [f(ax, ay), f(ax + h, ay), f(ax, ay + h), f(ax + h, ay + h)];
    const mq = mixedQuotient(setup.f, setup.a, h);
    const exact = sp.fxy(ax, ay);
    const xy = v11 - v10 - (v01 - v00);
    const yx = v11 - v01 - (v10 - v00);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>f(x, y) = {sp.plain}</M>
        </span>
        <span class="q" data-readout="a">
          <M>
            (x, y) = (<b>{coord(ax)}</b>, <b>{coord(ay)}</b>)
          </M>
        </span>
        <span class="q" data-readout="h">
          <M>
            h = <b>{fmt(h, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="corners">
          <M>
            + f(x, y) = {fmt(v00, 6)}, − f(x+h, y) = {fmt(v10, 6)}, − f(x, y+h) = {fmt(v01, 6)}, + f(x+h, y+h) = {fmt(v11, 6)}
          </M>
        </span>
        <span class="q" data-readout="quotient">
          <M>
            [f(x+h, y+h) − f(x+h, y) − f(x, y+h) + f(x, y)]/h² = <b>{fmt(mq, 5)}</b>
          </M>
        </span>
        <span class="q" data-readout="fxy">
          <M>
            f_xy(a) = f_yx(a) = <b>{fmt(exact, 5)}</b>
          </M>
        </span>
        <span class="rtl-row" data-readout="order-xy">
          <b>x ואז y</b>:{' '}
          <M>
            [f(x+h, y+h) − f(x, y+h)] − [f(x+h, y) − f(x, y)] = {fmt(yx, 5)}
          </M>
        </span>
        <span class="rtl-row" data-readout="order-yx">
          <b>y ואז x</b>:{' '}
          <M>
            [f(x+h, y+h) − f(x+h, y)] − [f(x, y+h) − f(x, y)] = {fmt(xy, 5)}
          </M>
        </span>
        <span class="rtl-row" data-readout="same">
          שני הסדרים משתמשים באותן ארבע פינות, ולכן נותנים אותו מספר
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
      cursor="pointer"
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
          <label class="sl-select" data-control="preset">
            <span class="sl-lab">הפונקציה</span>
            <select
              dir="ltr"
              value={setup.f}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (isSpId(id) && id !== cur.current.f) {
                  apply({ f: id, a: [...SP[id].a0] });
                  setLive(describe(cur.current));
                }
              }}
            >
              {SP_IDS.map((id) => (
                <option key={id} value={id}>
                  {`f(x, y) = ${SP[id].plain}`}
                </option>
              ))}
            </select>
          </label>
          {setup.mode === 'partial' && (
            <label class="sl-select" data-control="axis">
              <span class="sl-lab">גוזרים לפי</span>
              <select
                dir="ltr"
                value={setup.axis}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value === 'y' ? 'y' : 'x';
                  if (v !== cur.current.axis) {
                    apply({ axis: v });
                    setLive(describe(cur.current));
                  }
                }}
              >
                <option value="x">x</option>
                <option value="y">y</option>
              </select>
            </label>
          )}
          {setup.mode === 'direction' && (
            <>
              <div class="group" role="group" aria-label="מנת הפרש">
                <Toggle label="מנת הפרש" on={setup.secant} swatch="var(--ink)" onChange={(on) => apply({ secant: on })} />
              </div>
              <div class="sl-ctl" data-control="deg">
                <Slider label="הזווית של û" value={setup.deg} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={setDeg} />
              </div>
            </>
          )}
          {(setup.mode === 'mixed' || (setup.mode === 'direction' && setup.secant)) && (
            <div class="sl-ctl" data-control="h">
              <Slider label="גודל h" value={hLog(setup.h)} min={-3} max={0} step={0.01} format={() => fmt(setup.h, 3)} onChange={(u) => setH(10 ** u)} />
            </div>
          )}
        </>
      }
    />
  );
}
