import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  LG,
  LG_IDS,
  RG,
  RG_IDS,
  alongSlope,
  boundaryTotal,
  cornerS,
  counted,
  fAlong,
  fAtS,
  gradAngle,
  inRegion,
  meetPoints,
  nearestS,
  pointAtS,
  touchCount,
  touching,
  type LagrangeProblem,
  type LgId,
  type RegionProblem,
  type RgId,
} from '~/math/extrema';

// Values checked with sympy on 2026-11-29 (screens/tools/ch10_presets.py).

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));

/** a dense sample of the closed region: the boundary pieces finely, and the inside on a grid */
function regionSample(id: RgId): { max: number; min: number } {
  const q: RegionProblem = RG[id];
  let max = -Infinity;
  let min = Infinity;
  const total = boundaryTotal(id);
  const N = 20000;
  for (let i = 0; i <= N; i++) {
    const v = fAtS(id, (total * i) / N);
    max = Math.max(max, v);
    min = Math.min(min, v);
  }
  // the corners exactly (the boundary sample need not land on them)
  for (const sc of cornerS(id)) {
    const v = fAtS(id, sc);
    max = Math.max(max, v);
    min = Math.min(min, v);
  }
  const [x0, x1] = q.window.x;
  const [y0, y1] = q.window.y;
  const G = 300;
  for (let i = 0; i <= G; i++) {
    for (let j = 0; j <= G; j++) {
      const x = x0 + ((x1 - x0) * i) / G;
      const y = y0 + ((y1 - y0) * j) / G;
      if (!inRegion(id, x, y, 0)) continue;
      const v = q.f(x, y);
      max = Math.max(max, v);
      min = Math.min(min, v);
    }
  }
  return { max, min };
}

