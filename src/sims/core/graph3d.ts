/**
 * The graph of a function of two variables, z = f(x, y), as a wireframe for an axonometric canvas view (axo.ts).
 * Shared by the chapter-10 figures (MapLab, SliceLab, PlaneLab, GradLab, CriticalLab, ExtremeLab). No three.js: a
 * surface is drawn from its sections x = const and y = const, like SurfaceLab's quadrics, so it works on a weak machine.
 *
 * The wireframe is real sections of the graph: each line is the curve x = xᵢ (or y = yⱼ) of the surface sampled
 * finely, cut where f is undefined (NaN, ±∞) or leaves the z-window [zMin, zMax], so a pole or a domain edge is never
 * bridged by a false segment. Pure functions, no DOM; drawWire() takes a canvas context.
 */

import type { Vec3 } from '~/math/vec';

export type F2 = (x: number, y: number) => number;

export interface GraphBox {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  /** the z-window: points outside are cut (a run ends there) */
  readonly zMin: number;
  readonly zMax: number;
}

export interface WireOptions {
  /** the number of section lines in each direction (default 13) */
  readonly lines?: number;
  /** samples along each line (default 96) */
  readonly samples?: number;
  /** a multiplier on z (default 1): a figure that zooms by 1/w in all three axes passes 1 and a box of half-width w */
  readonly zScale?: number;
  /** the z of the world origin after scaling, subtracted from every point (default 0): centres a zoomed patch */
  readonly zShift?: number;
}

/** One section line of the wireframe, as runs of consecutive defined points inside the box. */
export interface WireLine {
  /** 'x' when x is constant on the line, 'y' when y is */
  readonly along: 'x' | 'y';
  /** the constant value */
  readonly at: number;
  readonly runs: Vec3[][];
}

const ok = (z: number, b: GraphBox) => Number.isFinite(z) && z >= b.zMin && z <= b.zMax;

/** Runs of points (x(s), y(s), f) for s in n + 1 equal steps on [0, 1], cut where f is undefined or out of the window. */
function runsOf(f: F2, b: GraphBox, pt: (s: number) => [number, number], n: number, zScale: number, zShift: number) {
  const runs: Vec3[][] = [];
  let cur: Vec3[] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pt(i / n);
    const z = f(x, y);
    if (ok(z, b)) cur.push([x, y, z * zScale - zShift]);
    else if (cur.length) {
      if (cur.length > 1) runs.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

/** The wireframe of z = f(x, y) over the box: `lines` sections x = const and `lines` sections y = const. */
export function graphWire(f: F2, b: GraphBox, o: WireOptions = {}): WireLine[] {
  const L = Math.max(2, o.lines ?? 13);
  const n = Math.max(8, o.samples ?? 96);
  const zs = o.zScale ?? 1;
  const zh = o.zShift ?? 0;
  const out: WireLine[] = [];
  for (let i = 0; i < L; i++) {
    const x = b.x0 + ((b.x1 - b.x0) * i) / (L - 1);
    out.push({ along: 'x', at: x, runs: runsOf(f, b, (s) => [x, b.y0 + (b.y1 - b.y0) * s], n, zs, zh) });
  }
  for (let j = 0; j < L; j++) {
    const y = b.y0 + ((b.y1 - b.y0) * j) / (L - 1);
    out.push({ along: 'y', at: y, runs: runsOf(f, b, (s) => [b.x0 + (b.x1 - b.x0) * s, y], n, zs, zh) });
  }
  return out;
}

/** One section of the graph: x = c (along 'x') or y = c (along 'y'), finely sampled, as runs. */
export function graphSection(f: F2, b: GraphBox, along: 'x' | 'y', c: number, samples = 240, zScale = 1, zShift = 0): Vec3[][] {
  return along === 'x'
    ? runsOf(f, b, (s) => [c, b.y0 + (b.y1 - b.y0) * s], samples, zScale, zShift)
    : runsOf(f, b, (s) => [b.x0 + (b.x1 - b.x0) * s, c], samples, zScale, zShift);
}

/** A curve (x(s), y(s)) on the plane lifted onto the graph: the runs of (x, y, f(x, y)). */
export function liftCurve(f: F2, b: GraphBox, pts: readonly (readonly [number, number])[], zScale = 1, zShift = 0): Vec3[][] {
  const runs: Vec3[][] = [];
  let cur: Vec3[] = [];
  for (const [x, y] of pts) {
    const z = f(x, y);
    if (ok(z, b)) cur.push([x, y, z * zScale - zShift]);
    else if (cur.length) {
      if (cur.length > 1) runs.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

/** The four corners of the rectangle [x0, x1] × [y0, y1] at height z: a horizontal plane z = c, or the floor. */
export function rectAt(b: Pick<GraphBox, 'x0' | 'x1' | 'y0' | 'y1'>, z: number): Vec3[] {
  return [
    [b.x0, b.y0, z],
    [b.x1, b.y0, z],
    [b.x1, b.y1, z],
    [b.x0, b.y1, z],
  ];
}

export interface WireStyle {
  readonly color: string;
  readonly width: number;
  /** the alpha of the nearest segment; the farthest gets alpha·(1 − fade) (default fade 0.6) */
  readonly alpha?: number;
  readonly fade?: number;
  readonly dash?: number[];
}

/**
 * Stroke runs of world points through a projector (axo.makeProjector), each segment's alpha faded with its depth so
 * the near side reads in front. `depthRange` is [far, near] of the scene (e.g. ∓ the view radius).
 */
export function drawWire(
  ctx: CanvasRenderingContext2D,
  runs: readonly (readonly Vec3[])[],
  px: (p: Vec3) => [number, number, number],
  depthRange: readonly [number, number],
  s: WireStyle,
) {
  const a0 = s.alpha ?? 1;
  const fade = s.fade ?? 0.6;
  const [far, near] = depthRange;
  const span = near - far || 1;
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width;
  ctx.setLineDash(s.dash ?? []);
  ctx.lineCap = 'round';
  for (const run of runs) {
    let prev = px(run[0]);
    for (let i = 1; i < run.length; i++) {
      const cur = px(run[i]);
      const d = Math.min(1, Math.max(0, ((prev[2] + cur[2]) / 2 - far) / span));
      ctx.globalAlpha = a0 * (1 - fade * (1 - d));
      ctx.beginPath();
      ctx.moveTo(prev[0], prev[1]);
      ctx.lineTo(cur[0], cur[1]);
      ctx.stroke();
      prev = cur;
    }
  }
  ctx.restore();
}

/** Fill a planar polygon of world points (a translucent plane patch). */
export function fillPoly(
  ctx: CanvasRenderingContext2D,
  poly: readonly Vec3[],
  px: (p: Vec3) => [number, number, number],
  color: string,
  alpha: number,
) {
  if (poly.length < 3) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  poly.forEach((p, i) => {
    const [x, y] = px(p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
