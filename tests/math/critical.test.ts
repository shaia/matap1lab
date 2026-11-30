import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { CP, CP_IDS, discriminant, nullLines, quadForm, taylor1, taylor2, verdict, type CpId } from '~/math/critical';

// Closed forms and critical points checked with sympy on 2026-11-29 (screens/tools/ch10_presets.py).

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

describe('exact identities: stored partials and critical points', () => {
  it('f_x, f_y, f_xx, f_xy, f_yy against centralDiff on a grid of every preset', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      const s = CP[id];
      for (const x of grid(s.window.x[0], s.window.x[1], 8)) {
        for (const y of grid(s.window.y[0], s.window.y[1], 8)) {
          if (!near(centralDiff((u) => s.f(u, y), x), s.fx(x, y), 1e-6)) off.push(`${id} fx ${x},${y}`);
          if (!near(centralDiff((u) => s.f(x, u), y), s.fy(x, y), 1e-6)) off.push(`${id} fy ${x},${y}`);
          if (!near(centralDiff((u) => s.fx(u, y), x, 1e-4), s.fxx(x, y), 1e-5)) off.push(`${id} fxx ${x},${y}`);
          if (!near(centralDiff((u) => s.fx(x, u), y, 1e-4), s.fxy(x, y), 1e-5)) off.push(`${id} fxy(fx) ${x},${y}`);
          if (!near(centralDiff((u) => s.fy(u, y), x, 1e-4), s.fxy(x, y), 1e-5)) off.push(`${id} fxy(fy) ${x},${y}`);
          if (!near(centralDiff((u) => s.fy(x, u), y, 1e-4), s.fyy(x, y), 1e-5)) off.push(`${id} fyy ${x},${y}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('∇f = 0 at every stored point, the stored value is f there, and A, B, C, D match the closed-form second partials', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      const s = CP[id];
      for (const q of s.points) {
        const [x, y] = q.p;
        if (Math.abs(s.fx(x, y)) > 1e-12 || Math.abs(s.fy(x, y)) > 1e-12) off.push(`${id} grad ${q.ptext}`);
        if (!near(s.f(x, y), q.value, 1e-12)) off.push(`${id} value ${q.ptext}`);
        if (!near(s.fxx(x, y), q.A, 1e-12) || !near(s.fxy(x, y), q.B, 1e-12) || !near(s.fyy(x, y), q.C, 1e-12)) off.push(`${id} ABC ${q.ptext}`);
        if (!near(q.D, discriminant(q.A, q.B, q.C), 1e-12) || !near(q.D, q.A * q.C - q.B * q.B, 1e-12)) off.push(`${id} D ${q.ptext}`);
        if (q.decided !== Math.abs(q.D) > 1e-12) off.push(`${id} decided ${q.ptext}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored lists are the complete lists: a grid search of |∇f| finds no other zero in the window', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      const s = CP[id];
      for (const x of grid(s.window.x[0], s.window.x[1], 140)) {
        for (const y of grid(s.window.y[0], s.window.y[1], 140)) {
          const g = Math.hypot(s.fx(x, y), s.fy(x, y));
          if (g > 0.02) continue;
          if (!s.points.some((q) => Math.hypot(q.p[0] - x, q.p[1] - y) < 0.25)) off.push(`${id} ${x.toFixed(2)},${y.toFixed(2)} |grad|=${g.toFixed(4)}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored exact values: notes −1; cubic3 0 and −1; four −18, 18, −14, 14; xye ±1/e; D = 3, −9, 27, ±72, −1, 4/e²', () => {
    const v = (id: CpId, i: number) => CP[id].points[i];
    expect(v('notes', 0).value).toBe(-1);
    expect(v('notes', 0).D).toBe(3);
    expect(v('cubic3', 0).D).toBe(-9);
    expect(v('cubic3', 1).D).toBe(27);
    expect(CP.four.points.map((q) => q.value)).toEqual([-18, 18, -14, 14]);
    expect(CP.four.points.map((q) => q.D)).toEqual([72, 72, -72, -72]);
    expect(near(v('xye', 0).D, -1, 1e-12)).toBe(true);
    expect(near(v('xye', 1).value, 1 / Math.E, 1e-14)).toBe(true);
    expect(near(v('xye', 3).value, -1 / Math.E, 1e-14)).toBe(true);
    expect(near(v('xye', 2).D, 4 / Math.E ** 2, 1e-14)).toBe(true);
  });

  it('verdict on the stored A, B, C equals the kind wherever the test decides, and is undecided elsewhere', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      for (const q of CP[id].points) {
        const v = verdict(q.A, q.B, q.C);
        if (q.decided ? v !== q.kind : v !== 'undecided') off.push(`${id} ${q.ptext}: ${v} vs ${q.kind}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the kinds of the two D = 0 presets: quartic is a minimum (f ≥ 0), monkey is neither (f takes both signs)', () => {
    expect(CP.quartic.points[0].kind).toBe('min');
    expect(CP.monkey.points[0].kind).toBe('none');
    const f = CP.monkey.f;
    expect(f(0.1, 0)).toBeGreaterThan(0);
    expect(f(-0.1, 0)).toBeLessThan(0);
    let min = Infinity;
    for (const x of grid(-1, 1, 20)) for (const y of grid(-1, 1, 20)) min = Math.min(min, CP.quartic.f(x, y));
    expect(min).toBe(0);
  });
});

describe('the quadratic form and its null lines', () => {
  it('quadForm is AΔx² + 2BΔxΔy + CΔy² and D = AC − B²', () => {
    expect(quadForm(2, -1, 2, 1, 1)).toBe(2 - 2 + 2);
    expect(quadForm(1, 0, -1, 3, 2)).toBe(9 - 4);
    expect(discriminant(2, -1, 2)).toBe(3);
  });

  it('verdict over the slider grid (A, B, C ∈ −3…3 step 0.5) agrees with the sign of Q on a circle', () => {
    const off: string[] = [];
    const vals = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5);
    for (const A of vals)
      for (const B of vals)
        for (const C of vals) {
          const v = verdict(A, B, C);
          let pos = false;
          let neg = false;
          for (let k = 0; k < 90; k++) {
            const th = (2 * Math.PI * k) / 90;
            const q = quadForm(A, B, C, Math.cos(th), Math.sin(th));
            if (q > 1e-9) pos = true;
            if (q < -1e-9) neg = true;
          }
          const expected = pos && neg ? 'saddle' : pos && !neg && discriminant(A, B, C) > 0 ? 'min' : neg && !pos && discriminant(A, B, C) > 0 ? 'max' : 'undecided';
          // a sampled sign pattern cannot see a barely indefinite form between samples, so only compare where D is not tiny
          if (Math.abs(discriminant(A, B, C)) > 0.4 && v !== expected) off.push(`${A},${B},${C}: ${v} vs ${expected}`);
        }
    expect(off).toEqual([]);
  });

  it('nullLines: Q vanishes along every returned direction; two lines for D < 0, one for D = 0 with (A, B, C) ≠ 0, none otherwise', () => {
    const off: string[] = [];
    const vals = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5);
    for (const A of vals)
      for (const B of vals)
        for (const C of vals) {
          const L = nullLines(A, B, C);
          const D = discriminant(A, B, C);
          const zero = A === 0 && B === 0 && C === 0;
          const want = zero ? 0 : D < -1e-12 ? 2 : Math.abs(D) <= 1e-12 ? (A === C && B === 0 ? 0 : 1) : 0;
          if (L.length !== want) off.push(`count ${A},${B},${C}: ${L.length} vs ${want}`);
          for (const th of L) if (Math.abs(quadForm(A, B, C, Math.cos(th), Math.sin(th))) > 1e-9) off.push(`zero ${A},${B},${C} θ=${th}`);
        }
    expect(off).toEqual([]);
  });
});

describe('analytic limits: the Taylor polynomials', () => {
  it('f − taylor2 = o(r²): the ratio shrinks at least 5-fold when r shrinks 10-fold (collected over every preset, point and direction)', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      const s = CP[id];
      for (const a of [...s.points.map((q) => q.p), [0.3, -0.2] as const]) {
        for (let k = 0; k < 12; k++) {
          const th = (2 * Math.PI * k) / 12 + 0.1;
          const ratio = (r: number) => Math.abs(s.f(a[0] + r * Math.cos(th), a[1] + r * Math.sin(th)) - taylor2(id, a, r * Math.cos(th), r * Math.sin(th))) / (r * r);
          const r1 = ratio(0.1);
          const r2 = ratio(0.01);
          if (r2 > 0.2 * r1 + 1e-10) off.push(`${id} ${a} θ=${th.toFixed(2)}: ${r1} → ${r2}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('f − taylor1 ≈ ½Q at a critical point: taylor2 − taylor1 = ½Q exactly', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      for (const q of CP[id].points) {
        for (const [dx, dy] of [[0.3, 0.1], [-0.2, 0.5], [0.07, -0.4]]) {
          const lhs = taylor2(id, q.p, dx, dy) - taylor1(id, q.p, dx, dy);
          if (!near(lhs, 0.5 * quadForm(q.A, q.B, q.C, dx, dy), 1e-12)) off.push(`${id} ${q.ptext}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('at a decided point f − f₀ has the sign of the quadratic form on a small circle (r = 0.001; collected)', () => {
    const off: string[] = [];
    for (const id of CP_IDS) {
      const s = CP[id];
      for (const q of s.points) {
        if (!q.decided) continue;
        const r = 0.001;
        for (let k = 0; k < 72; k++) {
          const th = (2 * Math.PI * k) / 72 + 0.03;
          const dx = r * Math.cos(th);
          const dy = r * Math.sin(th);
          const Q = quadForm(q.A, q.B, q.C, dx, dy);
          if (Math.abs(Q) < 0.05 * r * r) continue;
          const df = s.f(q.p[0] + dx, q.p[1] + dy) - q.value;
          if (Math.sign(df) !== Math.sign(Q)) off.push(`${id} ${q.ptext} θ=${th.toFixed(2)}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});
