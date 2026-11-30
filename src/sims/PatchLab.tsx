/**
 * PatchLab (chapter 11.2, parametrised surfaces): two modes. Maths: src/math/paramsurf.ts, whose STORED closed forms of r,
 * r_u, r_v, n = r_u × r_v and |n| give every value a readout shows (nothing here differentiates numerically); at a preset's
 * default point every readout value is the stored EXACT form with its number, elsewhere numbers are rounded to 3 decimals
 * and "≈" says so. TWO PANELS, each its own canvas in a `minmax(0, 1fr)` grid: side by side on desktop, stacked on a phone
 * (≤ 640 px, the parameter rectangle on top). Left: the (u, v) parameter rectangle, math space, LTR, EQUAL scales on both
 * axes (axes named by the preset's parameter names, angles ticked in multiples of π/2). Right: the surface in an
 * axonometric view (src/sims/core/axo.ts, a wireframe of grid curves drawn with src/sims/core/graph3d.ts, no three.js),
 * turned by dragging it, by ←/→ (azimuth, 5°) and ↑/↓ (elevation, 5°) when it has focus, or by the view sliders.
 * Colour and shape code (never colour alone): the rectangle = --delta-band fill with a --delta boundary, its grid (the
 * same lines as the wireframe) faint ink; the wireframe = --curve, faint, fading with depth; the u-CURVE through the point
 * (v = v₀ fixed) and the line v = v₀ = accent, SOLID, bold; the v-CURVE (u = u₀ fixed) and the line u = u₀ = --limit,
 * DASHED, bold; the point = ink, filled. Mode normal: r_u = accent, solid shaft, FILLED head; r_v = --limit, DASHED shaft,
 * OPEN (chevron) head; n = ink, bold, filled head; the parallelogram spanned by r_u Δu and r_v Δv = a translucent accent
 * patch with a dashed accent edge, and the image of the small cell [u₀, u₀ + Δu] × [v₀, v₀ + Δv] = a thin solid accent
 * curve (on the rectangle the cell is a translucent accent square with a bold accent edge); the tangent plane = a
 * translucent accent patch with a 5 × 5 grid. The arrows are drawn as r_u Δu, r_v Δv and n Δu Δv with Δu = Δv = δ fixed
 * per preset and printed (data-readout="scale"): the figure never rescales an arrow by itself.
 *
 * mode 'grid' (button "קווי הרשת"): the rectangle with the point (u₀, v₀) and the lines u = u₀, v = v₀ through it; the
 *     surface with its grid curves and the two grid curves through r(u₀, v₀) bold. Readout: the surface's r(u, v), (u₀, v₀),
 *     r(u₀, v₀), the formulas of the two curves (r(u, v₀) and r(u₀, v)).
 * mode 'normal' (button "הנורמל"): the same, plus r_u, r_v, n, the parallelogram and the cell, and with `plane` the tangent
 *     plane. Readout: r_u, r_v, n at the point, |n| (its closed form and value), the scale, and with `plane` the tangent
 *     plane's equation; where n = 0 (the sphere's poles, the cone's vertex): "n = 0: הפרמטריזציה מתנוונת כאן" and no plane.
 *
 * Props (defaults): id (required); mode ('grid'); modes (the mode buttons shown; default the starting mode only); tasks ([]).
 * f (a PS id: sphere, plane, graph, cylinder, cone, helicoid, torus; 'sphere'); uv ([u, v], the preset's uv0; clamped into
 * the rectangle, never snapped); plane (false); az, el (the view in degrees, el within 5 … 80; default the preset's view
 * PS[f].view.az / .el, chosen so that its default point and normal face the viewer).
 * Every prop is also a step key (`<Step fig=… set={{…}}>`), as is `mode`; a key left out keeps its value; a new f without uv
 * puts the point at that preset's uv0, and without az / el turns the view to the preset's (the same f keeps both); the
 * learner's change of surface does the same. Only the learner's own input is snapped (u, v to 0.05, then
 * clamped, so an end π or 2π of a range is reachable by a drag). A step and the reset button ("איפוס") end any drag. A
 * state set by a step never ticks a task, and a state that already had a task's property when a step or reset made it must
 * be left and found again. The learner picks the surface from the select "המשטח".
 *
 * Tasks (ticked only inside the learner's own drag, key, slider, select or toggle):
 *   grid:   gr-move (the learner's moves of (u, v) add up to ≥ 0.5 in the parameter plane since the last step / reset),
 *           gr-rotate (the learner's turns of the view add up to ≥ 30°, azimuth and elevation together),
 *           gr-switch (the learner changes the surface)
 *   normal: nm-pole (surface sphere or cone, the learner moves the point to within 0.05 of where n = 0: θ ≤ 0.05 or
 *           θ ≥ π − 0.05 on the sphere, u ≤ 0.05 on the cone),
 *           nm-plane (the learner has turned `plane` on since the last step / reset, and then moves the point with it on)
 *
 * Hooks for e2e specs (inside `#<id>`; numbers use U+2212 for minus):
 *   buttons by role and name: the mode buttons "קווי הרשת", "הנורמל"; normal: the toggle "המישור המשיק"; "איפוס" (reset)
 *     and "מסך מלא" (on the 3D panel)
 *   [data-control="preset"] select    the surface "המשטח" (option values are the PS ids)
 *   [data-control="u"], [data-control="v"] input
 *                                     the parameters (the rectangle's ranges, step 0.05; labelled "הפרמטר θ" etc.)
 *   [data-control="az"] input         the view's azimuth (0 … 359); [data-control="el"] input  its elevation (5 … 80)
 *   [data-panel="param"] canvas       the rectangle: a drag (pointer down inside the rectangle) moves the point, snapped to
 *                                     0.05; ←/→ move u by 0.05, ↑/↓ move v by 0.05
 *   [data-panel="space"] canvas       the 3D view: a drag turns it; ←/→ turn the azimuth by 5°, ↑/↓ the elevation by 5°
 *   [data-readout=…]                  both: surface, uv, point
 *                                     grid: ucurve, vcurve
 *                                     normal: ru, rv, n, len, scale, plane (plane on and n ≠ 0), degenerate (n = 0 only)
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  PS,
  PS_IDS,
  UV_STEP,
  atDefault,
  cellImage,
  clampUV,
  curveForms,
  dec,
  decExact,
  gridCurves,
  isDegenerate,
  isPsId,
  snapUV,
  sub0,
  tangentPlane,
  uCurve,
  vCurve,
  vecText,
  type Ex3,
  type PsId,
  type UV,
} from '~/math/paramsurf';
import type { Vec3 } from '~/math/vec';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { camera, makeProjector, orthoBasis } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawWire, fillPoly } from './core/graph3d';
import { drawAxes, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './PatchLab.css';

export type PatchMode = 'grid' | 'normal';

export interface PatchLabProps {
  id: string;
  mode?: PatchMode;
  /** the mode buttons shown (default: the starting mode only) */
  modes?: PatchMode[];
  /** a PS id */
  f?: string;
  /** the point [u, v] in the parameter rectangle (default: the preset's uv0) */
  uv?: readonly [number, number];
  plane?: boolean;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: PatchMode;
  f: PsId;
  uv: UV;
  plane: boolean;
  az: number;
  el: number;
}