describe('region problems: exact identities', () => {
  it('the stored partials agree with centralDiff of f on the window', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const q: RegionProblem = RG[id];
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
          const x = q.window.x[0] + ((q.window.x[1] - q.window.x[0]) * i) / 8;
          const y = q.window.y[0] + ((q.window.y[1] - q.window.y[0]) * j) / 8;
          if (!near(centralDiff((u) => q.f(u, y), x), q.fx(x, y), 1e-6)) off.push(`${id} fx ${x},${y}`);
          if (!near(centralDiff((u) => q.f(x, u), y), q.fy(x, y), 1e-6)) off.push(`${id} fy ${x},${y}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the restricted closed form fOn equals f(r(u)) on every piece, and the pieces join end to start', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const q: RegionProblem = RG[id];
      q.boundary.forEach((pc, k) => {
        for (let i = 0; i <= 40; i++) {
          const u = pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / 40;
          const p = pc.r(u);
          if (!near(pc.fOn(u), q.f(p[0], p[1]), 1e-12)) off.push(`${id} piece ${k} u=${u}`);
        }
        const next = q.boundary[(k + 1) % q.boundary.length];
        const e = pc.r(pc.range[1]);
        const b = next.r(next.range[0]);
        if (Math.hypot(e[0] - b[0], e[1] - b[1]) > 1e-12) off.push(`${id} piece ${k} does not join`);
      });
    }
    expect(off).toEqual([]);
  });

  it('every boundary point is in the closed region, and offsets are consecutive', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const total = boundaryTotal(id);
      for (let i = 0; i <= 400; i++) {
        const p = pointAtS(id, (total * i) / 400).p;
        if (!inRegion(id, p[0], p[1], 1e-9)) off.push(`${id} s=${(total * i) / 400}`);
      }
      RG[id].boundary.forEach((pc, k) => {
        if (k > 0 && !near(pc.offset, RG[id].boundary[k - 1].offset + (RG[id].boundary[k - 1].range[1] - RG[id].boundary[k - 1].range[0]), 1e-12)) off.push(`${id} offset ${k}`);
      });
    }
    expect(off).toEqual([]);
  });

  it('every candidate lies in the region and on its piece at its own s; interior ones have ∇f = 0; edge ones have (f∘r)′ = 0; corners are vertices', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const q: RegionProblem = RG[id];
      for (const c of q.candidates) {
        const [x, y] = c.p;
        if (!near(q.f(x, y), c.value, 1e-12)) off.push(`${id} ${c.ptext} value`);
        if (inRegion(id, x, y, 1e-9) !== c.inside) off.push(`${id} ${c.ptext} inside flag`);
        if (c.source === 'interior') {
          if (Math.abs(q.fx(x, y)) > 1e-12 || Math.abs(q.fy(x, y)) > 1e-12) off.push(`${id} ${c.ptext} grad`);
          continue;
        }
        if (c.s === null || c.piece === null) {
          off.push(`${id} ${c.ptext} no s`);
          continue;
        }
        const at = pointAtS(id, c.s);
        if (Math.hypot(at.p[0] - x, at.p[1] - y) > 1e-9) off.push(`${id} ${c.ptext} not at s`);
        const pc = q.boundary[c.piece];
        if (c.source === 'edge') {
          const u = pc.range[0] + (c.s - pc.offset);
          if (Math.abs(centralDiff(pc.fOn, u, 1e-5)) > 1e-6) off.push(`${id} ${c.ptext} (f∘r)′ ≠ 0`);
        } else if (q.region.kind !== 'poly' || !q.region.vertices.some((v) => Math.hypot(v[0] - x, v[1] - y) < 1e-12)) off.push(`${id} ${c.ptext} corner is not a vertex`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the candidate list is complete: critical points of f(r(u)) on each piece (sign changes of the slope) are all listed; every critical point of f is listed', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const q: RegionProblem = RG[id];
      q.boundary.forEach((pc, k) => {
        const N = 4000;
        let prev = centralDiff(pc.fOn, pc.range[0] + 1e-6, 1e-7);
        for (let i = 1; i <= N; i++) {
          const u = pc.range[0] + ((pc.range[1] - pc.range[0]) * i) / N;
          const v = centralDiff(pc.fOn, Math.min(pc.range[1] - 1e-6, u), 1e-7);
          if (prev * v < 0) {
            const s = pc.offset + (u - pc.range[0]);
            if (!q.candidates.some((c) => c.source === 'edge' && c.piece === k && c.s !== null && Math.abs(c.s - s) < 2 * (pc.range[1] - pc.range[0]) / N + 1e-9)) off.push(`${id} piece ${k} turning point near s=${s.toFixed(3)} not listed`);
          }
          prev = v;
        }
      });
      for (const c of q.critical) if (!q.candidates.some((d) => Math.hypot(d.p[0] - c.p[0], d.p[1] - c.p[1]) < 1e-12)) off.push(`${id} critical ${c.p}`);
    }
    expect(off).toEqual([]);
  });

  it('the stored max and min are the max and min of the counted candidates and of a dense sample of the region (collected)', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const q: RegionProblem = RG[id];
      const vals = counted(id).map((c) => c.value);
      if (!near(Math.max(...vals), q.max.value, 1e-12)) off.push(`${id} max vs candidates`);
      if (!near(Math.min(...vals), q.min.value, 1e-12)) off.push(`${id} min vs candidates`);
      const sm = regionSample(id);
      if (sm.max > q.max.value + 1e-9) off.push(`${id} the sample beats the max: ${sm.max}`);
      if (sm.min < q.min.value - 1e-9) off.push(`${id} the sample beats the min: ${sm.min}`);
      // the interior grid (step ≈ 0.015) misses an interior extreme by at most f″·h²/2 ≈ 1e-4: tolerance 1e-3
      if (sm.max < q.max.value - 1e-3) off.push(`${id} the sample never reaches the max: ${sm.max}`);
      if (sm.min > q.min.value + 1e-3) off.push(`${id} the sample never reaches the min: ${sm.min}`);
      for (const e of [q.max, q.min]) for (const p of e.points) if (!near(q.f(p[0], p[1]), e.value, 1e-12) || !inRegion(id, p[0], p[1])) off.push(`${id} extreme point ${p}`);
    }
    expect(off).toEqual([]);
  });

  it('the notes-disk slips corrected: the maximum is 2 and the minimum is ½ − √2', () => {
    expect(RG['notes-disk'].max.value).toBe(2);
    expect(near(RG['notes-disk'].min.value, 0.5 - Math.SQRT2, 1e-15)).toBe(true);
    // the interior critical point (−1, −1) is outside the unit disk
    expect(inRegion('notes-disk', -1, -1)).toBe(false);
  });

  it('nearestS returns the parameter of a boundary point it is given', () => {
    const off: string[] = [];
    for (const id of RG_IDS) {
      const total = boundaryTotal(id);
      for (const k of [0.13, 0.4, 0.77]) {
        const s = total * k;
        const p = pointAtS(id, s).p;
        const back = nearestS(id, p[0], p[1], 7200);
        const q = pointAtS(id, back).p;
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-3) off.push(`${id} s=${s}`);
      }
    }
    expect(off).toEqual([]);
  });
});

describe('Lagrange problems: exact identities', () => {
  it('the stored partials agree with centralDiff of f and g on the window', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
          const x = q.window.x[0] + ((q.window.x[1] - q.window.x[0]) * i) / 8;
          const y = q.window.y[0] + ((q.window.y[1] - q.window.y[0]) * j) / 8;
          if (!near(centralDiff((u) => q.f(u, y), x), q.fx(x, y), 1e-6)) off.push(`${id} fx`);
          if (!near(centralDiff((u) => q.f(x, u), y), q.fy(x, y), 1e-6)) off.push(`${id} fy`);
          if (!near(centralDiff((u) => q.g(u, y), x), q.gx(x, y), 1e-6)) off.push(`${id} gx`);
          if (!near(centralDiff((u) => q.g(x, u), y), q.gy(x, y), 1e-6)) off.push(`${id} gy`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the parametrisation lies on g = 0', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      for (let i = 0; i <= 200; i++) {
        const s = q.range[0] + ((q.range[1] - q.range[0]) * i) / 200;
        const p = q.r(s);
        if (Math.abs(q.g(p[0], p[1])) > 1e-12) off.push(`${id} s=${s}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every Lagrange point satisfies g = 0, ∇f = λ∇g and f = value, and sits at its stored parameter s', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      for (const P of q.points) {
        const [x, y] = P.p;
        if (Math.abs(q.g(x, y)) > 1e-12) off.push(`${id} ${P.ptext} g`);
        if (Math.abs(q.fx(x, y) - P.lambda * q.gx(x, y)) > 1e-12 || Math.abs(q.fy(x, y) - P.lambda * q.gy(x, y)) > 1e-12) off.push(`${id} ${P.ptext} grad`);
        if (!near(q.f(x, y), P.value, 1e-12)) off.push(`${id} ${P.ptext} value`);
        const at = q.r(P.s);
        if (Math.hypot(at[0] - x, at[1] - y) > 1e-9) off.push(`${id} ${P.ptext} s`);
        const ang = gradAngle(id, P.s);
        if (ang === null || (ang > 1e-6 && Math.abs(ang - 180) > 1e-6)) off.push(`${id} ${P.ptext} angle ${ang}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the list is complete: f along the constraint is stationary exactly at the listed points (sign changes of the slope)', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      const N = 6000;
      const hits: number[] = [];
      // the sample is shifted off the round parameters, where a stored point sits and the slope is rounding noise
      const at = (i: number) => q.range[0] + ((q.range[1] - q.range[0]) * (i + 0.37)) / N;
      const first = alongSlope(id, at(0));
      let prev = first;
      for (let i = 1; i < N; i++) {
        const s = at(i);
        const v = alongSlope(id, s);
        if (prev * v < 0) hits.push(s);
        prev = v;
      }
      // on a closed curve the seam (s = start = end) is an ordinary point: a sign change across it counts
      if (q.closed && prev * first < 0) hits.push(q.range[0]);
      // a closed curve may have its start inside a monotone run; the count of stationary points is the same
      if (hits.length !== q.points.length) off.push(`${id}: ${hits.length} stationary vs ${q.points.length} listed`);
      for (const s of hits) if (!q.points.some((P) => Math.abs(P.s - s) < 0.01 || Math.abs(Math.abs(P.s - s) - 2 * Math.PI) < 0.01)) off.push(`${id} s=${s.toFixed(3)} not listed`);
    }
    expect(off).toEqual([]);
  });

  it('the stored max / min equal those of a dense sample of the curve; the line has no maximum', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      let max = -Infinity;
      let min = Infinity;
      const N = 100000;
      for (let i = 0; i <= N; i++) {
        const v = fAlong(id, q.range[0] + ((q.range[1] - q.range[0]) * i) / N);
        max = Math.max(max, v);
        min = Math.min(min, v);
      }
      if (Math.abs(min - q.min.value) > 1e-6) off.push(`${id} min ${min} vs ${q.min.value}`);
      if (q.max) {
        if (Math.abs(max - q.max.value) > 1e-6) off.push(`${id} max ${max} vs ${q.max.value}`);
        if (max > q.max.value + 1e-9) off.push(`${id} sample beats max`);
      } else if (max < 20) off.push(`${id} should grow away from the minimum on the window: ${max}`);
      if (min < q.min.value - 1e-9) off.push(`${id} sample beats min`);
    }
    expect(off).toEqual([]);
  });

  it('exact values: notes-quad (5 ± √13)/8, notes-lin ±√101/2, xy-circle ±1, ring 0 and 9/4, line-dist 5', () => {
    const v = (id: LgId) => LG[id].points.map((p) => p.value).sort((a, b) => a - b);
    expect(near(LG['notes-quad'].min.value, (5 - Math.sqrt(13)) / 8, 1e-15)).toBe(true);
    expect(near(LG['notes-quad'].max.value, (5 + Math.sqrt(13)) / 8, 1e-15)).toBe(true);
    expect(v('notes-lin').map((x) => x * x)).toEqual([101 / 4, 101 / 4].map((x) => expect.closeTo(x, 10)));
    expect(v('xy-circle')).toEqual([-1, -1, 1, 1]);
    expect(v('ring')).toEqual([0, 2, 2.25, 2.25]);
    expect(v('line-dist')).toEqual([5]);
    expect(LG['line-dist'].max).toBeNull();
  });
});

describe('the sweep: meeting points of the level curve and the constraint', () => {
  it('a meeting point at the start of the parametrisation counts: notes-quad at c = 1 meets the ellipse 4 times', () => {
    // sympy: x² + y² + xy = 1 on x² + 4y² = 1 at (±1, 0) and ±(3/√13, 1/√13); (1, 0) is s = 0
    expect(meetPoints('notes-quad', 1).length).toBe(4);
  });
  it('every meeting point is on f = c and g = 0', () => {
    const off: string[] = [];
    for (const id of LG_IDS) {
      const q: LagrangeProblem = LG[id];
      for (let k = 0; k <= 12; k++) {
        const c = q.cRange[0] + ((q.cRange[1] - q.cRange[0]) * k) / 12;
        for (const p of meetPoints(id, c)) {
          if (Math.abs(q.f(p[0], p[1]) - c) > 1e-8 || Math.abs(q.g(p[0], p[1])) > 1e-9) off.push(`${id} c=${c}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('counts: notes-quad 0 below the min, 4 between (two maxima, two minima), 0 above; notes-lin 0 / 2 / 0; ring 2 / 4 / 2 / 0 by band; line-dist 0 below 5 and 2 above', () => {
    const n = (id: LgId, c: number) => meetPoints(id, c).length;
    expect([n('notes-quad', 0.05), n('notes-quad', 0.6), n('notes-quad', 1.2)]).toEqual([0, 4, 0]);
    expect([n('notes-lin', -5.1), n('notes-lin', 2), n('notes-lin', 5.1)]).toEqual([0, 2, 0]);
    expect([n('ring', -0.3), n('ring', 1), n('ring', 2.1), n('ring', 2.6)]).toEqual([0, 2, 4, 0]);
    expect([n('line-dist', 3.5), n('line-dist', 8)]).toEqual([0, 2]);
    expect([n('xy-circle', -1.4), n('xy-circle', 0.2), n('xy-circle', 1.4)]).toEqual([0, 4, 0]);
  });

  it('touching is within 0.01 of the max or the min; the touch count is the number of Lagrange points at that value', () => {
    expect(touching('notes-quad', LG['notes-quad'].max.value + 0.009)).toBe('max');
    expect(touching('notes-quad', LG['notes-quad'].min.value - 0.009)).toBe('min');
    expect(touching('notes-quad', 0.6)).toBeNull();
    expect(touching('line-dist', 5.005)).toBe('min');
    expect(touching('line-dist', 40)).toBeNull();
    expect(touchCount('ring', 'max')).toBe(2);
    expect(touchCount('ring', 'min')).toBe(1);
    expect(touchCount('line-dist', 'max')).toBe(0);
    expect(touchCount('xy-circle', 'max')).toBe(2);
  });

  it('at the extreme value the level curve meets the constraint only at the Lagrange points (just inside it is a pair of crossings at each extreme point, just outside none)', () => {
    const q = LG['notes-quad'];
    expect(meetPoints('notes-quad', q.max.value - 1e-3).length).toBe(4);
    expect(meetPoints('notes-quad', q.max.value + 1e-3).length).toBe(0);
    expect(meetPoints('notes-quad', q.min.value + 1e-3).length).toBe(4);
    expect(meetPoints('notes-quad', q.min.value - 1e-3).length).toBe(0);
  });
});
