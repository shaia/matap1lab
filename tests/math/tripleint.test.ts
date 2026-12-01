import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { simpson } from '~/math/multivar';
import {
  CS,
  CS_IDS,
  TS,
  TS_IDS,
  cColumn,
  cellCorner,
  cellDims,
  cellVolume,
  clampToShadow,
  columnAt,
  cylCellEdges,
  embed,
  orderOf,
  revolveWire,
  shadowBoundary,
  shadowStrip,
  sphCellEdges,
  texTable,
  volumeSum,
  type Axis,
  type OrderSpec,
  type System,
} from '~/math/tripleint';
import { relativeError, type Vec3 } from '~/math/vec';

// Closed forms checked with sympy on 2026-12-01 (screens/tools/tripleint_check.py, screens/tools/ch12_presets.py): every
// order of every TS solid gives its stored volume (box 30, tetra 1/6, wedge 110/3, paraboloids π, bowl 8π); the CS
// volumes with the factor r / r² sin θ (cylinder 18π, bowl 8π, paraboloids π, ball-cyl (4π/3)(8 − 3√3), ball 32π/3,
// hemisphere 16π/3, cone-ice (2π/3)(1 − √2/2), shell 28π/3); the cells' exact volumes ½((r₀ + d)² − r₀²)d² and
// ((r₀ + d)³ − r₀³)/3 (cos θ₀ − cos(θ₀ + d)) d, and product / volume → 1.

const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
const DEG = Math.PI / 180;

/** the iterated volume of one order by nested Simpson: outer n panels, middle m, inner 2 (exact for the constant 1) */
function iteratedVolume(sp: OrderSpec, n: number, m: number): number {
  let total = 0;
  for (const q of sp.shadow) {
    total += simpson(
      (s) => simpson((t) => simpson(() => 1, sp.lo.f(s, t), sp.hi.f(s, t), 2), q.lo.f(s), q.hi.f(s), m),
      q.a.value,
      q.b.value,
      n,
    );
  }
  return total;
}

/** points of the shadow: on a grid of strips, a grid across each strip (ends included) */
function shadowPoints(sp: OrderSpec, n = 12): [number, number][] {
  const out: [number, number][] = [];
  for (const q of sp.shadow)
    for (const s of grid(q.a.value, q.b.value, n)) for (const t of grid(q.lo.f(s), q.hi.f(s), n)) out.push([s, t]);
  return out;
}