const ltr = (s: string) => String.fromCharCode(0x2066) + s.replace(/ /g, String.fromCharCode(0xa0)) + String.fromCharCode(0x2069);

const TASK_LABEL: Record<string, string> = {
  'gr-move': 'גררו את הנקודה במלבן הפרמטרים (חצי יחידה לפחות בסך הכול). איזה מהעקומים המודגשים על המשטח זז כשמשנים רק את הפרמטר הראשון, ואיזה כשמשנים רק את השני?',
  'gr-rotate': 'סובבו את התמונה התלת-ממדית ב-30 מעלות לפחות (גרירה, החצים במקלדת או המחוונים). מאיזה כיוון רואים הכי טוב שהעקומים המודגשים נחתכים בנקודה?',
  'gr-switch': 'החליפו את המשטח. אילו עקומים הם קווי הרשת שלו: מה מקבלים כשמקבעים פרמטר אחד ומשנים את השני?',
  'nm-pole': `בספירה או בחרוט, גררו את הנקודה למקום שבו ${ltr('n = 0')}. איזו צלע של המלבן נשלחת שם כולה לנקודה אחת?`,
  'nm-plane': `הדליקו את "המישור המשיק" והזיזו את הנקודה. איך המישור קשור לשני הווקטורים המשיקים ולנורמל ${ltr('n')}?`,
};

const MODE_LABEL: Record<PatchMode, string> = { grid: 'קווי הרשת', normal: 'הנורמל' };

const EL_MIN = 5;
const EL_MAX = 80;
const TAU = 2 * Math.PI;
const POLE_NEAR = 0.05;
const MOVE_MIN = 0.5;
const ROTATE_MIN = 30;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const bool = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const wrap360 = (a: number) => ((a % 360) + 360) % 360;
const angDiff = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const uvOf = (v: unknown): UV | null => (Array.isArray(v) && v.length === 2 && num(v[0]) !== null && num(v[1]) !== null ? [v[0] as number, v[1] as number] : null);
const add3 = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];

