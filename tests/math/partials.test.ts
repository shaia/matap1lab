import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { SP, SP_IDS, dirDeriv, grad, mixedQuotient, partialSlope, quotient, sliceAt, unit, type SpId, type Vec2 } from '~/math/partials';

// Closed forms checked with sympy on 2026-11-30: for x·e^{xy}: f_x = (1+xy)e^{xy}, f_y = x²e^{xy}, f_xx = y(2+xy)e^{xy},
// f_xy = x(2+xy)e^{xy} (the brief's first draft said 3x + x²y: wrong), f_yy = x³e^{xy}; sin x cos y: f_xy = −cos x sin y.

/** |num − exact| ≤ tol·max(1, |exact|) */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (w: readonly [number, number, number, number], n = 8): Vec2[] => {
  const out: Vec2[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) out.push([w[0] + ((w[1] - w[0]) * i) / n + 0.013, w[2] + ((w[3] - w[2]) * j) / n - 0.007]);
  return out;
};
const ANGLES = [0, 30, 45, 90, 137, 180, 225, 270, 333];

describe('exact identities: the stored derivatives', () => {
  it('fx, fy, fxx, fxy, fyy against centralDiff of the stored f and of the stored first partials', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      const s = SP[id];
      for (const [x, y] of grid(s.window)) {
        const checks: [string, number, number][] = [
          ['fx', centralDiff((u) => s.f(u, y), x), s.fx(x, y)],
          ['fy', centralDiff((u) => s.f(x, u), y), s.fy(x, y)],
          ['fxx', centralDiff((u) => s.fx(u, y), x), s.fxx(x, y)],
          ['fxy', centralDiff((u) => s.fx(x, u), y), s.fxy(x, y)],
          ['fyx', centralDiff((u) => s.fy(u, y), x), s.fxy(x, y)],
          ['fyy', centralDiff((u) => s.fy(x, u), y), s.fyy(x, y)],
        ];
        for (const [name, num, exact] of checks) if (!near(num, exact, 1e-6)) off.push(`${id} ${name} (${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('f_xy = f_yx: two orders of centralDiff of f itself agree with the stored f_xy', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      const s = SP[id];
      for (const [x, y] of grid(s.window, 4)) {
        const h = 1e-3;
        const xy = centralDiff((v) => centralDiff((u) => s.f(u, v), x, h), y, h); // d/dy of (d/dx f)
        const yx = centralDiff((u) => centralDiff((v) => s.f(u, v), y, h), x, h); // d/dx of (d/dy f)
        if (!near(xy, s.fxy(x, y), 1e-4) || !near(yx, s.fxy(x, y), 1e-4)) off.push(`${id} (${x}, ${y}) ${xy} ${yx} ${s.fxy(x, y)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('dirDeriv = the derivative of the slice at t = 0 (centralDiff), for every preset, point and direction', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      for (const [x, y] of grid(SP[id].window, 4)) {
        for (const deg of ANGLES) {
          const d = centralDiff((t) => sliceAt(id, [x, y], deg, t), 0);
          if (!near(dirDeriv(id, [x, y], deg), d, 1e-6)) off.push(`${id} (${x}, ${y}) ${deg}°`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('D_û f along the axes is the partial: û = (1, 0) gives f_x, û = (0, 1) gives f_y; the slice at t = 0 is f(a)', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      for (const a of grid(SP[id].window, 4)) {
        const g = grad(id, a[0], a[1]);
        if (!near(dirDeriv(id, a, 0), g[0], 1e-12) || !near(dirDeriv(id, a, 90), g[1], 1e-12)) off.push(`${id} ${a}`);
        if (sliceAt(id, a, 123, 0) !== SP[id].f(a[0], a[1])) off.push(`${id} slice(0) ${a}`);
        if (partialSlope(id, 'x', a) !== g[0] || partialSlope(id, 'y', a) !== g[1]) off.push(`${id} partialSlope ${a}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('û is a unit vector and the default point is inside the window', () => {
    const off: string[] = [];
    for (let d = 0; d < 360; d += 7) if (Math.abs(Math.hypot(...unit(d)) - 1) > 1e-15) off.push(`deg ${d}`);
    for (const id of SP_IDS) {
      const [a, b] = SP[id].a0;
      const w = SP[id].window;
      if (a < w[0] || a > w[1] || b < w[2] || b > w[3]) off.push(`${id} a0 outside`);
    }
    expect(off).toEqual([]);
  });
});

describe('analytic limits: the quotients', () => {
  const ERR = (id: SpId, a: Vec2, deg: number, h: number) => Math.abs(quotient(id, a, deg, h) - dirDeriv(id, a, deg));

  it('quotient → dirDeriv with error ∝ h: the error at h/10 is at most 0.12× the error at h (collected)', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      const a = SP[id].a0;
      for (const deg of [0, 45, 90, 200]) {
        const e1 = ERR(id, a, deg, 0.1);
        const e2 = ERR(id, a, deg, 0.01);
        const e3 = ERR(id, a, deg, 0.001);
        // a slice that happens to be linear has error 0 at every h: nothing to compare
        if (e1 < 1e-9) continue;
        if (!(e2 <= 0.12 * e1 && e3 <= 0.12 * e2 + 1e-9)) off.push(`${id} ${deg}° e=${e1}, ${e2}, ${e3}`);
        if (e3 > 0.01 * Math.max(1, Math.abs(dirDeriv(id, a, deg))) * 1) off.push(`${id} ${deg}° still far at h = 0.001: ${e3}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('mixedQuotient → f_xy (= f_yx) with error ∝ h: the error shrinks tenfold with h (collected)', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      for (const a of [SP[id].a0, [0.3, -0.4] as Vec2]) {
        const exact = SP[id].fxy(a[0], a[1]);
        const e = (h: number) => Math.abs(mixedQuotient(id, a, h) - exact);
        const [e1, e2, e3] = [e(0.1), e(0.01), e(0.001)];
        if (e1 < 1e-9) continue; // a polynomial whose f_xy is constant: the quotient is exact
        if (!(e2 <= 0.12 * e1 && e3 <= 0.2 * e2)) off.push(`${id} ${a} e=${e1}, ${e2}, ${e3}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the mixed quotient is the same four values read in either order (it is symmetric in x and y by construction)', () => {
    const off: string[] = [];
    for (const id of SP_IDS) {
      const f = SP[id].f;
      const [x, y] = SP[id].a0;
      const h = 0.37;
      const xThenY = f(x + h, y + h) - f(x, y + h) - (f(x + h, y) - f(x, y)); // Δy of (Δx f)
      const yThenX = f(x + h, y + h) - f(x + h, y) - (f(x, y + h) - f(x, y)); // Δx of (Δy f)
      if (!near(xThenY, yThenX, 1e-12) || !near(xThenY / (h * h), mixedQuotient(id, [x, y], h), 1e-12)) off.push(id);
    }
    expect(off).toEqual([]);
  });

  it('the notes-style value: x²y at (1, 2): f_x = 4, f_y = 1, f_xy = 2; the slice along û = (1, 1)/√2 has derivative 5/√2', () => {
    expect(grad('x2y', 1, 2)).toEqual([4, 1]);
    expect(SP.x2y.fxy(1, 2)).toBe(2);
    expect(near(dirDeriv('x2y', [1, 2], 45), 5 / Math.SQRT2, 1e-12)).toBe(true);
  });
});
