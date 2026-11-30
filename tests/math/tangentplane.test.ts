import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { SMOOTH_IDS, TP, TP_IDS, plane, planeAt, ratio, remainder, scaledPatch, xy2Psi, zoomSup, type Pt, type TpId } from '~/math/tangentplane';

// Closed forms checked with sympy on 2026-11-30 (screens/tools/ch10_planegrad_check.py): xy² at (1, 2):
// f(1 + h, 2 + k) − (4 + 4h + 4k) = k² + 4hk + hk²; fold: f_x = y³/r³, f_y = x³/r³; propeller: f_x = y(y² − x²)/r⁴,
// f_y = x(x² − y²)/r⁴; sin x cos y at (π/4, π/4): f = f_x = ½, f_y = −½, plane z = (x − y + 1)/2.

/** |num − exact| ≤ tol·max(1, |exact|): relative, with an absolute floor where the exact value is 0 */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

describe('exact identities: the stored partials, the plane, the remainder of xy²', () => {
  it('f_x and f_y against centralDiff on a grid, away from the origin of the three that break there', () => {
    const off: string[] = [];
    for (const id of TP_IDS) {
      const p = TP[id];
      for (const x of grid(-2, 2, 16)) {
        for (const y of grid(-2, 2, 16)) {
          if (Math.hypot(x, y) < 0.2) continue;
          if (!near(centralDiff((u) => p.f(u, y), x), p.fx(x, y) ?? NaN, 1e-6)) off.push(`${id} fx (${x}, ${y})`);
          if (!near(centralDiff((u) => p.f(x, u), y), p.fy(x, y) ?? NaN, 1e-6)) off.push(`${id} fy (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored psi of xy² at (1, 2) is k² + 4hk + hk² on a grid (exact to rounding)', () => {
    const off: string[] = [];
    for (const h of grid(-1, 1, 20)) {
      for (const k of grid(-1, 1, 20)) {
        const psi = remainder('xy2', [1, 2], h, k);
        if (psi === null || !near(psi, xy2Psi(h, k), 1e-12)) off.push(`h=${h} k=${k}`);
      }
    }
    expect(off).toEqual([]);
    const pl = plane('xy2', [1, 2]);
    expect(pl).toEqual({ z0: 4, fx: 4, fy: 4 });
  });

  it('the plane passes through the point of the graph, and a0Plane matches the computed plane', () => {
    const off: string[] = [];
    for (const id of TP_IDS) {
      const p = TP[id];
      const pl = plane(id, p.a0);
      if (!p.a0Plane) {
        if (pl !== null && id === 'cone') off.push('cone a0 should have no plane');
        continue;
      }
      if (!pl) {
        off.push(`${id} no plane at a0`);
        continue;
      }
      if (!near(planeAt(pl, p.a0, p.a0[0], p.a0[1]), p.f(p.a0[0], p.a0[1]), 1e-12)) off.push(`${id} through the point`);
      if (!near(pl.z0, p.a0Plane.z0, 1e-12) || !near(pl.fx, p.a0Plane.fx, 1e-12) || !near(pl.fy, p.a0Plane.fy, 1e-12)) off.push(`${id} a0Plane`);
    }
    expect(off).toEqual([]);
  });

  it('differentiable is false only at the origin of cone, fold, propeller', () => {
    for (const id of TP_IDS) {
      const p = TP[id];
      expect(p.differentiable(1.3, -0.7)).toBe(true);
      expect(p.differentiable(0, 0)).toBe(p.smooth);
    }
    expect(SMOOTH_IDS).toEqual(['paraboloid', 'xy2', 'wave']);
  });
});

describe('analytic limits: flattening, and the three that do not flatten', () => {
  it('smooth presets: the sampled supremum of |psi|/r tends to 0 in proportion to w', () => {
    const off: string[] = [];
    for (const id of SMOOTH_IDS) {
      const a = TP[id].a0;
      const s1 = zoomSup(id, a, 0.1);
      const s2 = zoomSup(id, a, 0.01);
      const s3 = zoomSup(id, a, 0.001);
      if (s1 === null || s2 === null || s3 === null) {
        off.push(`${id} null`);
        continue;
      }
      if (!(s1 > 0)) off.push(`${id} s1 not positive`);
      if (Math.abs(s2 / s1 - 0.1) > 0.02) off.push(`${id} s2/s1 = ${s2 / s1}`);
      if (Math.abs(s3 / s2 - 0.1) > 0.02) off.push(`${id} s3/s2 = ${s3 / s2}`);
    }
    expect(off).toEqual([]);
  });

  it('smooth presets: the zoomed patch g tends to the plane f_x X + f_y Y with error at most C·w', () => {
    const off: string[] = [];
    for (const id of SMOOTH_IDS) {
      const a = TP[id].a0;
      const pl = plane(id, a);
      if (!pl) {
        off.push(`${id} no plane`);
        continue;
      }
      const errAt = (w: number) => {
        const g = scaledPatch(id, a, w);
        let worst = 0;
        for (const X of grid(-1, 1, 8)) for (const Y of grid(-1, 1, 8)) worst = Math.max(worst, Math.abs(g(X, Y) - (pl.fx * X + pl.fy * Y)));
        return worst;
      };
      const e1 = errAt(0.1);
      const e2 = errAt(0.01);
      if (Math.abs(e2 / e1 - 0.1) > 0.03) off.push(`${id} e2/e1 = ${e2 / e1}`);
      if (!(errAt(0.001) < 0.02 * Math.max(1, Math.abs(pl.fx) + Math.abs(pl.fy)))) off.push(`${id} still far at w = 0.001`);
    }
    expect(off).toEqual([]);
  });

  it('fold: the supremum of |psi|/r over the circle is exactly 1/2 for every radius (stored and sampled)', () => {
    const off: string[] = [];
    expect(TP.fold.supClosed?.(0.37)).toBe(0.5);
    for (const w of [1e-3, 1e-2, 0.1, 0.5, 2]) {
      const s = zoomSup('fold', [0, 0], w);
      if (s === null || !near(s, 0.5, 1e-9)) off.push(`w=${w} sup=${s}`);
    }
    expect(off).toEqual([]);
  });

  it('fold: the zoomed patch does not depend on w (the graph is homogeneous of degree 1)', () => {
    const off: string[] = [];
    const g1 = scaledPatch('fold', [0, 0], 1);
    const g2 = scaledPatch('fold', [0, 0], 0.001);
    for (const X of grid(-1, 1, 10)) for (const Y of grid(-1, 1, 10)) if (!near(g1(X, Y), g2(X, Y), 1e-9)) off.push(`(${X}, ${Y})`);
    expect(off).toEqual([]);
  });

  it('fold is continuous at the origin: |f| <= r/2 on a polar grid', () => {
    const off: string[] = [];
    for (const r of [1e-6, 1e-3, 0.1, 1]) {
      for (let i = 0; i < 72; i++) {
        const th = (2 * Math.PI * i) / 72;
        if (Math.abs(TP.fold.f(r * Math.cos(th), r * Math.sin(th))) > r / 2 + 1e-15) off.push(`r=${r} th=${i}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('propeller: the supremum of |psi|/r is 1/(2w) (grows like 1/w), and f = 1/2 along y = x however near the origin', () => {
    const off: string[] = [];
    for (const w of [1e-3, 1e-2, 0.1, 1]) {
      const s = zoomSup('propeller', [0, 0], w);
      if (s === null || !near(s * w, 0.5, 1e-9)) off.push(`w=${w} sup·w=${s === null ? null : s * w}`);
      if (!near(TP.propeller.supClosed?.(w) ?? NaN, 1 / (2 * w), 1e-12)) off.push(`closed w=${w}`);
    }
    for (const t of [1e-2, 1e-4, 1e-6]) if (!near(TP.propeller.f(t, t), 0.5, 1e-12)) off.push(`f(${t}, ${t})`);
    expect(TP.propeller.f(0, 0)).toBe(0);
    expect(off).toEqual([]);
  });

  it('cone: no partials at the origin (the one-sided quotients are +1 and −1), partials away from it', () => {
    expect(plane('cone', [0, 0])).toBeNull();
    expect(zoomSup('cone', [0, 0], 0.1)).toBeNull();
    expect(remainder('cone', [0, 0], 0.1, 0.1)).toBeNull();
    expect(ratio('cone', [0, 0], 0.1, 0.1)).toBeNull();
    const q = (h: number) => (TP.cone.f(h, 0) - TP.cone.f(0, 0)) / h;
    expect(q(1e-3)).toBe(1);
    expect(q(-1e-3)).toBe(-1);
    const away: Pt = [1, 1];
    expect(plane('cone', away)).not.toBeNull();
    expect(TP.cone.fx(3, 4)).toBeCloseTo(0.6, 12);
  });

  it('every smooth preset has a plane at a point a away from a0 and the ratio there also tends to 0', () => {
    const off: string[] = [];
    for (const id of TP_IDS as readonly TpId[]) {
      const a: Pt = [0.6, -0.9];
      if (!TP[id].differentiable(a[0], a[1])) continue;
      const s1 = zoomSup(id, a, 0.05);
      const s2 = zoomSup(id, a, 0.005);
      if (s1 === null || s2 === null || !(s2 < 0.2 * s1)) off.push(`${id} ${s1} ${s2}`);
    }
    expect(off).toEqual([]);
  });
});
