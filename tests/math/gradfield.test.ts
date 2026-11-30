import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  GD,
  GD_IDS,
  LS_IDS,
  angleToGrad,
  clampH,
  fieldGrid,
  grad,
  gradAngle,
  levelBand,
  levelSurface,
  rate,
  steepestPath,
  surfaceGrad,
  tangentPlaneTex,
  type GdId,
  type LsId,
  type Pt,
} from '~/math/gradfield';
import { contourLines } from '~/sims/core/contour';

// Closed forms checked with sympy on 2026-11-30 (screens/tools/ch10_planegrad_check.py): ∇(x² + 2y²) = (2x, 4y), at (1, 1)
// (2, 4); ∇(9 − x² − 2y²) at (2, 1) = (−4, −4); ∇(x e^y) at (2, 0) = (1, 2); ∇(y − sin x) at 0 = (−1, 1); the ellipsoid
// parametrisation satisfies x² + 2y² + 3z² = 6; integral curves of ∇(x² + 2y²): y = c x².

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
const DEG = Math.PI / 180;

describe('exact identities: gradient, rate, level curves', () => {
  it('f_x and f_y against centralDiff on a grid of each preset window', () => {
    const off: string[] = [];
    for (const id of GD_IDS) {
      const p = GD[id];
      for (const x of grid(p.window.x[0], p.window.x[1], 12)) {
        for (const y of grid(p.window.y[0], p.window.y[1], 12)) {
          if (!near(centralDiff((u) => p.f(u, y), x), p.fx(x, y), 1e-6)) off.push(`${id} fx (${x}, ${y})`);
          if (!near(centralDiff((u) => p.f(x, u), y), p.fy(x, y), 1e-6)) off.push(`${id} fy (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored gradients at the default points', () => {
    expect(grad('ellip', 1, 1)).toEqual([2, 4]);
    expect(Math.hypot(...grad('ellip', 1, 1))).toBeCloseTo(2 * Math.sqrt(5), 12);
    expect(grad('hill', 2, 1)).toEqual([-4, -4]);
    expect(grad('xy', 2, 1)).toEqual([1, 2]);
    expect(grad('xexp', 2, 0)).toEqual([1, 2]);
    expect(grad('wave', 0, 0)).toEqual([-1, 1]);
    for (const id of GD_IDS) expect(near(GD[id].f(...GD[id].a0) / GD[id].levelStep, Math.round(GD[id].f(...GD[id].a0) / GD[id].levelStep), 1e-12)).toBe(true);
  });

  it('rate = |∇f| cos(α − α_∇) for every direction on a grid, and its maximum over α is |∇f| at the gradient direction', () => {
    const off: string[] = [];
    for (const id of GD_IDS) {
      const a: Pt = GD[id].a0;
      const g = grad(id, a[0], a[1]);
      const m = Math.hypot(g[0], g[1]);
      const ag = gradAngle(id, a);
      if (ag === null) {
        off.push(`${id} no gradient angle`);
        continue;
      }
      let best = -Infinity;
      let bestDeg = 0;
      for (let d = 0; d < 360; d += 0.5) {
        const r = rate(id, a, d);
        if (!near(r, m * Math.cos((d - ag) * DEG), 1e-12)) off.push(`${id} d=${d}`);
        if (r > best) {
          best = r;
          bestDeg = d;
        }
      }
      if (!near(best, m, 1e-3)) off.push(`${id} max ${best} vs ${m}`);
      if (Math.abs(bestDeg - ag) > 0.5) off.push(`${id} argmax ${bestDeg} vs ${ag}`);
      if (!near(rate(id, a, ag + 180), -m, 1e-12)) off.push(`${id} steepest descent`);
      if (Math.abs(rate(id, a, ag + 90)) > 1e-12 * Math.max(1, m)) off.push(`${id} level direction`);
      const ang = angleToGrad(id, a, ag + 30);
      if (ang === null || !near(ang, 30, 1e-9)) off.push(`${id} angleToGrad`);
    }
    expect(off).toEqual([]);
  });

  it('rate is the derivative of f along the line a + tû at t = 0 (centralDiff)', () => {
    const off: string[] = [];
    for (const id of GD_IDS) {
      const a: Pt = GD[id].a0;
      for (let d = 0; d < 360; d += 15) {
        const u: Pt = [Math.cos(d * DEG), Math.sin(d * DEG)];
        const num = centralDiff((t) => GD[id].f(a[0] + t * u[0], a[1] + t * u[1]), 0);
        if (!near(num, rate(id, a, d), 1e-6)) off.push(`${id} d=${d}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('∇f is perpendicular to the level curve through a: along the marching-squares polyline the tangent dotted with ∇f is about 0', () => {
    const off: string[] = [];
    for (const id of GD_IDS) {
      const p = GD[id];
      const c = p.f(p.a0[0], p.a0[1]);
      const box = { xmin: p.window.x[0], xmax: p.window.x[1], ymin: p.window.y[0], ymax: p.window.y[1] };
      const lines = contourLines((x, y) => p.f(x, y) - c, box, { nx: 320, ny: 320, step: 1e6, offset: 0 });
      let segs = 0;
      for (const ln of lines) {
        for (let i = 0; i + 1 < ln.points.length; i++) {
          const [x0, y0] = ln.points[i];
          const [x1, y1] = ln.points[i + 1];
          const len = Math.hypot(x1 - x0, y1 - y0);
          if (len < 1e-9) continue;
          const g = grad(id, (x0 + x1) / 2, (y0 + y1) / 2);
          const gm = Math.hypot(g[0], g[1]);
          if (gm < 0.2) continue;
          segs++;
          const cos = ((x1 - x0) * g[0] + (y1 - y0) * g[1]) / (len * gm);
          if (Math.abs(cos) > 0.03) off.push(`${id} seg ${i} cos=${cos.toFixed(4)}`);
        }
      }
      if (segs < 20) off.push(`${id} only ${segs} segments`);
    }
    expect(off).toEqual([]);
  });

  it('levelBand counts the level strips and the field grid has one finite positive scale', () => {
    expect(levelBand('ellip', 1, 1)).toBe(1);
    expect(levelBand('ellip', 0, 0)).toBe(0);
    expect(levelBand('hill', 2, 1)).toBe(1);
    for (const id of GD_IDS) {
      const fg = fieldGrid(id);
      expect(fg.points.length).toBe(81);
      expect(fg.scale).toBeGreaterThan(0);
      expect(Number.isFinite(fg.scale)).toBe(true);
    }
  });
});

describe('convergence: the numerical steepest-ascent path', () => {
  it('on x² + 2y² the path stays on y = c x² (the exact curves of steepest ascent); the drift halves when ds halves (first order or better)', () => {
    const drift = (ds: number) => {
      const path = steepestPath('ellip', [1, 0.5], ds, Math.round(1.2 / ds));
      const c0 = 0.5 / 1;
      let worst = 0;
      for (const [x, y] of path) worst = Math.max(worst, Math.abs(y / (x * x) - c0));
      return worst;
    };
    const e1 = drift(0.1);
    const e2 = drift(0.05);
    const e3 = drift(0.025);
    expect(e1).toBeGreaterThan(0);
    expect(e2 / e1).toBeLessThan(0.55);
    expect(e3 / e2).toBeLessThan(0.55);
    expect(e3).toBeLessThan(0.01);
  });

  it('each step crosses the level curve at a right angle: the step direction is within ds·(bound) of ∇f at its start', () => {
    const off: string[] = [];
    for (const id of GD_IDS) {
      const p = GD[id];
      const ds = 0.02;
      const path = steepestPath(id, p.a0, ds, 150);
      for (let i = 0; i + 1 < path.length; i++) {
        const g = grad(id, path[i][0], path[i][1]);
        const gm = Math.hypot(g[0], g[1]);
        if (gm < 0.3) continue;
        const dx = path[i + 1][0] - path[i][0];
        const dy = path[i + 1][1] - path[i][1];
        const cos = (dx * g[0] + dy * g[1]) / (Math.hypot(dx, dy) * gm);
        if (Math.acos(Math.min(1, cos)) > 0.1) off.push(`${id} step ${i} angle ${Math.acos(Math.min(1, cos))}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('f grows along the path, and the path stops at a critical point', () => {
    const path = steepestPath('ellip', [1, 1], 0.05, 30);
    const f = GD.ellip.f;
    for (let i = 0; i + 1 < path.length; i++) expect(f(...path[i + 1])).toBeGreaterThan(f(...path[i]));
    expect(steepestPath('ellip', [0, 0], 0.05, 30).length).toBe(1);
  });
});

describe('level surfaces: param lies on F = c, ∇F is perpendicular to the surface, the plane, the cone vertex', () => {
  const cases: [LsId, number][] = [
    ['sphere', 1],
    ['ellipsoid', 1],
    ['hyper', 2],
    ['hyper', 1],
    ['hyper', 0.5],
    ['hyper', 0],
    ['hyper', -0.5],
    ['hyper', -2],
  ];

  it('param(θ, h) satisfies F = c on a grid of θ and of the valid h', () => {
    const off: string[] = [];
    for (const [id, a] of cases) {
      const s = levelSurface(id, a);
      for (const h of grid(s.hRange[0], s.hRange[1], 20)) {
        for (let k = 0; k < 12; k++) {
          const P = s.param((2 * Math.PI * k) / 12, h);
          if (!P) {
            if (!(s.hGap && Math.abs(h) < s.hGap[1] + 1e-9) && !(Math.abs(h) > s.hRange[1] - 1e-9 && id !== 'hyper')) off.push(`${id} a=${a} h=${h} null but valid`);
            continue;
          }
          if (!near(s.F(...P), s.c, 1e-12)) off.push(`${id} a=${a} h=${h} k=${k}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored F_x, F_y, F_z against centralDiff of F at points of the surface', () => {
    const off: string[] = [];
    for (const [id, a] of cases) {
      const s = levelSurface(id, a);
      for (const h of grid(s.hRange[0], s.hRange[1], 8)) {
        const P = s.param(0.7, h);
        if (!P) continue;
        if (!near(centralDiff((u) => s.F(u, P[1], P[2]), P[0]), s.Fx(...P), 1e-6)) off.push(`${id} a=${a} Fx h=${h}`);
        if (!near(centralDiff((u) => s.F(P[0], u, P[2]), P[1]), s.Fy(...P), 1e-6)) off.push(`${id} a=${a} Fy h=${h}`);
        if (!near(centralDiff((u) => s.F(P[0], P[1], u), P[2]), s.Fz(...P), 1e-6)) off.push(`${id} a=${a} Fz h=${h}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('∇F at param is perpendicular to ∂P/∂θ and ∂P/∂h (centralDiff of the parametrisation)', () => {
    const off: string[] = [];
    for (const [id, a] of cases) {
      const s = levelSurface(id, a);
      for (const h of grid(s.hRange[0], s.hRange[1], 10)) {
        for (const th of [0.3, 1.9, 4.4]) {
          const P = s.param(th, h);
          if (!P) continue;
          // stay off the edge of the valid h so both difference points exist
          if (!s.param(th, h - 2e-5) || !s.param(th, h + 2e-5)) continue;
          const g = [s.Fx(...P), s.Fy(...P), s.Fz(...P)];
          const gm = Math.hypot(g[0], g[1], g[2]);
          if (gm < 1e-6) continue;
          for (const dir of ['theta', 'h'] as const) {
            const d = [0, 1, 2].map((i) => centralDiff((u) => (dir === 'theta' ? s.param(u, h)![i] : s.param(th, u)![i]), dir === 'theta' ? th : h));
            const dm = Math.hypot(d[0], d[1], d[2]);
            if (dm < 1e-9) continue;
            const cos = (d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / (dm * gm);
            if (Math.abs(cos) > 1e-5) off.push(`${id} a=${a} ${dir} h=${h} th=${th} cos=${cos}`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('hyper with a = 0 has ∇F = 0 at the vertex and nowhere else; the other surfaces never', () => {
    expect(surfaceGrad('hyper', 1, 0, 0)).toEqual([0, 0, -0]);
    expect(tangentPlaneTex('hyper', [0, 0, 0], 0)).toBeNull();
    const off: string[] = [];
    for (const [id, a] of cases) {
      const s = levelSurface(id, a);
      for (const h of grid(s.hRange[0], s.hRange[1], 20)) {
        const g = surfaceGrad(id, 0.9, h, a);
        if (!g) continue;
        const zero = Math.hypot(...g) < 1e-12;
        if (zero !== (id === 'hyper' && a === 0 && h === 0)) off.push(`${id} a=${a} h=${h} zero=${zero}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('tangentPlaneTex is the exact plane F_x x + F_y y + F_z z = d at a point', () => {
    expect(tangentPlaneTex('sphere', [0, 0, 3])).toBe('6z = 18');
    expect(tangentPlaneTex('sphere', [1, 2, 2])).toBe('2x + 4y + 4z = 18');
    expect(tangentPlaneTex('ellipsoid', [1, 1, 1])).toBe('2x + 4y + 6z = 12');
    expect(tangentPlaneTex('hyper', [1, 1, 1], 1)).toBe('2x + 2y − 2z = 2');
    expect(tangentPlaneTex('hyper', [1, 0, 0], 1)).toBe('2x = 2');
    expect(tangentPlaneTex('hyper', [-1, 0, 0], 1)).toBe('−2x = 2');
  });

  it('the plane passes through its point and the three kinds of the family', () => {
    for (const [id, a] of cases) {
      const s = levelSurface(id, a);
      const P = s.param(1.1, Math.min(s.hRange[1], 1.3));
      if (!P) continue;
      const n = [s.Fx(...P), s.Fy(...P), s.Fz(...P)];
      const d = n[0] * P[0] + n[1] * P[1] + n[2] * P[2];
      // every point Q = P + t·(vector ⟂ n) is on the plane: check Q = P + n×e
      const e = [0.3, -0.2, 0.9];
      const v = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
      const Q = [P[0] + v[0], P[1] + v[1], P[2] + v[2]];
      expect(near(n[0] * Q[0] + n[1] * Q[1] + n[2] * Q[2], d, 1e-12)).toBe(true);
    }
    expect(LS_IDS.length).toBe(3);
  });

  it('clampH moves h out of the gap of the two-sheeted hyperboloid and into the range', () => {
    const s = levelSurface('hyper', -2);
    expect(clampH(s, 0)).toBeCloseTo(Math.SQRT2, 12);
    expect(clampH(s, -0.5)).toBeCloseTo(-Math.SQRT2, 12);
    expect(clampH(s, 2)).toBe(2);
    expect(clampH(s, 9)).toBe(2.5);
    expect(clampH(levelSurface('hyper', 1), 0)).toBe(0);
  });
});

describe('types', () => {
  it('ids are typed', () => {
    const ids: GdId[] = [...GD_IDS];
    expect(ids.length).toBe(5);
  });
});