/** a tick label of an angle axis: a multiple of π/2 */
function angleLabel(v: number): string {
  const k = Math.round(v / (Math.PI / 2));
  if (k === 0) return '0';
  if (k === 2) return 'π';
  if (k === -2) return '−π';
  if (k % 2 === 0) return `${String(k / 2).replace(/-/g, '−')}π`;
  return `${k === 1 ? '' : k === -1 ? '−' : String(k).replace(/-/g, '−')}π/2`;
}
const isAngleRange = (r: readonly [number, number]) => Math.abs(r[0]) < 1e-12 && (Math.abs(r[1] - Math.PI) < 1e-12 || Math.abs(r[1] - TAU) < 1e-12);
function axisOf(r: readonly [number, number], label: string) {
  if (isAngleRange(r)) {
    const ticks: number[] = [];
    for (let v = 0; v <= r[1] + 1e-9; v += Math.PI / 2) ticks.push(v);
    return { min: r[0], max: r[1], label, ticks, format: angleLabel };
  }
  return { min: r[0], max: r[1], label, ticks: niceTicks(r[0], r[1], 5), format: (v: number) => dec(v) };
}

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
/** "r" with a subscript (the parameter name), centred at (x, y) */
function subLabel(ctx: CanvasRenderingContext2D, p: Palette, base: string, sub: string, x: number, y: number, color: string) {
  ctx.save();
  const fb = `italic 700 14px ${p.fontUi}`;
  const fs = `italic 700 10px ${p.fontUi}`;
  ctx.font = fb;
  const wb = ctx.measureText(base).width;
  ctx.font = fs;
  const ws = ctx.measureText(sub).width;
  ctx.restore();
  const x0 = x - (wb + ws) / 2;
  haloText(ctx, p, base, x0, y, { font: fb, color, align: 'left' });
  haloText(ctx, p, sub, x0 + wb, y + 5, { font: fs, color, align: 'left' });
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
/** a DASHED shaft with an OPEN (chevron) head */
function dashedOpenArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.6) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return;
  line(ctx, x1, y1, x2, y2, color, width, [7, 5]);
  chevron(ctx, x2, y2, (x2 - x1) / L, (y2 - y1) / L, Math.min(11, L * 0.5), color);
}
function polyline(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string, width: number, dash: number[] = [], alpha = 1) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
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

/** the parameter rectangle: equal scales on both axes, centred in `box` */
function paramPlot(box: Box, id: PsId): Plot {
  const p = PS[id];
  const us = p.uRange[1] - p.uRange[0];
  const vs = p.vRange[1] - p.vRange[0];
  const s = Math.min(box.w / us, box.h / vs);
  const w = us * s;
  const h = vs * s;
  const b: Box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  return makePlot(b, axisOf(p.uRange, p.uName.text), axisOf(p.vRange, p.vName.text));
}

