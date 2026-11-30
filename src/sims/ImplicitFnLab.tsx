/**
 * ImplicitFnLab (chapter 10.6, implicit functions): two modes on one curve F(x, y) = 0 (registry IC) or one surface
 * F(x, y, z) = 0 (registry ISF). Maths: src/math/implicitfn.ts, whose STORED closed forms of F, F_x, F_y (F_z) and of the
 * parametrisations give every number a readout shows. "Is the curve inside the box a graph y = y(x)?" is a PROBE computed from
 * a dense sampling of the parametrisation (labelled so in the readout and the caption), never a proof; the patch of the
 * surface over a disc is found by Newton's method in z (also a probe). The plane view is math space: LTR, x to the right,
 * y up, EQUAL scales on both axes; sliders for math quantities are `dir="ltr"`. One canvas, so nothing overflows sideways at
 * 390 px. (Chapter 5's ImplicitLab is a different figure.)
 * Colour and shape code (never colour alone): the curve F = 0 = --curve, bold; the point = ink, filled; the box = --delta
 * outline with a --delta-band fill; the piece of the curve inside the box when it IS a graph = accent, bold, with its tangent
 * line (accent, thin); when it is NOT a graph, two hollow rings (ink) joined by a DOTTED vertical (a dotted horizontal with
 * `swap`); the tangent line is still drawn wherever ∇F ≠ 0 (vertical at F_y = 0); ∇F = accent, a SOLID shaft with a FILLED head, drawn at a fixed screen length at the true angle (⟂ to the curve).
 *
 * mode 'curve' (button "עקום"): the plane with the curve, the point r(t), the box of half-width w about it. When F_y ≠ 0 and
 *     the piece inside the box is a graph the piece is bold accent with the tangent of slope −F_x/F_y; when it is not a graph the
 *     readout says "בקופסה הזאת העקום אינו גרף של פונקציה y(x)" and two points on one vertical line are marked. `grad` adds
 *     ∇F. `swap` reads the curve as x = x(y): the vertical-line test becomes the horizontal-line test, the slope is
 *     dx/dy = −F_y/F_x. t by the slider, by dragging on the canvas (the nearest parameter on the curve), ←/→ (0.05) and play;
 *     w by a log slider (0.05…1.5).
 * mode 'surface' (button "משטח"): an axonometric view of the surface as a wireframe of circles (constant z) and meridians
 *     (constant angle), the point P(θ, h) (sliders θ and h), and, when F_z ≠ 0, the patch of the surface over a small disc
 *     (radius 0.4) about (x₀, y₀): bold accent circles and spokes lifted onto the surface by solving F = 0 for z, a translucent
 *     accent fill, the disc's footprint dashed on the floor and a dotted vertical from P to the floor. Where F_z = 0 (the
 *     equator of the sphere and the ellipsoid, the cone's vertex) the patch is not drawn and the readout says so. Drag on the
 *     canvas rotates the view (azimuth, elevation 5…80°), ←/→ turn it by 5°.
 *
 * Props (defaults): id (required); mode ('curve'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * f (an IC id: circle, folium, lemniscate, sideparab, cubic; 'circle'); t (the preset's t0, clamped to its range, rounded to
 * 0.01); w (0.5, 0.05…1.5); grad (false); swap (false); s (an ISF id: sphere, ellipsoid, cone; 'sphere'); theta (45, degrees
 * 0…359); h (1, rounded to 0.01, clamped to the surface's range); az (40) and el (22, clamped to 5…80), degrees.
 * Every prop is also a step key (`<Step fig=… set={{…}}>`); a key left out keeps its value; a new `f` without t puts t at that
 * preset's t0 (the same f keeps t); a new `s` without h keeps h clamped into the new range. A step and the reset button stop
 * play. A state set by a step never ticks a task, and a state that already had a task's property when a step or reset made it
 * must be left and found again. The learner can pick the curve ("העקום") and the surface ("המשטח") from selects.
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select, button, toggle or play):
 *   curve:   ic-vertical (t within 0.03 of a parameter where the tangent is vertical: F_y = 0, F_x ≠ 0), ic-shrink (not at a
 *            special point, swap off, w ≤ 0.2 and the piece in the box is a graph), ic-cross (preset folium or lemniscate, the
 *            point within 0.05 of the crossing (0, 0)), ic-swap (swap turned on with t within 0.03 of a vertical-tangent
 *            parameter)
 *   surface: is-equator (preset sphere or ellipsoid, |h| ≤ 0.05)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "עקום", "משטח"; curve: "הצגת ∇F" (grad), "קריאה כ-x(y)" (swap); curve, when
 *     motion is allowed (not in still mode): "הפעלה" (starts; loops over the range) and, while playing, "עצירה"; "איפוס"
 *     (reset, on the canvas)
 *   [data-control="preset"] select    curve: "העקום" (option values are the IC ids); surface: "המשטח" (the ISF ids)
 *   [data-control="t"] input          curve: t (the preset's range, step 0.01)
 *   [data-control="w"] input          curve: log10 w (log10 0.05 … log10 1.5, step 0.01)
 *   [data-control="theta"] input      surface: θ (0…359, step 1);  [data-control="h"] input  surface: h (step 0.01)
 *   canvas                            curve: drag moves t to the nearest parameter; surface: drag rotates; ←/→ move t (0.05) or
 *                                     turn the view (5°)
 *   [data-readout=…]                  curve: fn, t, point, fx, fy, slope (when F_y ≠ 0, or with swap when F_x ≠ 0), fy0 (F_y = 0,
 *                                     or F_x = 0 with swap), cross (F_x = F_y = 0), box (the verdict; data-graph="yes" | "no"),
 *                                     probe (the note that it is a probe)
 *                                     surface: fn, point, fx, fy, fz, zx and zy (when F_z ≠ 0), fz0 (F_z = 0)
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  IC,
  IC_IDS,
  curveInBox,
  ISF,
  ISF_IDS,
  isIcId,
  isIsfId,
  probeBox,
  slope,
  slopeSwap,
  specialNear,
  surfaceHeight,
  zPartials,
  type IcId,
  type IsfId,
  type Vec2,
  type Vec3,
} from '~/math/implicitfn';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, makePlot, type Box, type Plot } from './core/plot';
import { drawWire, fillPoly } from './core/graph3d';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import './ImplicitFnLab.css';

export type ImplicitMode = 'curve' | 'surface';

export interface ImplicitFnLabProps {
  id: string;
  mode?: ImplicitMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: ImplicitMode[];
  /** an IC id */
  f?: string;
  t?: number;
  w?: number;
  grad?: boolean;
  swap?: boolean;
  /** an ISF id */
  s?: string;
  theta?: number;
  h?: number;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: ImplicitMode;
  f: IcId;
  t: number;
  w: number;
  grad: boolean;
  swap: boolean;
  s: IsfId;
  theta: number;
  h: number;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'ic-vertical': `בחרו את המעגל והזיזו את הנקודה אל מקום שבו המשיק אנכי. מה קורה שם ל-${ltr('F_y')}, ומה קורה לקופסה, בכל גודל שלה?`,
  'ic-shrink': `הזיזו את הנקודה למקום שבו ${ltr('F_y ≠ 0')} והקטינו את הקופסה עד חצי ${ltr('0.2')} או פחות. מה קורה לחלק של העקום שבתוכה?`,
  'ic-cross': `בחרו את עלה דפנה או את הלמניסקטה והביאו את הנקודה אל נקודת החיתוך. מה ${ltr('F_x')} ו-${ltr('F_y')} שם, ומה אפשר להגיד על הקופסה?`,
  'ic-swap': `הזיזו את הנקודה אל מקום שבו המשיק אנכי והדליקו את "קריאה כ-x(y)". מה קורה עכשיו לקופסה?`,
  'is-equator': `בחרו את הספירה או את האליפסואיד והורידו את ${ltr('h')} אל קו המשווה (קרוב ל-0.05 ממנו). מה קורה ל-${ltr('F_z')} ולמשטח שמעל הדיסקה?`,
};

