import katex from 'katex';
import { describe, expect, it } from 'vitest';
import {
  DG,
  DG_IDS,
  DR,
  DR_IDS,
  boundaryPoints,
  boxArea,
  breakpoints,
  cellArea,
  cellValues,
  doubleTex,
  pieces,
  regionAt,
  regionRange,
  riemann,
  sliceRange,
  twoPieceOrder,
  type Order,
} from '~/math/doubleint';
import { simpson } from '~/math/multivar';

// Closed forms checked with sympy on 2026-12-01 (screens/tools/doubleint_check.py; the brief's screens/tools/ch12_presets.py):
// ∬ plane 24, dome 64/3, tilt 3, trig 4; A(x) / A(y) plane 4x + 8 / 2y + 2, dome 40/3 − 2x² / 40/3 − 2y², tilt 2x − 2 /
// 9/2 − 3y, trig 2 sin x / 2 sin y; region areas triangle 1, parab 8/3, lens 1/6, ey2 1/2, tent 1, notes79 7/3 − ln 2 in
// both orders.

const rel = (num: number, exact: number) => Math.abs(num - exact) / Math.max(1, Math.abs(exact));
const ORDERS: Order[] = ['x', 'y'];

describe('doubleint: exact identities (rectangles)', () => {
  it('Fubini: ∫ A(x) dx = ∫ A(y) dy = the stored ∬ for every preset (Simpson on the stored closed forms)', () => {
    const off: string[] = [];
    for (const id of DR_IDS) {
      const r = DR[id];
      const [a, b, c, d] = r.R;
      const ix = simpson(r.Ax.fn, a, b, 400);
      const iy = simpson(r.Ay.fn, c, d, 400);
      if (rel(ix, r.value.value) > 1e-10) off.push(`${id} ∫A(x) ${ix}`);
      if (rel(iy, r.value.value) > 1e-10) off.push(`${id} ∫A(y) ${iy}`);
    }
    expect(off).toEqual([]);
  });

  it('the stored A(x) is ∫_c^d f dy and A(y) is ∫_a^b f dx (Simpson in the inner variable at several points)', () => {
    const off: string[] = [];
    for (const id of DR_IDS) {
      const r = DR[id];
      const [a, b, c, d] = r.R;
      for (let k = 0; k <= 8; k++) {
        const x = a + ((b - a) * k) / 8;
        const y = c + ((d - c) * k) / 8;
        const ax = simpson((t) => r.f(x, t), c, d, 400);
        const ay = simpson((t) => r.f(t, y), a, b, 400);
        if (rel(ax, r.Ax.fn(x)) > 1e-10) off.push(`${id} A(${x}) ${ax} vs ${r.Ax.fn(x)}`);
        if (rel(ay, r.Ay.fn(y)) > 1e-10) off.push(`${id} A(${y}) ${ay} vs ${r.Ay.fn(y)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('zRange is the exact minimum and maximum of f on R (a 101 × 101 sample stays inside and reaches both ends)', () => {
    const off: string[] = [];
    for (const id of DR_IDS) {
      const r = DR[id];
      const [a, b, c, d] = r.R;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 100; i++) {
        for (let j = 0; j <= 100; j++) {
          const v = r.f(a + ((b - a) * i) / 100, c + ((d - c) * j) / 100);
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      if (Math.abs(lo - r.zRange[0]) > 1e-12 || Math.abs(hi - r.zRange[1]) > 1e-12) off.push(`${id} [${lo}, ${hi}]`);
    }
    expect(off).toEqual([]);
  });

  it('the separable preset factors: ∬ = (∫ g dx)(∫ h dy) for trig', () => {
    const [a, b, c, d] = DR.trig.R;
    const prod = simpson(Math.sin, a, b, 400) * simpson(Math.sin, c, d, 400);
    expect(rel(prod, DR.trig.value.value)).toBeLessThan(1e-10);
    expect(DR.plane.separable).toBeNull();
  });
});

describe('doubleint: convergence (Riemann sums)', () => {
  it('the cells tile R: n² cells, each of area ΔA, their areas summing to the area of R', () => {
    const off: string[] = [];
    for (const id of DR_IDS) {
      const [a, b, c, d] = DR[id].R;
      for (const n of [1, 3, 7, 20]) {
        const cs = cellValues(id, n, 'mid');
        const tot = cs.reduce((s, q) => s + (q.x1 - q.x0) * (q.y1 - q.y0), 0);
        if (cs.length !== n * n || rel(tot, (b - a) * (d - c)) > 1e-12 || rel(cellArea(id, n), ((b - a) * (d - c)) / (n * n)) > 1e-12) off.push(`${id} n=${n}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the midpoint sum is exact for every n when f is linear (plane, tilt)', () => {
    const off: string[] = [];
    for (const id of ['plane', 'tilt'] as const) {
      for (let n = 1; n <= 20; n++) if (Math.abs(riemann(id, n, 'mid') - DR[id].value.value) > 1e-12) off.push(`${id} n=${n}`);
    }
    expect(off).toEqual([]);
  });

  it('the midpoint sum converges with error ∝ 1/n² (dome, trig): doubling n divides the error by ≈ 4', () => {
    // asymptotic for trig (its next error term is ∝ 1/n⁴: at n = 5 the ratio is still 4.06), exactly 4 for the quadratic dome
    const off: string[] = [];
    for (const id of ['dome', 'trig'] as const) {
      const V = DR[id].value.value;
      for (const n of [10, 20, 40]) {
        const q = (riemann(id, n, 'mid') - V) / (riemann(id, 2 * n, 'mid') - V);
        if (Math.abs(q - 4) > 0.05) off.push(`${id} n=${n} ratio ${q}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the corner sums (ll, ur) converge with error ∝ 1/n for plane, dome and tilt: doubling n halves the error', () => {
    const off: string[] = [];
    for (const id of ['plane', 'dome', 'tilt'] as const) {
      const V = DR[id].value.value;
      for (const sample of ['ll', 'ur'] as const) {
        for (const n of [10, 20, 40, 80]) {
          const q = (riemann(id, n, sample) - V) / (riemann(id, 2 * n, sample) - V);
          if (Math.abs(q - 2) > 0.05) off.push(`${id} ${sample} n=${n} ratio ${q}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('for trig the corner sums equal the trapezoid sum (sin 0 = sin π = 0), so their error is ∝ 1/n² too', () => {
    const off: string[] = [];
    const V = DR.trig.value.value;
    for (const n of [4, 8, 16]) {
      const h = Math.PI / n;
      let t = 0;
      for (let k = 0; k <= n; k++) t += (k === 0 || k === n ? 0.5 : 1) * Math.sin(k * h);
      const trap = (t * h) ** 2;
      for (const sample of ['ll', 'ur'] as const) if (Math.abs(riemann('trig', n, sample) - trap) > 1e-12) off.push(`${sample} n=${n}`);
      const q = (riemann('trig', n, 'll') - V) / (riemann('trig', 2 * n, 'll') - V);
      if (Math.abs(q - 4) > 0.1) off.push(`ratio n=${n} ${q}`);
    }
    expect(off).toEqual([]);
  });

  it('every sum tends to the stored value: n = 400 midpoint within 1e-4', () => {
    const off: string[] = [];
    for (const id of DR_IDS) if (rel(riemann(id, 400, 'mid'), DR[id].value.value) > 1e-4) off.push(id);
    expect(off).toEqual([]);
  });

  it('the slice ranges are R’s sides', () => {
    expect(sliceRange('tilt', 'x')).toEqual([0, 3]);
    expect(sliceRange('tilt', 'y')).toEqual([0, 2]);
  });
});

describe('doubleint: exact identities (regions)', () => {
  it('the area by x = the area by y = the stored area for every region (Simpson of the strip lengths)', () => {
    // √y at y = 0 (parab and lens by y) lowers Simpson's order: n = 20 000 per piece, tolerance 1e-7
    const off: string[] = [];
    for (const id of DG_IDS) {
      for (const o of ORDERS) {
        const A = pieces(id, o).reduce((s, p) => s + simpson((t) => p.upper.fn(t) - p.lower.fn(t), p.lo.value, p.hi.value, 20_000), 0);
        if (rel(A, DG[id].area.value) > 1e-7) off.push(`${id} by ${o}: ${A}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every boundary point satisfies one of the describing inequalities with equality, in both orders', () => {
    const off: string[] = [];
    const eps = 1e-9;
    for (const id of DG_IDS) {
      for (const [x, y] of boundaryPoints(id, 40)) {
        for (const o of ORDERS) {
          const [s, t] = o === 'x' ? [x, y] : [y, x];
          const ok = pieces(id, o).some((p) => {
            if (s < p.lo.value - eps || s > p.hi.value + eps) return false;
            const g1 = p.lower.fn(s);
            const g2 = p.upper.fn(s);
            if (t < g1 - eps || t > g2 + eps) return false;
            return Math.abs(t - g1) < eps || Math.abs(t - g2) < eps || Math.abs(s - p.lo.value) < eps || Math.abs(s - p.hi.value) < eps;
          });
          if (!ok) off.push(`${id} by ${o} (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the boundary is closed and counter-clockwise: its shoelace area tends to the stored area', () => {
    const off: string[] = [];
    for (const id of DG_IDS) {
      const pts = boundaryPoints(id, 4000);
      let s = 0;
      for (let k = 0; k + 1 < pts.length; k++) s += pts[k][0] * pts[k + 1][1] - pts[k + 1][0] * pts[k][1];
      const arcs = DG[id].boundary;
      for (let k = 0; k < arcs.length; k++) {
        const end = arcs[k].p(arcs[k].t1);
        const next = arcs[(k + 1) % arcs.length].p(arcs[(k + 1) % arcs.length].t0);
        if (Math.hypot(end[0] - next[0], end[1] - next[1]) > 1e-12) off.push(`${id} gap after arc ${k}`);
      }
      if (rel(s / 2, DG[id].area.value) > 1e-5) off.push(`${id} shoelace ${s / 2}`);
    }
    expect(off).toEqual([]);
  });

  it('the strip is continuous across a breakpoint, and the pieces meet there', () => {
    const off: string[] = [];
    for (const id of DG_IDS) {
      for (const o of ORDERS) {
        const ps = pieces(id, o);
        for (let k = 1; k < ps.length; k++) {
          const b = ps[k].lo.value;
          if (Math.abs(ps[k - 1].hi.value - b) > 0) off.push(`${id} ${o} gap`);
          if (Math.abs(ps[k - 1].lower.fn(b) - ps[k].lower.fn(b)) > 1e-12 || Math.abs(ps[k - 1].upper.fn(b) - ps[k].upper.fn(b)) > 1e-12) off.push(`${id} ${o} jump at ${b}`);
        }
      }
    }
    expect(off).toEqual([]);
    expect(twoPieceOrder('tent')).toBe('x');
    expect(twoPieceOrder('notes79')).toBe('y');
    expect(twoPieceOrder('parab')).toBeNull();
    expect(breakpoints('tent', 'x')).toEqual([1]);
    expect(breakpoints('notes79', 'y')).toEqual([1]);
  });

  it('regionAt: the strip lies inside the bounding box, its length is hi − lo ≥ 0, and it is null outside the range', () => {
    const off: string[] = [];
    for (const id of DG_IDS) {
      const [a, b, c, d] = DG[id].box;
      for (const o of ORDERS) {
        const [lo, hi] = regionRange(id, o);
        for (let k = 0; k <= 40; k++) {
          const s = lo + ((hi - lo) * k) / 40;
          const st = regionAt(id, o, s);
          if (!st) {
            off.push(`${id} ${o} null at ${s}`);
            continue;
          }
          const [p0, p1] = o === 'x' ? [c, d] : [a, b];
          if (st.lo < p0 - 1e-12 || st.hi > p1 + 1e-12 || st.length < -1e-12 || Math.abs(st.length - (st.hi - st.lo)) > 0) off.push(`${id} ${o} ${s}`);
        }
        if (regionAt(id, o, lo - 0.01) !== null || regionAt(id, o, hi + 0.01) !== null) off.push(`${id} ${o} outside`);
      }
      if (rel(boxArea(id), (b - a) * (d - c)) > 0) off.push(`${id} box`);
    }
    expect(off).toEqual([]);
    const st = regionAt('parab', 'x', 1);
    expect(st && [st.lo, st.hi, st.upper.text]).toEqual([0, 1, 'x²']);
  });

  it('every tex the figure renders passes KaTeX in strict mode', () => {
    const off: string[] = [];
    for (const [k, t] of Object.entries(doubleTex())) {
      try {
        katex.renderToString(t, { throwOnError: true, strict: 'error' });
      } catch (e) {
        off.push(`${k}: ${(e as Error).message}`);
      }
    }
    expect(off).toEqual([]);
  });
});