export default function PatchLab(props: PatchLabProps) {
  const startMode: PatchMode = props.mode ?? 'grid';
  const modes: PatchMode[] = props.modes ?? [startMode];
  const initial = (): Setup => {
    const f: PsId = isPsId(props.f) ? props.f : 'sphere';
    return {
      mode: startMode,
      f,
      uv: clampUV(f, uvOf(props.uv) ?? PS[f].uv0),
      plane: props.plane ?? false,
      az: wrap360(props.az ?? PS[f].view.az),
      el: clamp(props.el ?? PS[f].view.el, EL_MIN, EL_MAX),
    };
  };
  const [setup, setSetup] = useState<Setup>(initial);
  const cur = useRef(setup);
  const [live, setLive] = useState('');
  const mounted = useMounted();
  const root = useRef<HTMLDivElement>(null);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef<{ kind: 'uv' | 'rot'; x: number; y: number } | null>(null);
  /** tasks whose state held when the last step or reset made it: they must be left and found again */
  const held = useRef<Set<string>>(new Set());
  const moved = useRef(0);
  const turned = useRef(0);
  const planeByLearner = useRef(false);

  const nearPole = (s: Setup) => (s.f === 'sphere' || s.f === 'cone') && PS[s.f].degenerateDist(s.uv[0], s.uv[1]) <= POLE_NEAR + 1e-9;
  const RULES: Record<string, { needs: (keyof Setup)[]; event?: boolean; state: (s: Setup) => boolean }> = {
    'gr-move': { needs: ['uv'], event: true, state: (s) => s.mode === 'grid' && moved.current >= MOVE_MIN - 1e-9 },
    'gr-rotate': { needs: ['az', 'el'], event: true, state: (s) => s.mode === 'grid' && turned.current >= ROTATE_MIN - 1e-9 },
    'gr-switch': { needs: ['f'], event: true, state: (s) => s.mode === 'grid' },
    'nm-pole': { needs: ['uv', 'f'], state: (s) => s.mode === 'normal' && nearPole(s) },
    'nm-plane': { needs: ['uv'], event: true, state: (s) => s.mode === 'normal' && s.plane && planeByLearner.current },
  };

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const rebase = (s: Setup) => {
    moved.current = 0;
    turned.current = 0;
    planeByLearner.current = false;
    held.current = new Set((props.tasks ?? []).filter((id) => RULES[id] && !RULES[id].event && RULES[id].state(s)));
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
        const mode = typeof st.mode === 'string' && modes.includes(st.mode as PatchMode) ? (st.mode as PatchMode) : prev.mode;
        const next: Setup = { ...prev, mode };
        if (isPsId(st.f) && st.f !== prev.f) {
          next.f = st.f;
          next.uv = PS[st.f].uv0;
          next.az = PS[st.f].view.az;
          next.el = PS[st.f].view.el;
        }
        const suv = uvOf(st.uv);
        if (suv) next.uv = clampUV(next.f, suv);
        next.plane = bool(st.plane) ?? prev.plane;
        const saz = num(st.az);
        if (saz !== null) next.az = wrap360(saz);
        const sel = num(st.el);
        if (sel !== null) next.el = clamp(sel, EL_MIN, EL_MAX);
        drag.current = null;
        commit(next);
        rebase(next);
      }),
    [props.id],
  );

  const s0 = setup;
  const pr = PS[s0.f];

  /* ---------------------------------------------------------------- the parameter rectangle */
  const drawParam = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const P = PS[s.f];
    const pl = paramPlot({ x: 46, y: 14, w: Math.max(1, view.w - 46 - 16), h: Math.max(1, view.h - 14 - 46) }, s.f);
    plotRef.current = pl;
    const { box } = pl;
    // the rectangle and its grid (the same lines as the wireframe)
    ctx.save();
    ctx.fillStyle = p.deltaBand;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.restore();
    const g = gridCurves(s.f, P.wire.nu, P.wire.nv, 2);
    for (const u of g.us) line(ctx, pl.px(u), box.y, pl.px(u), box.y + box.h, withAlpha(p.ink, 0.22), 1);
    for (const v of g.vs) line(ctx, box.x, pl.py(v), box.x + box.w, pl.py(v), withAlpha(p.ink, 0.22), 1);
    drawAxes(ctx, pl, p, { grid: false });
    ctx.save();
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    ctx.restore();

    const [u0, v0] = s.uv;
    const x0 = pl.px(u0);
    const y0 = pl.py(v0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x - 1, box.y - 1, box.w + 2, box.h + 2);
    ctx.clip();
    if (s.mode === 'normal') {
      const d = P.delta;
      const x1 = pl.px(u0 + d);
      const y1 = pl.py(v0 + d);
      ctx.save();
      ctx.fillStyle = withAlpha(p.accent, 0.25);
      ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      ctx.restore();
    }
    // v = v₀ (the u-curve's line): accent solid; u = u₀ (the v-curve's line): --limit dashed
    line(ctx, box.x, y0, box.x + box.w, y0, p.accent, 2.8);
    line(ctx, x0, box.y, x0, box.y + box.h, p.limit, 2.8, [8, 5]);
    ctx.restore();
    const vn = P.vName.text;
    const un = P.uName.text;
    const ly = y0 - 11 < box.y + 10 ? y0 + 12 : y0 - 11;
    haloText(ctx, p, `${vn} = ${vn}₀`, box.x + box.w - 4, ly, { font: `700 12px ${p.fontUi}`, color: p.accent, align: 'right' });
    const lx = x0 + 6 > box.x + box.w - 44 ? x0 - 6 : x0 + 6;
    haloText(ctx, p, `${un} = ${un}₀`, lx, box.y + 10, { font: `700 12px ${p.fontUi}`, color: p.limit, align: lx < x0 ? 'right' : 'left' });
    dot(ctx, x0, y0, 6, p.ink, p.paper);
  };

  /* ---------------------------------------------------------------- the surface */
  const drawSpace = ({ ctx, view, palette: p }: FrameInfo) => {
    const s = s0;
    const P = PS[s.f];
    const { center, R } = P.view;
    const fr0 = makeProjector(camera(s.az, s.el), { cx: view.w / 2, cy: view.h / 2, scale: (0.47 * Math.min(view.w, view.h)) / R });
    const fr = (q: Vec3) => fr0([q[0] - center[0], q[1] - center[1], q[2] - center[2]]);
    const xy = (q: Vec3): [number, number] => {
      const r = fr(q);
      return [r[0], r[1]];
    };
    const depth: [number, number] = [-R, R];
    // axes from the origin
    const L = R * 0.8;
    for (const [to, name] of [[[L, 0, 0], 'x'], [[0, L, 0], 'y'], [[0, 0, L], 'z']] as [Vec3, string][]) {
      const [ox, oy] = xy([0, 0, 0]);
      const [tx, ty] = xy(to);
      arrow(ctx, ox, oy, tx, ty, { color: p.ink2, width: 1.3, head: 7, alpha: 0.7 });
      const l = Math.hypot(tx - ox, ty - oy) || 1;
      haloText(ctx, p, name, tx + ((tx - ox) / l) * 10, ty + ((ty - oy) / l) * 10, { font: `italic 700 13px ${p.fontUi}`, color: p.ink2 });
    }
    // the wireframe of grid curves
    const g = gridCurves(s.f);
    drawWire(ctx, [...g.uCurves, ...g.vCurves], fr, depth, { color: p.curve, width: 1, alpha: 0.7, fade: 0.7 });

    const [u0, v0] = s.uv;
    const P0 = P.r(u0, v0);
    const degenerate = isDegenerate(s.f, u0, v0);
    const d = P.delta;
    if (s.mode === 'normal') {
      const n = P.n(u0, v0);
      if (s.plane && !degenerate) {
        const [e1, e2] = orthoBasis(n);
        const h = 0.32 * R;
        const at = (a: number, b: number): Vec3 => [P0[0] + a * e1[0] + b * e2[0], P0[1] + a * e1[1] + b * e2[1], P0[2] + a * e1[2] + b * e2[2]];
        fillPoly(ctx, [at(-h, -h), at(h, -h), at(h, h), at(-h, h)], fr, p.accent, 0.18);
        const grid: Vec3[][] = [];
        for (let i = 0; i < 5; i++) {
          const c = -h + (2 * h * i) / 4;
          grid.push([at(c, -h), at(c, h)], [at(-h, c), at(h, c)]);
        }
        drawWire(ctx, grid, fr, depth, { color: p.accent, width: 1.1, alpha: 0.9, fade: 0.35 });
      }
      // the parallelogram spanned by r_u Δu and r_v Δv, and the image of the cell it approximates
      const ru = P.ru(u0, v0);
      const rv = P.rv(u0, v0);
      const A = add3(P0, ru, d);
      const C = add3(P0, rv, d);
      const B = add3(A, rv, d);
      fillPoly(ctx, [P0, A, B, C], fr, p.accent, 0.22);
      polyline(ctx, [P0, A, B, C, P0].map(xy), p.accent, 1.6, [6, 4]);
      polyline(ctx, cellImage(s.f, u0, v0, d, d).map(xy), p.accent, 2, [], 0.95);
    }
    // the two grid curves through the point
    drawWire(ctx, [uCurve(s.f, v0, 96)], fr, depth, { color: p.accent, width: 3, alpha: 1, fade: 0.35 });
    drawWire(ctx, [vCurve(s.f, u0, 96)], fr, depth, { color: p.limit, width: 3, alpha: 1, fade: 0.35, dash: [8, 5] });

    const Q = xy(P0);
    if (s.mode === 'normal') {
      const ru = P.ru(u0, v0);
      const rv = P.rv(u0, v0);
      const n = P.n(u0, v0);
      const Tu = xy(add3(P0, ru, d));
      const Tv = xy(add3(P0, rv, d));
      const Tn = xy(add3(P0, n, d * d));
      arrow(ctx, Q[0], Q[1], Tu[0], Tu[1], { color: p.accent, width: 3, head: 11 });
      dashedOpenArrow(ctx, Q[0], Q[1], Tv[0], Tv[1], p.limit, 2.8);
      const off = (T: [number, number], k = 14): [number, number] => {
        const l = Math.hypot(T[0] - Q[0], T[1] - Q[1]) || 1;
        return [T[0] + ((T[0] - Q[0]) / l) * k, T[1] + ((T[1] - Q[1]) / l) * k];
      };
      if (Math.hypot(Tu[0] - Q[0], Tu[1] - Q[1]) > 4) subLabel(ctx, p, 'r', P.uName.text, ...off(Tu), p.accent);
      if (Math.hypot(Tv[0] - Q[0], Tv[1] - Q[1]) > 4) subLabel(ctx, p, 'r', P.vName.text, ...off(Tv), p.limit);
      if (!degenerate) {
        arrow(ctx, Q[0], Q[1], Tn[0], Tn[1], { color: p.ink, width: 3.4, head: 12 });
        const [lx, ly] = off(Tn);
        haloText(ctx, p, 'n', lx, ly, { font: `italic 700 15px ${p.fontUi}`, color: p.ink });
      } else {
        ring(ctx, Q[0], Q[1], 10, p.ink, p.paper, 2.2);
        haloText(ctx, p, 'n = 0', Q[0] + 14, Q[1] - 14, { font: `700 13px ${p.fontUi}`, color: p.ink, align: 'left' });
      }
    }
    dot(ctx, Q[0], Q[1], 5.8, p.ink, p.paper);
  };

  const cParam = useFigureCanvas(drawParam, { worldWidth: 1, worldHeight: 1, animate: false });
  const cSpace = useFigureCanvas(drawSpace, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(() => {
    cParam.invalidate();
    cSpace.invalidate();
  }, [setup]);

  /* ---------------------------------------------------------------- learner changes */
  /** The learner changed the figure: apply, then tick whatever the new state completes. */
  const apply = (patch: Partial<Setup>) => {
    const prev = cur.current;
    const next: Setup = { ...prev, ...patch };
    commit(next);
    // a new surface puts the point at its uv0: that jump is not the learner's move
    if (patch.uv && patch.f === undefined) moved.current += Math.hypot(next.uv[0] - prev.uv[0], next.uv[1] - prev.uv[1]);
    if ((patch.az !== undefined || patch.el !== undefined) && patch.f === undefined) turned.current += angDiff(next.az, prev.az) + Math.abs(next.el - prev.el);
    if (patch.plane === true && !prev.plane) planeByLearner.current = true;
    if (patch.plane === false) planeByLearner.current = false;
    for (const id of props.tasks ?? []) {
      const rule = RULES[id];
      if (!rule) continue;
      if (!rule.state(next)) {
        held.current.delete(id);
        continue;
      }
      if (!rule.needs.some((key) => key in patch)) continue;
      if (!rule.event && held.current.has(id)) continue;
      markTask(`${props.id}:${id}`);
    }
  };

  const setUV = (q: UV) => {
    const c = cur.current;
    const nv = snapUV(c.f, q);
    if (nv[0] !== c.uv[0] || nv[1] !== c.uv[1]) apply({ uv: nv });
  };
  const setView = (az: number, el: number) => {
    const naz = wrap360(Math.round(az * 10) / 10);
    const nel = clamp(Math.round(el * 10) / 10, EL_MIN, EL_MAX);
    if (naz !== cur.current.az || nel !== cur.current.el) apply({ az: naz, el: nel });
  };

  /* ---------------------------------------------------------------- pointer and keys */
  const worldOf = (pl: Plot, e: PointerEvent): UV => [pl.x.min + ((e.offsetX - pl.box.x) / pl.box.w) * (pl.x.max - pl.x.min), pl.y.max - ((e.offsetY - pl.box.y) / pl.box.h) * (pl.y.max - pl.y.min)];
  const onParamDown = (e: PointerEvent) => {
    const pl = plotRef.current;
    if (!pl) return;
    const b = pl.box;
    if (e.offsetX < b.x - 8 || e.offsetX > b.x + b.w + 8 || e.offsetY < b.y - 8 || e.offsetY > b.y + b.h + 8) return;
    drag.current = { kind: 'uv', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setUV(worldOf(pl, e));
  };
  const onSpaceDown = (e: PointerEvent) => {
    drag.current = { kind: 'rot', x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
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
    } else if (plotRef.current) setUV(worldOf(plotRef.current, e));
  };
  const onPointerUp = () => {
    if (drag.current) setLive(describe(cur.current));
    drag.current = null;
  };
  const onParamKey = (e: KeyboardEvent) => {
    const c = cur.current;
    const du = e.key === 'ArrowLeft' ? -UV_STEP : e.key === 'ArrowRight' ? UV_STEP : 0;
    const dv = e.key === 'ArrowDown' ? -UV_STEP : e.key === 'ArrowUp' ? UV_STEP : 0;
    if (!du && !dv) return;
    e.preventDefault();
    setUV([c.uv[0] + du, c.uv[1] + dv]);
    setLive(describe(cur.current));
  };
  const onSpaceKey = (e: KeyboardEvent) => {
    const c = cur.current;
    if (e.key === 'ArrowLeft') setView(c.az - 5, c.el);
    else if (e.key === 'ArrowRight') setView(c.az + 5, c.el);
    else if (e.key === 'ArrowUp') setView(c.az, c.el + 5);
    else if (e.key === 'ArrowDown') setView(c.az, c.el - 5);
    else return;
    e.preventDefault();
  };

  /* ---------------------------------------------------------------- text */
  const M = (q: { children: ComponentChildren }) => <bdi dir="ltr">{q.children}</bdi>;
  const sym = (s: { text: string }) => s.text;

  /** "= (u₀, v₀)": exact at the default point (with its decimals), else the snapped decimals ("≈" if rounded) */
  const uvText = (s: Setup) => {
    const P = PS[s.f];
    if (atDefault(s.f, s.uv[0], s.uv[1])) {
      const [a, b] = P.at0.uv;
      const ex = `(${a.text}, ${b.text})`;
      const ap = `(${dec(a.v)}, ${dec(b.v)})`;
      return ex === ap ? `= ${ex}` : `= ${ex} ≈ ${ap}`;
    }
    const exact = decExact(s.uv[0]) && decExact(s.uv[1]);
    return `${exact ? '=' : '≈'} (${dec(s.uv[0])}, ${dec(s.uv[1])})`;
  };
  /** a vector value at the point: the exact form with its decimals at the default point, else decimals ("≈" if rounded) */
  const valText = (s: Setup, xs: Vec3, exact: Ex3) => {
    const dflt = atDefault(s.f, s.uv[0], s.uv[1]);
    const dv = vecText(xs);
    if (!dflt) return `${dv.exact ? '=' : '≈'} ${dv.text}`;
    const ev = vecText(xs, exact);
    return ev.text === dv.text ? `= ${ev.text}` : `= ${ev.text} ≈ ${dv.text}`;
  };

  function describe(s: Setup): string {
    const P = PS[s.f];
    const r0 = P.r(s.uv[0], s.uv[1]);
    const head = `(${sym(sub0(P.uName))}, ${sym(sub0(P.vName))}) ${uvText(s)}, r${vecText(r0).exact ? '=' : '≈'} ${vecText(r0).text}`;
    if (s.mode === 'grid') return `${head}.`;
    if (isDegenerate(s.f, s.uv[0], s.uv[1])) return `${head}. n = 0: הפרמטריזציה מתנוונת כאן.`;
    const n = P.n(s.uv[0], s.uv[1]);
    return `${head}, n ${vecText(n).exact ? '=' : '≈'} ${vecText(n).text}.`;
  }

  const [u0, v0] = setup.uv;
  const U0 = sub0(pr.uName);
  const V0 = sub0(pr.vName);
  const at = `(${U0.text}, ${V0.text})`;
  const dflt = atDefault(setup.f, u0, v0);
  const degenerate = isDegenerate(setup.f, u0, v0);
  const curves = curveForms(setup.f);
  const r0 = pr.r(u0, v0);

  const rows: ComponentChildren[] = [
    <span class="rtl-row" data-readout="surface" key="surface">
      {pr.text}: <M>{pr.formula}</M>
    </span>,
    <span class="q" data-readout="uv" key="uv">
      <M>
        {at} <b>{uvText(setup)}</b>
      </M>
    </span>,
    <span class="q" data-readout="point" key="point">
      <M>
        r{at} <b>{valText(setup, r0, pr.at0.r)}</b>
      </M>
    </span>,
  ];
  if (setup.mode === 'grid') {
    rows.push(
      <span class="rtl-row" data-readout="ucurve" key="ucurve">
        עקום {pr.uName.text} (הקו <M>{`${pr.vName.text} = ${V0.text}`}</M>, בקו מלא): <M>{curves.uCurve.text}</M>
      </span>,
      <span class="rtl-row" data-readout="vcurve" key="vcurve">
        עקום {pr.vName.text} (הקו <M>{`${pr.uName.text} = ${U0.text}`}</M>, בקו מקווקו): <M>{curves.vCurve.text}</M>
      </span>,
    );
  } else {
    const ru = pr.ru(u0, v0);
    const rv = pr.rv(u0, v0);
    const n = pr.n(u0, v0);
    const nl = pr.nLen(u0, v0);
    // |n| = its closed form with u₀, v₀ put in, then its value (a constant |n| is written once)
    const nameRe = new RegExp(`(${pr.uName.text}|${pr.vName.text})(?![a-z])`, 'g');
    const nlForm = pr.nLenForm.text.replace(nameRe, '$1₀');
    const constant = nlForm === pr.nLenForm.text;
    const nlText = constant
      ? nlForm === dec(nl)
        ? ''
        : `≈ ${dec(nl)}`
      : dflt
        ? pr.at0.nLen.text === dec(nl)
          ? `= ${dec(nl)}`
          : `= ${pr.at0.nLen.text} ≈ ${dec(nl)}`
        : `${decExact(nl) ? '=' : '≈'} ${dec(nl)}`;
    const area = nl * pr.delta * pr.delta;
    const du = `Δ${pr.uName.text}`;
    const dv = `Δ${pr.vName.text}`;
    const plane = setup.plane ? tangentPlane(setup.f, u0, v0) : null;
    rows.push(
      <span class="q" data-readout="ru" key="ru">
        <M>
          r<sub>{pr.uName.text}</sub>
          {at} <b>{valText(setup, ru, pr.at0.ru)}</b>
        </M>
      </span>,
      <span class="q" data-readout="rv" key="rv">
        <M>
          r<sub>{pr.vName.text}</sub>
          {at} <b>{valText(setup, rv, pr.at0.rv)}</b>
        </M>
      </span>,
      <span class="q" data-readout="n" key="n">
        <M>
          n = r<sub>{pr.uName.text}</sub> × r<sub>{pr.vName.text}</sub> <b>{valText(setup, n, pr.at0.n)}</b>
        </M>
      </span>,
      <span class="q" data-readout="len" key="len">
        <M>
          |n| = {nlForm} <b>{nlText}</b>
        </M>
      </span>,
      <span class="rtl-row" data-readout="scale" key="scale">
        בציור: החצים{' '}
        <M>
          r<sub>{pr.uName.text}</sub>
          {du}
        </M>{' '}
        ו-
        <M>
          r<sub>{pr.vName.text}</sub>
          {dv}
        </M>{' '}
        עם <M>{`${du} = ${dv} = ${dec(pr.delta)}`}</M>, והנורמל מצויר כ-<M>{`n${du}${dv}`}</M>. שטח המקבילית:{' '}
        <M>
          |n|{du}
          {dv} {decExact(area) ? '=' : '≈'} <b>{dec(area)}</b>
        </M>
      </span>,
    );
    if (degenerate) {
      rows.push(
        <span class="rtl-row" data-readout="degenerate" key="degenerate">
          <b>
            <M>n = 0</M>: הפרמטריזציה מתנוונת כאן
          </b>
          {pr.degenerate ? ` (${pr.degenerate}).` : '.'}
        </span>,
      );
    } else if (plane) {
      rows.push(
        <span class="rtl-row" data-readout="plane" key="plane">
          המישור המשיק: <M>{plane.text}</M>
        </span>,
      );
    }
  }

  const paramLabel = `מלבן הפרמטרים ${pr.uName.text}, ${pr.vName.text} של ה${pr.text}, בקנה מידה שווה בשני הצירים, עם הנקודה (${U0.text}, ${V0.text}), הקו ${pr.vName.text} = ${V0.text} בקו מלא והקו ${pr.uName.text} = ${U0.text} בקו מקווקו${setup.mode === 'normal' ? ', ותא קטן שפינתו בנקודה' : ''}. גררו את הנקודה; במקלדת: חצים.`;
  const spaceLabel =
    setup.mode === 'grid'
      ? `איור חי: ה${pr.text} ${pr.formula} כרשת של עקומי ${pr.uName.text} ועקומי ${pr.vName.text} בהטלה אקסונומטרית. שני העקומים דרך הנקודה מודגשים: עקום ה-${pr.uName.text} בקו מלא ועקום ה-${pr.vName.text} בקו מקווקו. גררו כדי לסובב; במקלדת: חצים.`
      : `איור חי: ה${pr.text} ${pr.formula} כרשת של עקומי פרמטר, ובנקודה הווקטורים המשיקים r${pr.uName.text} (חץ מלא) ו-r${pr.vName.text} (חץ מקווקו עם ראש פתוח), הנורמל n = r${pr.uName.text} × r${pr.vName.text} (חץ שחור מודגש), המקבילית שהם פורשים והתמונה של התא הקטן${setup.plane ? ', והמישור המשיק' : ''}. גררו כדי לסובב; במקלדת: חצים.`;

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
    <div class="sim" ref={root}>
      <div class="sim-stage pl-stage ltr-space">
        <div class="pl-panel">
          <canvas
            ref={cParam.canvasRef}
            data-panel="param"
            tabIndex={0}
            role="img"
            aria-label={paramLabel}
            style={{ cursor: 'crosshair' }}
            onKeyDown={onParamKey}
            onPointerDown={onParamDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
        <div class="pl-panel">
          <canvas
            ref={cSpace.canvasRef}
            data-panel="space"
            tabIndex={0}
            role="img"
            aria-label={spaceLabel}
            style={{ cursor: 'grab' }}
            onKeyDown={onSpaceKey}
            onPointerDown={onSpaceDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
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
            {modes.map((m) => (
              <Toggle key={m} label={MODE_LABEL[m]} on={setup.mode === m} onChange={() => apply({ mode: m })} />
            ))}
          </div>
        )}
        <label class="pl-select" data-control="preset">
          <span class="pl-lab">המשטח</span>
          <select
            value={setup.f}
            onChange={(e) => {
              const id = (e.target as HTMLSelectElement).value;
              if (isPsId(id) && id !== cur.current.f) {
                apply({ f: id, uv: PS[id].uv0, az: PS[id].view.az, el: PS[id].view.el });
                setLive(describe(cur.current));
              }
            }}
          >
            {PS_IDS.map((id) => (
              <option key={id} value={id}>
                {PS[id].text}
              </option>
            ))}
          </select>
        </label>
        {setup.mode === 'normal' && (
          <div class="group" role="group" aria-label="שכבות">
            <Toggle label="המישור המשיק" on={setup.plane} swatch="var(--accent)" onChange={(on) => apply({ plane: on })} />
          </div>
        )}
        <div class="pl-ctl" data-control="u">
          <Slider label={`הפרמטר ${pr.uName.text}`} value={u0} min={pr.uRange[0]} max={pr.uRange[1]} step={UV_STEP} format={(x) => dec(x)} onChange={(x) => setUV([x, cur.current.uv[1]])} />
        </div>
        <div class="pl-ctl" data-control="v">
          <Slider label={`הפרמטר ${pr.vName.text}`} value={v0} min={pr.vRange[0]} max={pr.vRange[1]} step={UV_STEP} format={(x) => dec(x)} onChange={(x) => setUV([cur.current.uv[0], x])} />
        </div>
        <div class="pl-ctl" data-control="az">
          <Slider label="סיבוב המבט" value={setup.az} min={0} max={359} step={1} format={(x) => `${Math.round(x)}°`} onChange={(x) => setView(x, cur.current.el)} />
        </div>
        <div class="pl-ctl" data-control="el">
          <Slider label="הטיית המבט" value={setup.el} min={EL_MIN} max={EL_MAX} step={1} format={(x) => `${Math.round(x)}°`} onChange={(x) => setView(cur.current.az, x)} />
        </div>
        <p class="pl-hint">גררו את הנקודה במלבן הפרמטרים; גררו את התמונה התלת-ממדית כדי לסובב אותה.</p>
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