const MODE_LABEL: Record<ImplicitMode, string> = { curve: 'עקום', surface: 'משטח' };

const T_STEP = 0.01;
const W_MIN = 0.05;
const W_MAX = 1.5;
const PAT_R = 0.4;
const SPECIAL_TOL = 0.03;
const CROSS_TOL = 0.05;
const EQUATOR_TOL = 0.05;
const TAU = 2 * Math.PI;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toPrecision(10));
const minus = (s: string) => s.replace(/-/g, '−');
const fmt = (x: number, sig = 4) => (Number.isNaN(x) ? '—' : Math.abs(x) < 1e-12 ? '0' : minus(sci(x, sig)));
const vec = (u: readonly number[], sig = 3) => `(${u.map((v) => fmt(v, sig)).join(', ')})`;
const fixT = (id: IcId, t: number) => clamp(roundTo(t, T_STEP), IC[id].range[0], IC[id].range[1]);
const fixW = (w: number) => clamp(Number(w.toPrecision(3)), W_MIN, W_MAX);
const fixH = (id: IsfId, h: number) => clamp(roundTo(h, 0.01), ISF[id].hRange[0], ISF[id].hRange[1]);
const fixTheta = (d: number) => ((Math.round(d) % 360) + 360) % 360;
const fixEl = (e: number) => clamp(e, 5, 80);
const wrapAz = (a: number) => ((a % 360) + 360) % 360;
const rad = (d: number) => (d * Math.PI) / 180;
const wLog = (w: number) => Math.log10(w);