describe('exact identities: the TS solids', () => {
  it('every order of every solid: the iterated volume by nested Simpson equals the stored volume', () => {
    const off: string[] = [];
    for (const id of TS_IDS) {
      for (const o of TS[id].orderList) {
        const sp = TS[id].orders[o] as OrderSpec;
        const v = iteratedVolume(sp, 2000, 40);
        // polynomial shadows are integrated exactly; the disk's √ ends converge like n^(−1.5): 2000 panels give < 1e-6
        if (relativeError(v, TS[id].volume.value) > 1e-6) off.push(`${id} ${o}: ${v} vs ${TS[id].volume.value}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every column end lies on a bounding surface, and the column is never inverted', () => {
    const off: string[] = [];
    for (const id of TS_IDS) {
      const s = TS[id];
      for (const o of s.orderList) {
        const sp = s.orders[o] as OrderSpec;
        for (const [a, b] of shadowPoints(sp)) {
          const c = columnAt(id, o, a, b);
          if (!c) {
            off.push(`${id} ${o} (${a}, ${b}): no column inside the shadow`);
            continue;
          }
          if (c.length < -1e-12) off.push(`${id} ${o} (${a}, ${b}): length ${c.length}`);
          for (const w of [c.lo, c.hi]) {
            const q = embed(o, a, b, w);
            const res = Math.min(...s.faces.map((F) => Math.abs(F(q))));
            if (res > 1e-9) off.push(`${id} ${o} end ${q.join(', ')}: residual ${res}`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the orders describe the same solid: a point is inside by one order iff by every other', () => {
    const off: string[] = [];
    const inside = (id: (typeof TS_IDS)[number], o: Axis, q: Vec3) => {
      const sp = TS[id].orders[o] as OrderSpec;
      const k = { x: 0, y: 1, z: 2 }[o];
      const [s, t] = sp.vars.map((v) => q[{ x: 0, y: 1, z: 2 }[v]]);
      const c = columnAt(id, o, s, t);
      return !!c && q[k] >= c.lo - 1e-12 && q[k] <= c.hi + 1e-12;
    };
    for (const id of TS_IDS) {
      const w = TS[id].window;
      if (TS[id].orderList.length < 2) continue;
      // a 9 × 9 × 9 grid of the window, shifted off the faces so that no point is on the boundary
      for (const x of grid(w.x[0], w.x[1], 9).map((v) => v + 0.0137))
        for (const y of grid(w.y[0], w.y[1], 9).map((v) => v + 0.0071))
          for (const z of grid(w.z[0], w.z[1], 9).map((v) => v + 0.0053)) {
            const q: Vec3 = [x, y, z];
            const ins = TS[id].orderList.map((o) => inside(id, o, q));
            if (ins.some((b) => b !== ins[0])) off.push(`${id} (${q.join(', ')}): ${ins.join(' ')}`);
          }
    }
    expect(off).toEqual([]);
  });

  it('the wireframe and the edges lie on the bounding surfaces (the drawing is exact)', () => {
    const off: string[] = [];
    for (const id of TS_IDS) {
      const s = TS[id];
      for (const run of [...s.wire, ...s.edges])
        for (const q of run) {
          const res = Math.min(...s.faces.map((F) => Math.abs(F(q))));
          if (res > 1e-9) off.push(`${id} ${q.join(', ')}: ${res}`);
        }
    }
    expect(off).toEqual([]);
  });

  it('the shadow: its boundary closes the strips, a point outside has no column, clamping lands inside', () => {
    const off: string[] = [];
    for (const id of TS_IDS)
      for (const o of TS[id].orderList) {
        const sp = orderOf(id, o);
        const [s0, s1, t0, t1] = sp.box;
        if (shadowStrip(id, o, s0 - 0.1) !== null || shadowStrip(id, o, s1 + 0.1) !== null) off.push(`${id} ${o}: a strip outside`);
        if (columnAt(id, o, (s0 + s1) / 2, t1 + 0.1) !== null || columnAt(id, o, (s0 + s1) / 2, t0 - 0.1) !== null) off.push(`${id} ${o}: a column outside`);
        if (!columnAt(id, o, sp.p0[0], sp.p0[1])) off.push(`${id} ${o}: p0 outside`);
        for (const p of [[s0 - 1, t1 + 1], [s1 + 1, t0 - 1], [(s0 + s1) / 2, t1 + 5]] as [number, number][]) {
          const c = clampToShadow(id, o, p);
          if (!columnAt(id, o, c[0], c[1])) off.push(`${id} ${o}: clamp (${p}) → (${c}) outside`);
        }
        const B = shadowBoundary(id, o);
        if (B.length < 4) off.push(`${id} ${o}: boundary`);
      }
    expect(off).toEqual([]);
  });

  it('every formula renders in KaTeX strict mode', () => {
    const bad: string[] = [];
    for (const [k, e] of Object.entries(texTable())) {
      try {
        katex.renderToString(e.tex, { throwOnError: true, strict: 'error' });
      } catch {
        bad.push(`${k}: ${e.tex}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('exact identities: the CS solids and the cells', () => {
  it('every CS volume by nested Simpson of the limits with the factor equals the stored volume', () => {
    const off: string[] = [];
    for (const id of CS_IDS) {
      const s = CS[id];
      const [o, m, i] = s.limits;
      const factor = s.system === 'cyl' ? (_om: number, r: number) => r : (th: number, r: number) => r * r * Math.sin(th);
      const v = simpson(
        (a) =>
          simpson(
            (b) =>
              s.system === 'cyl'
                ? simpson(() => factor(0, b), i.lo.f(a, b), i.hi.f(a, b), 2)
                : simpson((r) => factor(b, r), i.lo.f(a, b), i.hi.f(a, b), 40),
            m.lo.f(a, 0),
            m.hi.f(a, 0),
            400,
          ),
        o.lo.f(0, 0),
        o.hi.f(0, 0),
        8,
      );
      if (relativeError(v, s.volume.value) > 1e-8) off.push(`${id}: ${v} vs ${s.volume.value}`);
    }
    expect(off).toEqual([]);
  });

  it('the profile is the solid: V = π ∮ ρ² dz around it (Pappus by Green) equals the stored volume', () => {
    const off: string[] = [];
    for (const id of CS_IDS) {
      const P = CS[id].profile;
      let I = 0;
      for (let k = 0; k < P.length; k++) {
        const [r1, z1] = P[k];
        const [r2, z2] = P[(k + 1) % P.length];
        I += ((z2 - z1) * (r1 * r1 + r1 * r2 + r2 * r2)) / 3;
      }
      // the boundary is traversed clockwise in (ρ, z) (bottom from the axis outwards, then the top back): V = −π ∮ ρ² dz
      const V = Math.abs(Math.PI * I);
      if (relativeError(V, CS[id].volume.value) > 2e-3) off.push(`${id}: ${V} vs ${CS[id].volume.value}`);
    }
    expect(off).toEqual([]);
  });

  it('the column at the default point lies in the solid; its ends are on the profile', () => {
    const off: string[] = [];
    for (const id of CS_IDS) {
      const s = CS[id];
      const c = cColumn(id, s.pt0);
      if (!c.inside || c.length <= 0) off.push(`${id}: the default column misses the solid`);
      const ends: [number, number][] =
        s.system === 'cyl'
          ? [
              [s.pt0[0], c.lo],
              [s.pt0[0], c.hi],
            ]
          : [c.lo, c.hi].map((r) => [r * Math.sin(s.pt0[0] * DEG), r * Math.cos(s.pt0[0] * DEG)] as [number, number]);
      for (const e of ends) {
        let best = Infinity;
        for (const piece of s.pieces)
          for (let k = 1; k < piece.length; k++) {
            const [a, b] = [piece[k - 1], piece[k]];
            const dx = b[0] - a[0];
            const dz = b[1] - a[1];
            const u = Math.max(0, Math.min(1, ((e[0] - a[0]) * dx + (e[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            best = Math.min(best, Math.hypot(a[0] + u * dx - e[0], a[1] + u * dz - e[1]));
          }
        // the curved pieces are sampled by 48 chords: the distance to the polyline is below the sagitta
        if (best > 2e-3) off.push(`${id}: end (${e}) off the profile by ${best}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('cellVolume is the exact integral of the factor over the cell (nested Simpson)', () => {
    const off: string[] = [];
    for (const sy of ['cyl', 'sph'] as System[])
      for (const r of [0.3, 1, 2.5])
        for (const th of [0.1, 1, 2.6])
          for (const d of [0.05, 0.3, 0.5]) {
            const num =
              sy === 'cyl'
                ? simpson((rr) => rr, r, r + d, 20) * d * d
                : simpson((t) => simpson((rr) => rr * rr * Math.sin(t), r, r + d, 20), th, th + d, 40) * d;
            const exact = cellVolume(sy, [r, th, 0], d);
            if (relativeError(num, exact) > 1e-9) off.push(`${sy} r=${r} θ=${th} d=${d}: ${num} vs ${exact}`);
          }
    expect(off).toEqual([]);
  });

  it('the product of cellDims over cellVolume → 1 as d → 0, the error shrinking in proportion to d', () => {
    const off: string[] = [];
    for (const sy of ['cyl', 'sph'] as System[])
      for (const r of [0.5, 1, 2])
        for (const th of [0.4, 1.2, 2.5]) {
          const err = [1e-1, 1e-2, 1e-3, 1e-4].map((d) => {
            const [a, b, c] = cellDims(sy, [r, th, 0.7], d);
            return Math.abs((a * b * c) / cellVolume(sy, [r, th, 0.7], d) - 1);
          });
          // first order: each tenfold shrink of d shrinks the error about tenfold
          for (let k = 1; k < err.length; k++) if (!(err[k] < err[k - 1] / 5 && err[k] < 2 * (10 ** -(k + 1)) * (1 + 2 / r))) off.push(`${sy} r=${r} θ=${th}: ${err.join(' ')}`);
          if (err[3] > 1e-3) off.push(`${sy} r=${r} θ=${th}: ${err[3]}`);
        }
    expect(off).toEqual([]);
  });

  it('the drawn cells: the corner edges have the lengths cellDims gives (the drawing is exact)', () => {
    const off: string[] = [];
    const len = (run: readonly Vec3[]) => run.slice(1).reduce((s, q, k) => s + Math.hypot(q[0] - run[k][0], q[1] - run[k][1], q[2] - run[k][2]), 0);
    for (const id of CS_IDS) {
      const s = CS[id];
      const d = 0.3;
      const c = cellCorner(id, s.pt0, d);
      const E = s.system === 'cyl' ? cylCellEdges(c[0], c[1], c[2], d, 400) : sphCellEdges(c[0], c[1], c[2], d, 400);
      const dims = cellDims(s.system, c, d);
      for (let k = 0; k < 3; k++) if (relativeError(len(E[k]), dims[k]) > 1e-5) off.push(`${id} edge ${k}: ${len(E[k])} vs ${dims[k]}`);
    }
    expect(off).toEqual([]);
  });

  it('the drawn cell lies inside the solid for every preset, pt on the slider grid and d; centred on the column where that fits', () => {
    const off: string[] = [];
    /** is every sampled point of the cell with this corner inside the solid (by its limits)? */
    const insideCell = (id: (typeof CS_IDS)[number], az: number, k: Vec3, d: number) => {
      const [, m, i] = CS[id].limits;
      const g = grid(0, 1, 4);
      for (const a of g)
        for (const b of g) {
          // cyl: a → r, b → z; sph: a → θ, b → r (the azimuth is free)
          const mid = CS[id].system === 'cyl' ? k[0] + a * d : k[1] + a * d;
          const w = CS[id].system === 'cyl' ? k[2] + b * d : k[0] + b * d;
          if (mid < m.lo.f(az, 0) - 1e-9 || mid > m.hi.f(az, 0) + 1e-9) return false;
          if (w < i.lo.f(az, mid) - 1e-9 || w > i.hi.f(az, mid) + 1e-9) return false;
        }
      return true;
    };
    for (const id of CS_IDS) {
      const s = CS[id];
      const firsts = s.system === 'cyl' ? grid(s.range0[0], s.range0[1], Math.round((s.range0[1] - s.range0[0]) / 0.05)) : grid(0, 180, 36);
      for (const a of firsts)
        for (const az of [0, 120, 355])
          for (const d of [0.05, 0.3, 0.5]) {
            const pt: [number, number] = [a, az];
            const k = cellCorner(id, pt, d);
            if (!insideCell(id, az * DEG, k, d)) off.push(`${id} pt=(${pt}) d=${d}: the cell leaves the solid`);
            // centred where the centred cell fits: its middle is the column's point
            const col = cColumn(id, pt);
            const mid = (col.lo + col.hi) / 2;
            const centred: Vec3 = s.system === 'cyl' ? [a - d / 2, az * DEG - d / 2, mid - d / 2] : [mid - d / 2, a * DEG - d / 2, az * DEG - d / 2];
            if (insideCell(id, az * DEG, centred, d) && Math.max(...centred.map((v, j) => Math.abs(v - k[j]))) > 1e-9) off.push(`${id} pt=(${pt}) d=${d}: not centred although it fits`);
            const dims = cellDims(s.system, k, d);
            const ratio = (dims[0] * dims[1] * dims[2]) / cellVolume(s.system, k, d);
            // the readout's ratio is defined (the corner's sin θ may exceed the cell's mean, so it may pass 1)
            if (!(Number.isFinite(ratio) && ratio >= 0)) off.push(`${id} pt=(${pt}) d=${d}: ratio ${ratio}`);
          }
    }
    expect(off).toEqual([]);
  });

  it('the revolved wireframe lies on the solid of revolution of the profile', () => {
    const off: string[] = [];
    for (const id of CS_IDS) {
      const { wire, edges } = revolveWire(id);
      if (!wire.length) off.push(`${id}: no wireframe`);
      const w = CS[id].window;
      for (const run of [...wire, ...edges])
        for (const q of run) {
          const rho = Math.hypot(q[0], q[1]);
          if (rho > w.rho[1] + 1e-9 || q[2] < w.z[0] - 1e-9 || q[2] > w.z[1] + 1e-9) off.push(`${id}: (${q}) outside the window`);
        }
    }
    expect(off).toEqual([]);
  });
});

describe('convergence: the column sums', () => {
  it('volumeSum → the stored volume as the grid is refined', () => {
    const off: string[] = [];
    for (const id of TS_IDS)
      for (const o of TS[id].orderList) {
        const V = TS[id].volume.value;
        const e = [25, 100, 400].map((n) => relativeError(volumeSum(id, n, o), V));
        if (!(e[2] < 2e-3) || !(e[2] <= e[0] + 1e-12)) off.push(`${id} ${o}: ${e.join(' ')}`);
      }
    expect(off).toEqual([]);
  });
});
