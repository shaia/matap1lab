/**
 * SurfIntLab (chapter 13, surface integrals & flux): two modes. Maths: src/math/surfint.ts, whose exact closed forms
 * give every exact surface area, scalar surface integral and flux; Riemann sums are explicitly labelled "חישוב נומרי".
 * TWO PANELS, each its own canvas in a `minmax(0, 1fr)` grid: side by side on desktop, stacked on a phone (≤ 640 px).
 *
 * mode 'area' (lesson 13.1, button "שטח ואינטגרל משטחי"):
 *   Left [data-panel="param"]: parameter domain (u, v) subdivided into N × N cells; click/drag picks a cell (ci, cj).
 *   Right [data-panel="space"]: 3D axonometric surface divided into N × N patches (depth-sorted), with the selected
 *     cell bold in accent + its dashed tangent parallelogram; with `shadow` on (for graph/cone/hemisphere surfaces),
 *     draws the xy-plane shadow patch and vertical projection lines. Drag rotates the 3D view; ←/→/↑/↓ rotate by 5°.
 *   Readouts: formula, cell, approx (numerical), exact.
 *
 * mode 'flux' (lesson 13.2, button "שטף של שדה"):
 *   Left [data-panel="space"]: 3D axonometric oriented surface; patches are coded by both colour and dash of F·n̂
 *     (--pos solid for positive flux, --neg dashed for negative flux, faint neutral for 0); unit normals n̂ in bold
 *     ink (filled head), field arrows F in accent (open chevron head); drag/keys rotate 3D view.
 *   Right [data-panel="decomp"]: 2D schematic in the plane of n̂ and F at the sample point, showing the surface line,
 *     n̂, F, the angle α between them, and the signed normal projection (F·n̂)n̂ (--pos solid / --neg dashed).
 *   Readouts: info, orient (.rtl-row), dot, approx (numerical), exact.
 *
 * Props (defaults):
 *   id (required); mode ('area'); modes (default [mode]); tasks ([]);
 *   area mode: surf ('tilted'), fn ('one'), n (6), shadow (false), cell ([2, 2]);
 *   flux mode: preset ('hoop'), tilt (30), flip (false);
 *   shared 3D view: az, el (default preset's view).
 * Every prop is also a `<Step fig=… set={{…}}>` key. A step or reset never ticks a task.
 *
 * Tasks (ticked only by learner actions):
 *   area: ar-refine (learner raises n to ≥ 12),
 *         ar-shadow (learner turns shadow on),
 *         ar-switch (learner changes surface or scalar function)
 *   flux: fl-zero (preset 'hoop', learner sets tilt to 90°),
 *         fl-flip (learner toggles "היפוך כיוון הנורמל"),
 *         fl-switch (learner changes the flux preset)
 *
 * Hooks for e2e specs (inside `#<id>`; negative numbers use U+2212):
 *   buttons: mode buttons "שטח ואינטגרל משטחי", "שטף של שדה"; toggles "הצל במישור xy", "היפוך כיוון הנורמל";
 *            "איפוס", "מסך מלא"
 *   [data-control=…]: surf (select), fn (select), n (range 2…16), preset (select), tilt (range 0…180), az, el
 *   [data-panel=…]: param, space, decomp
 *   [data-readout=…]: area: formula, cell, approx, exact; flux: info, orient, dot, approx, exact
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  AREA_SURF_IDS,
  FLUX_PRESET_IDS,
  FLUX_PRESETS,
  SCALAR_FN_IDS,
  SI_EXACT,
  SI_FN,
  SI_SURF,
  areaPatches,
  areaRiemannSum,
  dec,
  fluxPatches,
  fluxRiemannSum,
  fluxSample,
  isAreaSurfId,
  isFluxPresetId,
  isScalarFnId,
  tangentQuad,
  type AreaSurfId,
  type FluxPresetId,
  type ScalarFnId,
} from '~/math/surfint';
import type { Vec3 } from '~/math/vec';
import { markTask, progress } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useMounted } from '~/ui/useMounted';
import { camera, makeProjector } from './core/axo';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { arrow, chevron, withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { Slider, Toggle, type TaskDef } from './core/SimShell';
import './SurfIntLab.css';

export type SurfIntMode = 'area' | 'flux';

export interface SurfIntLabProps {
  id: string;
  mode?: SurfIntMode;
  modes?: SurfIntMode[];
  surf?: string;
  fn?: string;
  n?: number;
  shadow?: boolean;
  cell?: readonly [number, number];
  preset?: string;
  tilt?: number;
  flip?: boolean;
  az?: number;
  el?: number;
  tasks?: string[];
}

interface Setup {
  mode: SurfIntMode;
  surf: AreaSurfId;
  fn: ScalarFnId;
  n: number;
  shadow: boolean;
  cell: [number, number];
  preset: FluxPresetId;
  tilt: number;
  flip: boolean;
  az: number;
  el: number;
}

const MODE_LABEL: Record<SurfIntMode, string> = {
  area: 'שטח ואינטגרל משטחי',
  flux: 'שטף של שדה',
};

const TASK_DEFS: Record<string, TaskDef> = {
  'ar-refine': { id: 'ar-refine', label: 'הגדילו את החלוקה N ל-12 לפחות, והשוו בין הסכום הנומרי לערך המדויק' },
  'ar-shadow': { id: 'ar-shadow', label: 'הדליקו את "הצל במישור xy" והשוו בין שטח המשבצת לשטח הצל שלה' },
  'ar-switch': { id: 'ar-switch', label: 'החליפו משטח או פונקציה מהרשימה ובדקו איך dS והאינטגרל משתנים' },
  'fl-zero': { id: 'fl-zero', label: 'הטו את החישוק לזווית 90° וראו שהזרם משיק והשטף מתאפס' },
  'fl-flip': { id: 'fl-flip', label: 'הפכו את כיוון הנורמל וראו שהשטף משנה סימן' },
  'fl-switch': { id: 'fl-switch', label: 'בחרו דוגמה אחרת מהרשימה ובדקו איפה השדה חוצה את המשטח ואיפה הוא משיק לו' },
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const wrapAz = (a: number) => ((a % 360) + 360) % 360;

function defaultView(mode: SurfIntMode, surf: AreaSurfId, preset: FluxPresetId) {
  return mode === 'area' ? SI_SURF[surf].view : FLUX_PRESETS[preset].view;
}

function initialSetup(p: SurfIntLabProps): Setup {
  const mode: SurfIntMode = p.mode === 'flux' ? 'flux' : 'area';
  const surf: AreaSurfId = isAreaSurfId(p.surf) ? p.surf : 'tilted';
  const fn: ScalarFnId = isScalarFnId(p.fn) ? p.fn : 'one';
  const n = clamp(Math.round(p.n ?? 6), 2, 16);
  const preset: FluxPresetId = isFluxPresetId(p.preset) ? p.preset : 'hoop';
  const v = defaultView(mode, surf, preset);
  const ci = clamp(Math.floor(p.cell?.[0] ?? Math.floor(n / 2)), 0, n - 1);
  const cj = clamp(Math.floor(p.cell?.[1] ?? Math.floor(n / 2)), 0, n - 1);
  return {
    mode,
    surf,
    fn,
    n,
    shadow: !!p.shadow,
    cell: [ci, cj],
    preset,
    tilt: clamp(p.tilt ?? 30, 0, 180),
    flip: !!p.flip,
    az: wrapAz(p.az ?? v.az),
    el: clamp(p.el ?? v.el, 5, 80),
  };
}

function draw3DAxes(
  ctx: CanvasRenderingContext2D,
  px: (p: Vec3) => [number, number, number],
  R: number,
  pal: Palette,
) {
  const L = R * 0.78;
  const o = px([0, 0, 0]);
  const axes: [Vec3, string][] = [
    [[L, 0, 0], 'x'],
    [[0, L, 0], 'y'],
    [[0, 0, L], 'z'],
  ];
  ctx.save();
  ctx.font = `12px ${pal.fontUi}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [end, lab] of axes) {
    const e = px(end);
    arrow(ctx, o[0], o[1], e[0], e[1], { color: withAlpha(pal.ink2, 0.55), width: 1.1, head: 6 });
    const dx = e[0] - o[0];
    const dy = e[1] - o[1];
    const d = Math.hypot(dx, dy) || 1;
    ctx.fillText(lab, e[0] + (dx / d) * 11, e[1] + (dy / d) * 11);
  }
  ctx.restore();
}

function strokeQuad(
  ctx: CanvasRenderingContext2D,
  pts: readonly [number, number][],
  fill: string | null,
  stroke: string | null,
  width = 1,
  dash: number[] = [],
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
  }
  ctx.restore();
}

export default function SurfIntLab(props: SurfIntLabProps) {
  const root = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const [st, setSt] = useState<Setup>(() => initialSetup(props));
  const stRef = useRef(st);
  stRef.current = st;

  const modes: SurfIntMode[] = props.modes?.length ? props.modes : [st.mode];
  const taskList: TaskDef[] = (props.tasks ?? []).map((t) => TASK_DEFS[t]).filter((x): x is TaskDef => !!x);
  const done = mounted ? progress.value.tasks : {};

  // Drag state for 3D rotation and parameter-cell picking
  const drag3d = useRef<{ x: number; y: number; az: number; el: number } | null>(null);
  const paramPlot = useRef<Plot | null>(null);
  const dragParam = useRef(false);

  const tick = (taskId: string) => {
    if ((props.tasks ?? []).includes(taskId)) markTask(`${props.id}:${taskId}`);
  };

  // Subscribe to scrollytelling steps (never ticks tasks)
  useEffect(() => {
    return subscribeSteps(props.id, (patch: StepState) => {
      drag3d.current = null;
      dragParam.current = false;
      setSt((cur) => {
        const mode: SurfIntMode = patch.mode === 'area' || patch.mode === 'flux' ? patch.mode : cur.mode;
        const surf: AreaSurfId = isAreaSurfId(patch.surf) ? patch.surf : cur.surf;
        const fn: ScalarFnId = isScalarFnId(patch.fn) ? patch.fn : cur.fn;
        const n = typeof patch.n === 'number' ? clamp(Math.round(patch.n), 2, 16) : cur.n;
        const preset: FluxPresetId = isFluxPresetId(patch.preset) ? patch.preset : cur.preset;
        const changedObj = mode !== cur.mode || surf !== cur.surf || preset !== cur.preset;
        const defV = defaultView(mode, surf, preset);
        const az = typeof patch.az === 'number' ? wrapAz(patch.az) : changedObj ? defV.az : cur.az;
        const el = typeof patch.el === 'number' ? clamp(patch.el, 5, 80) : changedObj ? defV.el : cur.el;
        const rawCell = Array.isArray(patch.cell) ? patch.cell : cur.cell;
        const cell: [number, number] = [
          clamp(Math.floor(Number(rawCell[0] ?? 0)), 0, n - 1),
          clamp(Math.floor(Number(rawCell[1] ?? 0)), 0, n - 1),
        ];
        return {
          mode,
          surf,
          fn,
          n,
          shadow: typeof patch.shadow === 'boolean' ? patch.shadow : cur.shadow,
          cell,
          preset,
          tilt: typeof patch.tilt === 'number' ? clamp(patch.tilt, 0, 180) : cur.tilt,
          flip: typeof patch.flip === 'boolean' ? patch.flip : cur.flip,
          az,
          el,
        };
      });
    });
  }, [props.id]);

  // Left canvas: 'param' in area mode, 'space' in flux mode
  const left = useFigureCanvas(
    ({ ctx, view, palette: pal }: FrameInfo) => {
      const s = stRef.current;
      const { w, h } = view;
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, w, h);

      if (s.mode === 'area') {
        const surf = SI_SURF[s.surf];
        const [u0, u1] = surf.uRange;
        const [v0, v1] = surf.vRange;
        const padU = (u1 - u0) * 0.12;
        const padV = (v1 - v0) * 0.12;
        const box = insetBox({ x: 0, y: 0, w, h }, { l: 46, r: 14, t: 22, b: 42 });
        const plot = makePlot(
          box,
          { min: u0 - padU, max: u1 + padU, label: surf.uName, ticks: niceTicks(u0, u1, 4) },
          { min: v0 - padV, max: v1 + padV, label: surf.vName, ticks: niceTicks(v0, v1, 4) },
        );
        paramPlot.current = plot;

        drawAxes(ctx, plot, pal, { grid: false });

        const du = (u1 - u0) / s.n;
        const dv = (v1 - v0) / s.n;
        for (let i = 0; i < s.n; i++) {
          for (let j = 0; j < s.n; j++) {
            const a0 = u0 + i * du;
            const b0 = v0 + j * dv;
            const x0 = plot.px(a0);
            const y0 = plot.py(b0);
            const x1 = plot.px(a0 + du);
            const y1 = plot.py(b0 + dv);
            const isSel = i === s.cell[0] && j === s.cell[1];
            ctx.fillStyle = isSel ? withAlpha(pal.accent, 0.34) : withAlpha(pal.delta, 0.12);
            ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
            ctx.strokeStyle = isSel ? pal.accent : withAlpha(pal.delta, 0.55);
            ctx.lineWidth = isSel ? 2 : 0.85;
            ctx.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
          }
        }
        ctx.save();
        ctx.fillStyle = pal.ink2;
        ctx.font = `12px ${pal.fontUi}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`D (${surf.uName}, ${surf.vName})`, 10, 6);
        ctx.restore();
        return;
      }

      // Flux mode: 3D oriented surface + F and n̂ arrows
      const pr = FLUX_PRESETS[s.preset];
      const cam = camera(s.az, s.el);
      const scale = Math.min(w, h) / (2.35 * pr.view.R);
      const rawPx = makeProjector(cam, { cx: w / 2, cy: h / 2, scale });
      const ctr = pr.view.center;
      const px = (p: Vec3): [number, number, number] => rawPx([p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]]);

      draw3DAxes(ctx, px, pr.view.R, pal);

      const patches = fluxPatches(s.preset, s.tilt, s.flip);
      const sorted = patches
        .map((pt) => {
          const cs = pt.corners.map((c) => px(c));
          const depth = (cs[0][2] + cs[1][2] + cs[2][2] + cs[3][2]) / 4;
          return { pt, cs, depth };
        })
        .sort((a, b) => a.depth - b.depth);

      let maxAbs = 0;
      for (const { pt } of sorted) maxAbs = Math.max(maxAbs, Math.abs(pt.normalComp));
      const normMax = maxAbs > 1e-6 ? maxAbs : 1;

      for (const { pt, cs } of sorted) {
        const quad: [number, number][] = cs.map((c) => [c[0], c[1]]);
        const nc = pt.normalComp;
        if (Math.abs(nc) < 1e-6) {
          strokeQuad(ctx, quad, withAlpha(pal.curve, 0.08), withAlpha(pal.curve, 0.35), 0.9);
        } else if (nc > 0) {
          const alpha = 0.14 + 0.28 * (nc / normMax);
          strokeQuad(ctx, quad, withAlpha(pal.pos, alpha), withAlpha(pal.pos, 0.72), 1.0);
        } else {
          const alpha = 0.14 + 0.28 * (-nc / normMax);
          strokeQuad(ctx, quad, withAlpha(pal.neg, alpha), withAlpha(pal.neg, 0.75), 1.05, [4, 3]);
        }
      }

      // Draw sparse normals and field arrows on top
      const nLen3 = pr.view.R * 0.24;
      const step = Math.max(1, Math.floor(sorted.length / 18));
      for (let idx = 0; idx < sorted.length; idx += step) {
        const { pt } = sorted[idx];
        const o = px(pt.center);
        const nTip = px([
          pt.center[0] + pt.nHat[0] * nLen3,
          pt.center[1] + pt.nHat[1] * nLen3,
          pt.center[2] + pt.nHat[2] * nLen3,
        ]);
        arrow(ctx, o[0], o[1], nTip[0], nTip[1], { color: pal.ink, width: 1.6, head: 6 });

        const fTip = px([
          pt.center[0] + pt.F[0] * pr.arrowScale,
          pt.center[1] + pt.F[1] * pr.arrowScale,
          pt.center[2] + pt.F[2] * pr.arrowScale,
        ]);
        const fx = fTip[0] - o[0];
        const fy = fTip[1] - o[1];
        const fl = Math.hypot(fx, fy);
        if (fl > 4) {
          ctx.save();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(o[0], o[1]);
          ctx.lineTo(fTip[0], fTip[1]);
          ctx.stroke();
          chevron(ctx, fTip[0], fTip[1], fx / fl, fy / fl, 6, pal.accent);
          ctx.restore();
        }
      }

      // Mark the sample point used in the right 2D panel
      const samp = fluxSample(s.preset, s.tilt, s.flip);
      const sp = px(samp.p);
      ctx.save();
      ctx.fillStyle = pal.accent;
      ctx.strokeStyle = pal.paper;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
    { worldWidth: 4, worldHeight: 4, animate: false },
  );

  // Right canvas: 'space' in area mode, 'decomp' in flux mode
  const right = useFigureCanvas(
    ({ ctx, view, palette: pal }: FrameInfo) => {
      const s = stRef.current;
      const { w, h } = view;
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, w, h);

      if (s.mode === 'area') {
        const surf = SI_SURF[s.surf];
        const cam = camera(s.az, s.el);
        const scale = Math.min(w, h) / (2.35 * surf.view.R);
        const rawPx = makeProjector(cam, { cx: w / 2, cy: h / 2, scale });
        const ctr = surf.view.center;
        const px = (p: Vec3): [number, number, number] => rawPx([p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]]);

        draw3DAxes(ctx, px, surf.view.R, pal);

        const patches = areaPatches(s.surf, s.fn, s.n);
        let maxF = 1;
        for (const pt of patches) maxF = Math.max(maxF, Math.abs(pt.fVal));

        // Optional shadow on z = 0 floor
        if (s.shadow && surf.hasShadow) {
          for (const pt of patches) {
            const isSel = pt.i === s.cell[0] && pt.j === s.cell[1];
            const shQuad: [number, number][] = pt.corners.map((c) => {
              const q = px([c[0], c[1], 0]);
              return [q[0], q[1]];
            });
            strokeQuad(
              ctx,
              shQuad,
              isSel ? withAlpha(pal.limit, 0.34) : withAlpha(pal.limit, 0.08),
              isSel ? pal.limit : withAlpha(pal.limit, 0.35),
              isSel ? 1.8 : 0.7,
              isSel ? [4, 3] : [],
            );
          }
        }

        // Depth-sorted surface patches
        const sorted = patches
          .map((pt) => {
            const cs = pt.corners.map((c) => px(c));
            const depth = (cs[0][2] + cs[1][2] + cs[2][2] + cs[3][2]) / 4;
            return { pt, cs, depth };
          })
          .sort((a, b) => a.depth - b.depth);

        let selPatch = patches[0];
        for (const { pt, cs } of sorted) {
          const isSel = pt.i === s.cell[0] && pt.j === s.cell[1];
          if (isSel) selPatch = pt;
          const quad: [number, number][] = cs.map((c) => [c[0], c[1]]);
          const t = s.fn === 'one' ? 0.35 : 0.15 + 0.55 * (Math.abs(pt.fVal) / maxF);
          strokeQuad(
            ctx,
            quad,
            isSel ? withAlpha(pal.accent, 0.38) : withAlpha(pal.delta, t * 0.45),
            isSel ? pal.accent : withAlpha(pal.curve, 0.45),
            isSel ? 2.0 : 0.85,
          );
        }

        // Projection lines for the selected cell when shadow is on
        if (s.shadow && surf.hasShadow && selPatch) {
          ctx.save();
          ctx.strokeStyle = withAlpha(pal.limit, 0.75);
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          for (const c of selPatch.corners) {
            const top = px(c);
            const bot = px([c[0], c[1], 0]);
            ctx.beginPath();
            ctx.moveTo(top[0], top[1]);
            ctx.lineTo(bot[0], bot[1]);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Tangent parallelogram r_u Δu × r_v Δv on the selected patch
        if (selPatch) {
          const du = (surf.uRange[1] - surf.uRange[0]) / s.n;
          const dv = (surf.vRange[1] - surf.vRange[0]) / s.n;
          const tq = tangentQuad(s.surf, selPatch.uMid, selPatch.vMid, du, dv);
          const tqPx: [number, number][] = tq.map((c) => {
            const q = px(c);
            return [q[0], q[1]];
          });
          strokeQuad(ctx, tqPx, null, pal.accent, 1.8, [5, 3]);
        }
        return;
      }

      // Flux mode right panel: 2D schematic decomposing F into normal (F·n̂) and tangential components
      const samp = fluxSample(s.preset, s.tilt, s.flip);
      const cx = w * 0.48;
      const cy = h * 0.56;
      const unit = Math.min(w, h) * 0.28;

      // Tangent surface line
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.curve, 0.7);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - unit * 1.45, cy);
      ctx.lineTo(cx + unit * 1.45, cy);
      ctx.stroke();
      ctx.fillStyle = pal.ink2;
      ctx.font = `12px ${pal.fontUi}`;
      ctx.textAlign = 'right';
      ctx.fillText('S', cx + unit * 1.45, cy + 16);
      ctx.restore();

      // Unit normal n̂ pointing vertically up
      const nTipY = cy - unit * 1.1;
      arrow(ctx, cx, cy, cx, nTipY, { color: pal.ink, width: 2.2, head: 8 });
      ctx.save();
      ctx.fillStyle = pal.ink;
      ctx.font = `bold 13px ${pal.fontUi}`;
      ctx.textAlign = 'right';
      ctx.fillText('n̂', cx - 10, nTipY + 6);
      ctx.restore();

      // Field vector F in the (tangent, normal) plane
      const fScale = samp.fNorm > 1e-6 ? Math.min(1.25, Math.max(0.65, samp.fNorm * 0.55)) / samp.fNorm : 1;
      const fDx = samp.tanMag * fScale * unit;
      const fDy = -samp.normalComp * fScale * unit;
      const fx = cx + fDx;
      const fy = cy + fDy;
      const fLenPx = Math.hypot(fDx, fDy);

      if (samp.fNorm > 1e-6 && fLenPx > 1) {
        // Projection onto n̂: (F · n̂) n̂
        const projCol = samp.normalComp >= 0 ? pal.pos : pal.neg;
        if (Math.abs(samp.normalComp) > 1e-6) {
          ctx.save();
          ctx.strokeStyle = projCol;
          ctx.lineWidth = 3.2;
          ctx.setLineDash(samp.normalComp >= 0 ? [] : [5, 3]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, fy);
          ctx.stroke();
          ctx.restore();

          // Dashed drop line from F tip to normal axis
          ctx.save();
          ctx.strokeStyle = withAlpha(pal.ink2, 0.55);
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(cx, fy);
          ctx.stroke();
          ctx.restore();
        }

        // Draw F vector (accent, open chevron)
        ctx.save();
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        chevron(ctx, fx, fy, fDx / fLenPx, fDy / fLenPx, 8, pal.accent);
        ctx.fillStyle = pal.accent;
        ctx.font = `bold 13px ${pal.fontUi}`;
        ctx.textAlign = 'left';
        ctx.fillText('F', fx + 8, fy);
        ctx.restore();

        // Angle arc between n̂ and F
        if (samp.tanMag > 1e-4) {
          const rArc = unit * 0.38;
          const aStart = -Math.PI / 2;
          const aEnd = Math.atan2(fDy, fDx);
          ctx.save();
          ctx.strokeStyle = withAlpha(pal.accent, 0.7);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, rArc, aStart, aEnd, false);
          ctx.stroke();
          ctx.fillStyle = pal.ink2;
          ctx.font = `12px ${pal.fontUi}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const midA = (aStart + aEnd) / 2;
          const labelR = samp.angleDeg < 45 ? rArc + 22 : rArc + 16;
          ctx.fillText(`${Math.round(samp.angleDeg)}°`, cx + Math.cos(midA) * labelR, cy + Math.sin(midA) * labelR);
          ctx.restore();
        }
      }

      // Origin dot
      ctx.save();
      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.ink2;
      ctx.font = `12px ${pal.fontUi}`;
      ctx.textAlign = 'left';
      ctx.fillText('F · n̂', 10, 16);
      ctx.restore();
    },
    { worldWidth: 4, worldHeight: 4, animate: false },
  );

  // Redraw both canvases whenever state changes
  useEffect(() => {
    left.invalidate();
    right.invalidate();
  }, [st, left, right]);

  // Pointer handlers for 3D rotation
  const on3dDown = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag3d.current = { x: e.clientX, y: e.clientY, az: stRef.current.az, el: stRef.current.el };
  };
  const on3dMove = (e: PointerEvent) => {
    const d = drag3d.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    setSt((cur) => ({ ...cur, az: wrapAz(d.az - dx * 0.6), el: clamp(d.el + dy * 0.5, 5, 80) }));
  };
  const on3dUp = () => {
    drag3d.current = null;
  };
  const on3dKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSt((cur) => ({ ...cur, az: wrapAz(cur.az - 5) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSt((cur) => ({ ...cur, az: wrapAz(cur.az + 5) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSt((cur) => ({ ...cur, el: clamp(cur.el + 5, 5, 80) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSt((cur) => ({ ...cur, el: clamp(cur.el - 5, 5, 80) }));
    }
  };

  // Pointer handlers for picking a cell in the parameter domain (area mode)
  const pickCell = (e: PointerEvent) => {
    const plot = paramPlot.current;
    if (!plot) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const u = plot.x.min + ((sx - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const v = plot.y.min + ((plot.box.y + plot.box.h - sy) / plot.box.h) * (plot.y.max - plot.y.min);
    const s = stRef.current;
    const surf = SI_SURF[s.surf];
    const [u0, u1] = surf.uRange;
    const [v0, v1] = surf.vRange;
    if (u < u0 || u > u1 || v < v0 || v > v1) return;
    const i = clamp(Math.floor(((u - u0) / (u1 - u0)) * s.n), 0, s.n - 1);
    const j = clamp(Math.floor(((v - v0) / (v1 - v0)) * s.n), 0, s.n - 1);
    setSt((cur) => (cur.cell[0] === i && cur.cell[1] === j ? cur : { ...cur, cell: [i, j] }));
  };
  const onParamDown = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragParam.current = true;
    pickCell(e);
  };
  const onParamMove = (e: PointerEvent) => {
    if (dragParam.current) pickCell(e);
  };
  const onParamUp = () => {
    dragParam.current = false;
  };

  const reset = () => {
    drag3d.current = null;
    dragParam.current = false;
    setSt(initialSetup(props));
  };

  const toggleFull = () => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  // Computed readout values
  const surf = SI_SURF[st.surf];
  const fnObj = SI_FN[st.fn];
  const du = (surf.uRange[1] - surf.uRange[0]) / st.n;
  const dv = (surf.vRange[1] - surf.vRange[0]) / st.n;
  const uMid = surf.uRange[0] + (st.cell[0] + 0.5) * du;
  const vMid = surf.vRange[0] + (st.cell[1] + 0.5) * dv;
  const stretch = surf.nLen(uMid, vMid);
  const dA = du * dv;
  const dS = stretch * dA;
  const riemannArea = areaRiemannSum(st.surf, st.fn, st.n);
  const exactArea = SI_EXACT[st.surf][st.fn];

  const pr = FLUX_PRESETS[st.preset];
  const samp = fluxSample(st.preset, st.tilt, st.flip);
  const numFlux = fluxRiemannSum(st.preset, st.tilt, st.flip);
  const exactFlux = pr.exactFlux(st.tilt, st.flip);

  return (
    <div class="sim" ref={root}>
      <div class="sil-stage ltr-space">
        {st.mode === 'area' ? (
          <>
            <div class="sil-panel">
              <canvas
                ref={left.canvasRef}
                data-panel="param"
                tabIndex={0}
                role="img"
                aria-label="תחום הפרמטרים D מחולק למשבצות"
                style={{ cursor: 'crosshair' }}
                onPointerDown={onParamDown}
                onPointerMove={onParamMove}
                onPointerUp={onParamUp}
                onPointerCancel={onParamUp}
              />
            </div>
            <div class="sil-panel">
              <canvas
                ref={right.canvasRef}
                data-panel="space"
                tabIndex={0}
                role="img"
                aria-label="המשטח במרחב מחולק לחתיכות שטח"
                style={{ cursor: 'grab' }}
                onPointerDown={on3dDown}
                onPointerMove={on3dMove}
                onPointerUp={on3dUp}
                onPointerCancel={on3dUp}
                onKeyDown={on3dKey}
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
          </>
        ) : (
          <>
            <div class="sil-panel">
              <canvas
                ref={left.canvasRef}
                data-panel="space"
                tabIndex={0}
                role="img"
                aria-label="משטח מכוון בשדה וקטורי"
                style={{ cursor: 'grab' }}
                onPointerDown={on3dDown}
                onPointerMove={on3dMove}
                onPointerUp={on3dUp}
                onPointerCancel={on3dUp}
                onKeyDown={on3dKey}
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
            <div class="sil-panel">
              <canvas
                ref={right.canvasRef}
                data-panel="decomp"
                tabIndex={0}
                role="img"
                aria-label="פירוק השדה לרכיב נורמלי ולרכיב משיק בנקודה"
              />
            </div>
          </>
        )}
      </div>

      <div class="sim-readout">
        {st.mode === 'area' ? (
          <div class="rtl-q">
            <span class="rtl-row" data-readout="formula">
              <bdi dir="ltr">{surf.formula}</bdi> · <bdi dir="ltr">{surf.dSFormula}</bdi>
            </span>
            <span class="rtl-row" data-readout="cell">
              משבצת נבחרת: <bdi dir="ltr">ΔuΔv = {dec(dA)}</bdi>, גורם המתיחה{' '}
              <bdi dir="ltr">|r_u × r_v| ≈ {dec(stretch)}</bdi>, שטח החתיכה{' '}
              <bdi dir="ltr">ΔS ≈ {dec(dS)}</bdi>
            </span>
            <span class="rtl-row" data-readout="approx">
              סכום רימן ({st.n}×{st.n}, חישוב נומרי):{' '}
              <bdi dir="ltr">Σ f ΔS ≈ {dec(riemannArea)}</bdi>
            </span>
            <span class="rtl-row" data-readout="exact">
              הערך המדויק (<bdi dir="ltr">{fnObj.formula}</bdi>):{' '}
              <bdi dir="ltr">
                ∬ f dS = {exactArea.text} ≈ {dec(exactArea.v)}
              </bdi>
            </span>
          </div>
        ) : (
          <div class="rtl-q">
            <span class="rtl-row" data-readout="info">
              {st.preset === 'hoop' ? (
                <>
                  חישוק ברדיוס <bdi dir="ltr">1</bdi> בזווית <bdi dir="ltr">α = {st.tilt}°</bdi>, שדה{' '}
                  <bdi dir="ltr">{pr.fieldFormula}</bdi>
                </>
              ) : (
                <>
                  <bdi dir="ltr">{pr.surfaceFormula}</bdi> · <bdi dir="ltr">{pr.fieldFormula}</bdi>
                </>
              )}
            </span>
            <span class="rtl-row" data-readout="orient">
              כיוון הנורמל: {st.flip ? pr.orientNeg : pr.orientPos}
            </span>
            <span class="rtl-row" data-readout="dot">
              בנקודה המסומנת: <bdi dir="ltr">F · n̂ ≈ {dec(samp.normalComp)}</bdi>, זווית{' '}
              <bdi dir="ltr">{Math.round(samp.angleDeg)}°</bdi>
            </span>
            <span class="rtl-row" data-readout="approx">
              סכום על החתיכות (חישוב נומרי): <bdi dir="ltr">Σ F · n̂ ΔS ≈ {dec(numFlux)}</bdi>
            </span>
            <span class="rtl-row" data-readout="exact">
              השטף המדויק:{' '}
              <bdi dir="ltr">
                Φ = {exactFlux.text} ≈ {dec(exactFlux.v)}
              </bdi>
            </span>
          </div>
        )}
      </div>

      <div class="sim-controls">
        {modes.length > 1 && (
          <div class="mode-row">
            {modes.map((m) => (
              <button
                key={m}
                type="button"
                class={`toggle ${st.mode === m ? 'on' : ''}`}
                aria-pressed={st.mode === m}
                onClick={() => {
                  const defV = defaultView(m, st.surf, st.preset);
                  setSt((cur) => ({ ...cur, mode: m, az: defV.az, el: defV.el }));
                }}
              >
                {MODE_LABEL[m]}
              </button>
            ))}
          </div>
        )}

        {st.mode === 'area' ? (
          <>
            <label class="sil-select" data-control="surf">
              <span class="sil-lab">המשטח</span>
              <select
                value={st.surf}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  if (isAreaSurfId(v)) {
                    const defV = SI_SURF[v].view;
                    setSt((cur) => ({ ...cur, surf: v, az: defV.az, el: defV.el }));
                    tick('ar-switch');
                  }
                }}
              >
                {AREA_SURF_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SI_SURF[id].label}
                  </option>
                ))}
              </select>
            </label>

            <label class="sil-select" data-control="fn">
              <span class="sil-lab">הפונקציה</span>
              <select
                value={st.fn}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  if (isScalarFnId(v)) {
                    setSt((cur) => ({ ...cur, fn: v }));
                    tick('ar-switch');
                  }
                }}
              >
                {SCALAR_FN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SI_FN[id].label}
                  </option>
                ))}
              </select>
            </label>

            {surf.hasShadow && (
              <Toggle
                label="הצל במישור xy"
                on={st.shadow}
                onChange={(v) => {
                  setSt((cur) => ({ ...cur, shadow: v }));
                  if (v) tick('ar-shadow');
                }}
              />
            )}

            <div class="sil-ctl" data-control="n">
              <Slider
                label="חלוקה N"
                value={st.n}
                min={2}
                max={16}
                step={1}
                format={(v) => `${v}×${v}`}
                onChange={(v) => {
                  const nv = clamp(Math.round(v), 2, 16);
                  setSt((cur) => ({
                    ...cur,
                    n: nv,
                    cell: [clamp(cur.cell[0], 0, nv - 1), clamp(cur.cell[1], 0, nv - 1)],
                  }));
                  if (nv >= 12) tick('ar-refine');
                }}
              />
            </div>
          </>
        ) : (
          <>
            <label class="sil-select" data-control="preset">
              <span class="sil-lab">הדוגמה</span>
              <select
                value={st.preset}
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  if (isFluxPresetId(v)) {
                    const defV = FLUX_PRESETS[v].view;
                    setSt((cur) => ({ ...cur, preset: v, az: defV.az, el: defV.el }));
                    tick('fl-switch');
                  }
                }}
              >
                {FLUX_PRESET_IDS.map((id) => (
                  <option key={id} value={id}>
                    {FLUX_PRESETS[id].label}
                  </option>
                ))}
              </select>
            </label>

            <Toggle
              label="היפוך כיוון הנורמל"
              on={st.flip}
              onChange={(v) => {
                setSt((cur) => ({ ...cur, flip: v }));
                tick('fl-flip');
              }}
            />

            {pr.hasTilt && (
              <div class="sil-ctl" data-control="tilt">
                <Slider
                  label="זווית ההטיה α"
                  value={st.tilt}
                  min={0}
                  max={180}
                  step={5}
                  format={(v) => `${v}°`}
                  onChange={(v) => {
                    const tv = clamp(Math.round(v / 5) * 5, 0, 180);
                    setSt((cur) => ({ ...cur, tilt: tv }));
                    if (tv === 90) tick('fl-zero');
                  }}
                />
              </div>
            )}
          </>
        )}

        <div class="sil-ctl" data-control="az">
          <Slider
            label="סיבוב אופקי"
            value={Math.round(st.az)}
            min={0}
            max={355}
            step={5}
            format={(v) => `${v}°`}
            onChange={(v) => setSt((cur) => ({ ...cur, az: wrapAz(v) }))}
          />
        </div>
        <div class="sil-ctl" data-control="el">
          <Slider
            label="גובה מבט"
            value={Math.round(st.el)}
            min={5}
            max={80}
            step={5}
            format={(v) => `${v}°`}
            onChange={(v) => setSt((cur) => ({ ...cur, el: clamp(v, 5, 80) }))}
          />
        </div>
        <p class="sil-hint">גרירה על התצוגה התלת-ממדית (או מקשי החיצים) מסובבת את המבט.</p>
      </div>

      {taskList.length > 0 && (
        <ol class="sim-tasks" aria-label="משימות">
          {taskList.map((t) => {
            const ok = !!done[`${props.id}:${t.id}`];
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
        {st.mode === 'area'
          ? `${surf.label}, ${fnObj.label}, סכום רימן ${dec(riemannArea)}, מדויק ${exactArea.text}`
          : `${pr.label}, שטף מדויק ${exactFlux.text}`}
      </p>
    </div>
  );
}