/* ---- canvas helpers */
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

/** the plot of a window drawn at EQUAL scales on both axes inside `box`, centred */
function equalPlot(box: Box, win: { x: [number, number]; y: [number, number] }): Plot {
  const sc = Math.min(box.w / (win.x[1] - win.x[0]), box.h / (win.y[1] - win.y[0]));
  const cx = (win.x[0] + win.x[1]) / 2;
  const cy = (win.y[0] + win.y[1]) / 2;
  return makePlot(box, { min: cx - box.w / (2 * sc), max: cx + box.w / (2 * sc) }, { min: cy - box.h / (2 * sc), max: cy + box.h / (2 * sc) });
}

/** the curve over its range (and over its `extra` ranges, geometric in |t|) as polylines of parameters */
function curveRuns(id: IcId): number[][] {
  const P = IC[id];
  const out: number[][] = [];
  const main: number[] = [];
  const N = 600;
  for (let i = 0; i <= N; i++) main.push(P.range[0] + ((P.range[1] - P.range[0]) * i) / N);
  out.push(main);
  for (const [a, b] of P.extra ?? []) {
    const sg = a < 0 ? -1 : 1;
    const lo = Math.abs(a);
    const hi = Math.abs(b);
    const run: number[] = [];
    for (let i = 0; i <= 300; i++) run.push(sg * lo * (hi / lo) ** (i / 300));
    out.push(sg < 0 ? run.reverse() : run);
  }
  return out;
}

interface Rule {
  needs: (keyof Setup)[];
  event?: boolean;
  state: (s: Setup, patch: Partial<Setup>, prev: Setup) => boolean;
}

export default function ImplicitFnLab(props: ImplicitFnLabProps) {
  const startMode: ImplicitMode = props.mode ?? 'curve';
  const modes: ImplicitMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: IcId = isIcId(props.f) ? props.f : 'circle';
    const s: IsfId = isIsfId(props.s) ? props.s : 'sphere';
    return {
      mode: startMode,
      f,
      t: fixT(f, props.t ?? IC[f].t0),
      w: fixW(props.w ?? 0.5),
      grad: props.grad ?? false,
      swap: props.swap ?? false,
      s,
      theta: fixTheta(props.theta ?? 45),
      h: fixH(s, props.h ?? 1),
      az: wrapAz(props.az ?? 40),
      el: fixEl(props.el ?? 22),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const [narrow, setNarrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const plot = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const rot = useRef<{ x: number; y: number } | null>(null);
  const mounted = useMounted();
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());

  const atVertical = (s: Setup) => specialNear(s.f, s.t, SPECIAL_TOL)?.kind === 'vertical';
  const RULES: Record<string, Rule> = {
    'ic-vertical': { needs: ['t', 'f'], state: (s) => s.mode === 'curve' && atVertical(s) },
    'ic-shrink': {
      needs: ['w', 't', 'f', 'swap'],
      state: (s) => {
        if (s.mode !== 'curve' || s.swap || s.w > 0.2 + 1e-9 || specialNear(s.f, s.t, SPECIAL_TOL)) return false;
        const r = IC[s.f].r(s.t);
        if (Math.abs(IC[s.f].Fy(r[0], r[1])) < 1e-3) return false;
        return probeBox(s.f, s.t, s.w).isGraph;
      },
    },
    'ic-cross': {
      needs: ['t', 'f'],
      state: (s) => {
        if (s.mode !== 'curve' || (s.f !== 'folium' && s.f !== 'lemniscate')) return false;
        const r = IC[s.f].r(s.t);
        return Math.hypot(r[0], r[1]) <= CROSS_TOL;
      },
    },
    'ic-swap': { needs: ['swap', 't', 'f'], state: (s) => s.mode === 'curve' && s.swap && atVertical(s) },
    'is-equator': { needs: ['h', 's'], state: (s) => s.mode === 'surface' && (s.s === 'sphere' || s.s === 'ellipsoid') && Math.abs(s.h) <= EQUATOR_TOL + 1e-9 },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const done = (t: string) => {
    if (props.tasks?.includes(t)) markTask(`${props.id}:${t}`);
  };
  const rebase = (s: Setup) => {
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as ImplicitMode) ? (st.mode as ImplicitMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        const newF = isIcId(st.f) && st.f !== prev.f;
        if (isIcId(st.f)) next.f = st.f;
        next.t = fixT(next.f, num(st.t) ?? (newF ? IC[next.f].t0 : prev.t));
        const sw = num(st.w);
        if (sw !== null && sw > 0) next.w = fixW(sw);
        next.grad = bool(st.grad) ?? prev.grad;
        next.swap = bool(st.swap) ?? prev.swap;
        if (isIsfId(st.s)) next.s = st.s;
        const sth = num(st.theta);
        if (sth !== null) next.theta = fixTheta(sth);
        next.h = fixH(next.s, num(st.h) ?? prev.h);
        const saz = num(st.az);
        if (saz !== null) next.az = wrapAz(saz);
        const sel = num(st.el);
        if (sel !== null) next.el = fixEl(sel);
        setPlaying(false);
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const probe = useMemo(() => (s0.mode === 'curve' ? probeBox(s0.f, s0.t, s0.w, s0.swap) : { isGraph: true, pair: null }), [s0.mode, s0.f, s0.t, s0.w, s0.swap]);
  const boxPieces = useMemo(() => (s0.mode === 'curve' ? curveInBox(s0.f, s0.t, s0.w) : []), [s0.mode, s0.f, s0.t, s0.w]);
  const runsT = useMemo(() => curveRuns(s0.f), [s0.f]);

  /* ---------------------------------------------------------------- drawing */
  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const nar = view.w < 520;
    const fs = nar ? 11 : 12;
    const font = (w8: number, size = fs) => `${w8} ${size}px ${p.fontUi}`;
    if (s0.mode === 'surface') return drawSurface(ctx, view, p);
    const sp = IC[s0.f];
    const box: Box = { x: 40, y: 8, w: Math.max(1, view.w - 40 - 12), h: Math.max(1, view.h - 8 - 28) };
    const pl = equalPlot(box, sp.window);
    plot.current = pl;
    drawAxes(ctx, pl, p);
    if (pl.y.min < 0 && pl.y.max > 0) line(ctx, box.x, pl.py(0), box.x + box.w, pl.py(0), withAlpha(p.ink2, 0.7), 1.1);
    if (pl.x.min < 0 && pl.x.max > 0) line(ctx, pl.px(0), box.y, pl.px(0), box.y + box.h, withAlpha(p.ink2, 0.7), 1.1);
    haloText(ctx, p, 'x', box.x + box.w - 8, pl.y.min < 0 && pl.y.max > 0 ? pl.py(0) - 9 : box.y + box.h - 9, { font: font(700), color: p.ink2 });
    haloText(ctx, p, 'y', pl.x.min < 0 && pl.x.max > 0 ? pl.px(0) + 9 : box.x + 9, box.y + 9, { font: font(700), color: p.ink2 });
    const P = (u: Vec2): [number, number] => [pl.px(u[0]), pl.py(u[1])];
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();

    // the curve F = 0
    ctx.save();
    ctx.strokeStyle = p.curve;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    for (const run of runsT) {
      ctx.beginPath();
      run.forEach((u, i) => {
        const [sx, sy] = P(sp.r(u));
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }
    ctx.restore();

    const r = sp.r(s0.t);
    const [rx, ry] = P(r);
    const w = s0.w;
    // the box
    const bx0 = pl.px(r[0] - w);
    const bx1 = pl.px(r[0] + w);
    const by0 = pl.py(r[1] + w);
    const by1 = pl.py(r[1] - w);
    ctx.save();
    ctx.fillStyle = p.deltaBand;
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.restore();

    if (probe.isGraph) {
      // the piece inside the box, bold accent, and the tangent of slope −F_x/F_y (−F_y/F_x with swap)
      ctx.save();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const run of boxPieces) {
        ctx.beginPath();
        run.forEach((u, i) => {
          const [sx, sy] = P(u);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
      }
      ctx.restore();
      const m = s0.swap ? slopeSwap(s0.f, r[0], r[1]) : slope(s0.f, r[0], r[1]);
      if (m !== null) {
        const k = (1.25 * w) / Math.max(1, Math.abs(m));
        const d: Vec2 = s0.swap ? [m, 1] : [1, m];
        const [ax, ay] = P([r[0] - k * d[0], r[1] - k * d[1]]);
        const [bx, by] = P([r[0] + k * d[0], r[1] + k * d[1]]);
        line(ctx, ax, ay, bx, by, p.accent, 1.8);
      }
    } else if (probe.pair) {
      const [a, b] = probe.pair;
      const [ax, ay] = P(a);
      const [bx, by] = P(b);
      line(ctx, ax, ay, bx, by, p.ink, 1.8, [1.5, 4]);
      ring(ctx, ax, ay, 5.4, p.ink, p.paper, 2.2);
      ring(ctx, bx, by, 5.4, p.ink, p.paper, 2.2);
    }
    if (!probe.isGraph) {
      // the level curve still has a tangent wherever ∇F ≠ 0 (a vertical one at F_y = 0): along (−F_y, F_x)
      const fx = sp.Fx(r[0], r[1]);
      const fy = sp.Fy(r[0], r[1]);
      const L = Math.hypot(fx, fy);
      if (L > 1e-9) {
        const k = 1.25 * w;
        const [ax, ay] = P([r[0] + (k * fy) / L, r[1] - (k * fx) / L]);
        const [bx, by] = P([r[0] - (k * fy) / L, r[1] + (k * fx) / L]);
        line(ctx, ax, ay, bx, by, p.accent, 1.8);
      }
    }

    // ∇F, at a fixed screen length and its true angle
    if (s0.grad) {
      const fx = sp.Fx(r[0], r[1]);
      const fy = sp.Fy(r[0], r[1]);
      const L = Math.hypot(fx, fy);
      if (L > 1e-9) {
        const len = 0.17 * Math.min(box.w, box.h);
        const hx = rx + (len * fx) / L;
        const hy = ry - (len * fy) / L;
        arrow(ctx, rx, ry, hx, hy, { color: p.accent, width: 2.8, head: 10 });
        haloText(ctx, p, '∇F', hx + 10, hy - 8, { font: font(700, 13), color: p.accent });
      }
    }
    dot(ctx, rx, ry, 5.6, p.ink, p.paper);
    ctx.restore();
  };

  /** the 3D view of the surface */
  const drawSurface = (ctx: CanvasRenderingContext2D, view: FrameInfo['view'], p: Palette) => {
    const S = ISF[s0.s];
    const cam = camera(s0.az, s0.el);
    const R = S.extent * 1.45;
    const scale = (Math.min(view.w, view.h) * 0.5 * 0.94) / R;
    const Pr = makeProjector(cam, { cx: view.w / 2, cy: view.h / 2 + 4, scale });
    const px = (v: Vec3): [number, number, number] => Pr(v);
    const strokeSeg = (a: Vec3, b: Vec3, color: string, width: number, dash: number[] = []) => {
      const A = px(a);
      const B = px(b);
      line(ctx, A[0], A[1], B[0], B[1], color, width, dash);
    };
    const O = px([0, 0, 0]);
    const AX: Vec3[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const names = ['x', 'y', 'z'];
    const Lx = S.extent * 1.25;
    AX.forEach((e, m) => {
      const neg = px([-Lx * e[0], -Lx * e[1], -Lx * e[2]]);
      const end = px([Lx * e[0], Lx * e[1], Lx * e[2]]);
      line(ctx, neg[0], neg[1], O[0], O[1], p.ink3, 1.1, [5, 4]);
      arrow(ctx, O[0], O[1], end[0], end[1], { color: p.ink3, width: 1.5, head: 8 });
      const lab = px([(Lx + 0.35) * e[0], (Lx + 0.35) * e[1], (Lx + 0.35) * e[2]]);
      haloText(ctx, p, names[m], lab[0], lab[1], { font: `italic 700 15px ${p.fontUi}`, color: p.ink2 });
    });
    // the wireframe: circles of constant h and meridians of constant θ
    const [h0, h1] = S.hRange;
    const runs: Vec3[][] = [];
    const NH = 9;
    for (let i = 0; i <= NH; i++) {
      const h = h0 + ((h1 - h0) * i) / NH;
      const c: Vec3[] = [];
      for (let k = 0; k <= 96; k++) c.push(S.param((TAU * k) / 96, h));
      runs.push(c);
    }
    for (let k = 0; k < 12; k++) {
      const m: Vec3[] = [];
      for (let i = 0; i <= 60; i++) m.push(S.param((TAU * k) / 12, h0 + ((h1 - h0) * i) / 60));
      runs.push(m);
    }
    drawWire(ctx, runs, px, [-R, R], { color: p.curve, width: 1.1, alpha: 0.7, fade: 0.65 });

    // the point, its disc, the patch
    const P0 = S.param(rad(s0.theta), s0.h);
    const fz = S.Fz(P0[0], P0[1], P0[2]);
    const Pp = px(P0);
    const foot = px([P0[0], P0[1], 0]);
    strokeSeg(P0, [P0[0], P0[1], 0], p.ink3, 1.2, [1.5, 4]);
    const discRun: Vec3[] = [];
    for (let k = 0; k <= 64; k++) discRun.push([P0[0] + PAT_R * Math.cos((TAU * k) / 64), P0[1] + PAT_R * Math.sin((TAU * k) / 64), 0]);
    drawWire(ctx, [discRun], px, [-R, R], { color: p.accent, width: 1.5, alpha: 1, fade: 0, dash: [5, 4] });
    ring(ctx, foot[0], foot[1], 3.4, p.ink, p.paper, 1.6);
    if (Math.abs(fz) >= 1e-9) {
      const lift = (x: number, y: number): Vec3 | null => {
        const z = surfaceHeight(s0.s, x, y, P0[2]);
        return Number.isFinite(z) ? [x, y, z] : null;
      };
      const patchRuns: Vec3[][] = [];
      const collect = (pts: (Vec3 | null)[]) => {
        let c: Vec3[] = [];
        for (const q of pts) {
          if (q) c.push(q);
          else {
            if (c.length > 1) patchRuns.push(c);
            c = [];
          }
        }
        if (c.length > 1) patchRuns.push(c);
      };
      for (const k of [1, 2, 3]) {
        const rho = (PAT_R * k) / 3;
        const pts: (Vec3 | null)[] = [];
        for (let a = 0; a <= 48; a++) pts.push(lift(P0[0] + rho * Math.cos((TAU * a) / 48), P0[1] + rho * Math.sin((TAU * a) / 48)));
        collect(pts);
      }
      for (let a = 0; a < 8; a++) {
        const pts: (Vec3 | null)[] = [];
        for (let k = 0; k <= 12; k++) pts.push(lift(P0[0] + ((PAT_R * k) / 12) * Math.cos((TAU * a) / 8), P0[1] + ((PAT_R * k) / 12) * Math.sin((TAU * a) / 8)));
        collect(pts);
      }
      const rim: (Vec3 | null)[] = [];
      for (let a = 0; a < 48; a++) rim.push(lift(P0[0] + PAT_R * Math.cos((TAU * a) / 48), P0[1] + PAT_R * Math.sin((TAU * a) / 48)));
      if (rim.every((q) => q)) fillPoly(ctx, rim as Vec3[], px, p.accent, 0.22);
      drawWire(ctx, patchRuns, px, [-R, R], { color: p.accent, width: 2.4, alpha: 1, fade: 0 });
    }
    dot(ctx, Pp[0], Pp[1], 5.6, p.ink, p.paper);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.6, worldHeight: 1, animate: false });
  useEffect(invalidate, [setup, narrow, probe]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const upd = () => setNarrow(el.getBoundingClientRect().width < 520);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const win = IC[setup.f].window;
  const base = (win.x[1] - win.x[0]) / (win.y[1] - win.y[0]);
  const aspect = setup.mode === 'surface' ? 1.2 : narrow ? clamp(base, 0.95, 1.5) : clamp(base, 1.2, 2.2);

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
    const nv = fixT(c.f, v);
    if (nv !== c.t) apply({ t: nv });
  };
  const userT = (v: number) => {
    setPlaying(false);
    setT(v);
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
      const sp = IC[c.f];
      const [t0, t1] = sp.range;
      let t = c.t + (dt * (t1 - t0)) / sp.seconds;
      if (t >= t1) t = t0 + (t - t1);
      apply({ t: clamp(t, t0, t1) });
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

  /** the parameter whose point is nearest to the pointer, on the current curve (its stored range) */
  const nearestT = (e: PointerEvent) => {
    const pl = plot.current;
    const sp = IC[cur.current.f];
    if (!pl) return cur.current.t;
    let best = sp.range[0];
    let bd = Infinity;
    for (let i = 0; i <= 800; i++) {
      const t = sp.range[0] + ((sp.range[1] - sp.range[0]) * i) / 800;
      const q = sp.r(t);
      const d = (pl.px(q[0]) - e.offsetX) ** 2 + (pl.py(q[1]) - e.offsetY) ** 2;
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  };
  const onPointerDown = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (cur.current.mode === 'curve') {
      dragging.current = true;
      userT(nearestT(e));
    } else rot.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    if (cur.current.mode === 'curve') {
      if (dragging.current) userT(nearestT(e));
    } else if (rot.current) {
      const dx = e.clientX - rot.current.x;
      const dy = e.clientY - rot.current.y;
      rot.current = { x: e.clientX, y: e.clientY };
      apply({ az: wrapAz(cur.current.az - dx * 0.5), el: fixEl(cur.current.el + dy * 0.4) });
    }
  };
  const onPointerUp = () => {
    if (dragging.current) setLive(describe(cur.current));
    dragging.current = false;
    rot.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const sgn = e.key === 'ArrowLeft' ? -1 : 1;
    if (cur.current.mode === 'curve') userT(cur.current.t + 0.05 * sgn);
    else apply({ az: wrapAz(cur.current.az + 5 * sgn) });
    e.preventDefault();
    setLive(describe(cur.current));
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;

  function describe(s: Setup): string {
    if (s.mode === 'curve') {
      const r = IC[s.f].r(s.t);
      const m = s.swap ? slopeSwap(s.f, r[0], r[1]) : slope(s.f, r[0], r[1]);
      const pb = probeBox(s.f, s.t, s.w, s.swap);
      return `t = ${fmt(s.t, 3)}, (x, y) = ${vec(r)}: ${m === null ? (s.swap ? 'F_x = 0' : 'F_y = 0') : `${s.swap ? 'dx/dy' : 'dy/dx'} = ${fmt(m, 3)}`}; ${pb.isGraph ? 'בקופסה העקום הוא גרף' : 'בקופסה העקום אינו גרף'}.`;
    }
    const S = ISF[s.s];
    const P0 = S.param(rad(s.theta), s.h);
    const zp = zPartials(s.s, P0[0], P0[1], P0[2]);
    return `P = ${vec(P0)}: ${zp ? `z_x = ${fmt(zp[0], 3)}, z_y = ${fmt(zp[1], 3)}` : 'F_z = 0'}.`;
  }

  const sp = IC[setup.f];
  const label =
    setup.mode === 'curve'
      ? `איור חי: העקום ${sp.text}, הנקודה עליו וקופסה סביבה. החלק של העקום בתוך הקופסה ${probe.isGraph ? 'הוא גרף של פונקציה ומסומן בעבה, עם המשיק שלו' : 'אינו גרף של פונקציה: שתי נקודות על ישר אחד מסומנות בטבעות'}${setup.swap ? ', כשקוראים את העקום כ-x(y)' : ''}. הבדיקה נומרית: דגימה של העקום.${setup.grad ? ' החץ הוא הגרדיאנט ∇F, ניצב לעקום.' : ''}`
      : `איור חי: המשטח ${ISF[setup.s].name} ${ISF[setup.s].text}, בהטלה אקסונומטרית. הנקודה P מסומנת, ומעל דיסקה קטנה סביב ההטלה שלה על המישור האופקי מסומן חלק המשטח כגרף של z(x, y), אם F_z שונה מאפס. גררו כדי לסובב.`;

  let readout: ComponentChildren;
  if (setup.mode === 'curve') {
    const r = sp.r(setup.t);
    const fx = sp.Fx(r[0], r[1]);
    const fy = sp.Fy(r[0], r[1]);
    const m = setup.swap ? slopeSwap(setup.f, r[0], r[1]) : slope(setup.f, r[0], r[1]);
    const cross = Math.abs(fx) < 1e-9 && Math.abs(fy) < 1e-9;
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>F(x, y) = {sp.text.replace(/ = 0$/, '')}</M>
        </span>
        <span class="q" data-readout="t">
          <M>
            t = <b>{fmt(setup.t, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="point">
          <M>
            (x, y) = <b>{vec(r)}</b>
          </M>
        </span>
        <span class="q" data-readout="fx">
          <M>
            F<sub>x</sub> = <b>{fmt(fx, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="fy">
          <M>
            F<sub>y</sub> = <b>{fmt(fy, 3)}</b>
          </M>
        </span>
        {m !== null ? (
          <span class="q" data-readout="slope">
            <M>
              {setup.swap ? (
                <>
                  dx/dy = −F<sub>y</sub>/F<sub>x</sub> = <b>{fmt(m, 3)}</b>
                </>
              ) : (
                <>
                  dy/dx = −F<sub>x</sub>/F<sub>y</sub> = <b>{fmt(m, 3)}</b>
                </>
              )}
            </M>
          </span>
        ) : (
          <span class="rtl-row" data-readout="fy0">
            <b>
              <M>{setup.swap ? 'F_x = 0' : 'F_y = 0'}</M>
            </b>
            : אין שיפוע {setup.swap ? <M>dx/dy</M> : <M>dy/dx</M>} כאן
          </span>
        )}
        {cross && (
          <span class="rtl-row" data-readout="cross">
            <M>F_x = F_y = 0</M>: נקודת חיתוך של העקום עם עצמו
          </span>
        )}
        <span class="rtl-row" data-readout="box" data-graph={probe.isGraph ? 'yes' : 'no'}>
          <b>
            {probe.isGraph ? (
              <>
                בקופסה הזאת העקום הוא גרף של פונקציה <M>{setup.swap ? 'x(y)' : 'y(x)'}</M>
              </>
            ) : (
              <>
                בקופסה הזאת העקום אינו גרף של פונקציה <M>{setup.swap ? 'x(y)' : 'y(x)'}</M>
              </>
            )}
          </b>
        </span>
        <span class="rtl-row" data-readout="probe">
          זו בדיקה נומרית (דגימה של העקום) ולא הוכחה
        </span>
      </>
    );
  } else {
    const S = ISF[setup.s];
    const P0 = S.param(rad(setup.theta), setup.h);
    const fx = S.Fx(P0[0], P0[1], P0[2]);
    const fy = S.Fy(P0[0], P0[1], P0[2]);
    const fz = S.Fz(P0[0], P0[1], P0[2]);
    const zp = zPartials(setup.s, P0[0], P0[1], P0[2]);
    readout = (
      <>
        <span class="q" data-readout="fn">
          <M>
            {S.name}: F(x, y, z) = {S.text.replace(/ = 0$/, '')}
          </M>
        </span>
        <span class="q" data-readout="point">
          <M>
            P = <b>{vec(P0)}</b>
          </M>
        </span>
        <span class="q" data-readout="fx">
          <M>
            F<sub>x</sub> = <b>{fmt(fx, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="fy">
          <M>
            F<sub>y</sub> = <b>{fmt(fy, 3)}</b>
          </M>
        </span>
        <span class="q" data-readout="fz">
          <M>
            F<sub>z</sub> = <b>{fmt(fz, 3)}</b>
          </M>
        </span>
        {zp ? (
          <>
            <span class="q" data-readout="zx">
              <M>
                z<sub>x</sub> = −F<sub>x</sub>/F<sub>z</sub> = <b>{fmt(zp[0], 3)}</b>
              </M>
            </span>
            <span class="q" data-readout="zy">
              <M>
                z<sub>y</sub> = −F<sub>y</sub>/F<sub>z</sub> = <b>{fmt(zp[1], 3)}</b>
              </M>
            </span>
          </>
        ) : (
          <span class="rtl-row" data-readout="fz0">
            <b>
              <M>F_z = 0</M>
            </b>
            : המשטח אינו גרף של <M>z(x, y)</M> סביב הנקודה הזאת, ולכן אין <M>z_x</M> ו-<M>z_y</M> כאן
            {setup.s === 'cone' ? ' (קודקוד החרוט: גם הנגזרות האחרות מתאפסות)' : ''}
          </span>
        )}
      </>
    );
  }

  const showPlay = mounted && setup.mode === 'curve' && motionAllowed();

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor={setup.mode === 'curve' ? 'pointer' : 'grab'}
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
                    apply({ mode: m });
                  }}
                />
              ))}
            </div>
          )}
          {setup.mode === 'curve' && (
            <>
              <label class="if-select" data-control="preset">
                <span class="if-lab">העקום</span>
                <select
                  dir="ltr"
                  value={setup.f}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isIcId(id) && id !== cur.current.f) {
                      setPlaying(false);
                      apply({ f: id, t: IC[id].t0 });
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {IC_IDS.map((id) => (
                    <option key={id} value={id}>
                      {IC[id].text}
                    </option>
                  ))}
                </select>
              </label>
              <div class="group" role="group" aria-label="שכבות">
                <Toggle label={<>הצגת <bdi dir="ltr">∇F</bdi></>} on={setup.grad} swatch="var(--accent)" onChange={(on) => apply({ grad: on })} />
                <Toggle label="קריאה כ-x(y)" on={setup.swap} swatch="var(--delta)" onChange={(on) => apply({ swap: on })} />
              </div>
              <div class="if-ctl" data-control="t">
                <Slider label="הפרמטר t" value={setup.t} min={sp.range[0]} max={sp.range[1]} step={T_STEP} format={(x) => fmt(x, 3)} onChange={userT} />
              </div>
              <div class="if-ctl" data-control="w">
                <Slider
                  label="חצי רוחב הקופסה w"
                  value={wLog(setup.w)}
                  min={wLog(W_MIN)}
                  max={wLog(W_MAX)}
                  step={0.01}
                  format={() => fmt(setup.w, 3)}
                  onChange={(u) => {
                    const nw = fixW(10 ** u);
                    if (nw !== cur.current.w) apply({ w: nw });
                  }}
                />
              </div>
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
          )}
          {setup.mode === 'surface' && (
            <>
              <label class="if-select" data-control="preset">
                <span class="if-lab">המשטח</span>
                <select
                  dir="ltr"
                  value={setup.s}
                  onChange={(e) => {
                    const id = (e.target as HTMLSelectElement).value;
                    if (isIsfId(id) && id !== cur.current.s) {
                      apply({ s: id, h: fixH(id, cur.current.h) });
                      setLive(describe(cur.current));
                    }
                  }}
                >
                  {ISF_IDS.map((id) => (
                    <option key={id} value={id}>
                      {ISF[id].text}
                    </option>
                  ))}
                </select>
              </label>
              <div class="if-ctl" data-control="theta">
                <Slider label="הזווית φ" value={setup.theta} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={(v) => apply({ theta: fixTheta(v) })} />
              </div>
              <div class="if-ctl" data-control="h">
                <Slider
                  label="הגובה h"
                  value={setup.h}
                  min={ISF[setup.s].hRange[0]}
                  max={ISF[setup.s].hRange[1]}
                  step={0.01}
                  format={(x) => fmt(x, 3)}
                  onChange={(v) => {
                    const nh = fixH(cur.current.s, v);
                    if (nh !== cur.current.h) apply({ h: nh });
                  }}
                />
              </div>
              <p class="hint hand">גררו את האיור כדי לסובב את המבט.</p>
            </>
          )}
        </>
      }
    />
  );
}
