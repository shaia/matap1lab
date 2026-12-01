import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  LAMINA_IDS,
  LM,
  balancePoint,
  centroid,
  constantRho,
  cRange,
  dist2,
  fixC,
  inertia,
  inside,
  integrand,
  laminaCells,
  momentAbout,
  momentScale,
  outline,
  plateIntegral,
  rho,
  riemannCentre,
  riemannInertia,
  riemannMass,
  sideMoments,
  type LaminaId,
} from '~/math/lamina';

// Closed forms checked with sympy on 2026-12-01 (screens/tools/lamina_check.py, screens/tools/ch12_presets.py): every
// M, x̄, ȳ, I_x, I_y, I_z and geometric centroid stored in LM; the net moment ∬ (x − c) ρ dA = M(x̄ − c) symbolically in c.

/** |num − exact| ≤ tol · max(1, |exact|): relative, or absolute against an exact 0 (x̄ = 0 on symmetric plates) */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

describe('lamina: exact identities', () => {
  it('every stored M, x̄, ȳ, I_x, I_y, I_z equals a nested Simpson integral of its definition', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      const l = LM[id];
      const r = (x: number, y: number) => rho(id, x, y);
      const M = plateIntegral(id, r);
      const checks: [string, number, number][] = [
        ['M', M, l.M.value],
        ['x̄', plateIntegral(id, (x, y) => x * r(x, y)) / M, l.xbar.value],
        ['ȳ', plateIntegral(id, (x, y) => y * r(x, y)) / M, l.ybar.value],
        ['I_x', plateIntegral(id, (x, y) => y * y * r(x, y)), l.Ix.value],
        ['I_y', plateIntegral(id, (x, y) => x * x * r(x, y)), l.Iy.value],
        ['I_z', plateIntegral(id, (x, y) => (x * x + y * y) * r(x, y)), l.Iz.value],
      ];
      for (const [k, num, exact] of checks) if (!near(num, exact, 1e-8)) off.push(`${id} ${k}: ${num} vs ${exact}`);
    }
    expect(off).toEqual([]);
  });

  it('the geometric centroid is the ρ = 1 centre, and equals the centre of mass when ρ is constant', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      const A = plateIntegral(id, () => 1);
      const c = centroid(id);
      if (!near(plateIntegral(id, (x) => x) / A, c.x.value, 1e-8)) off.push(`${id} x`);
      if (!near(plateIntegral(id, (_x, y) => y) / A, c.y.value, 1e-8)) off.push(`${id} y`);
      if (constantRho(id) && (c.x.value !== LM[id].xbar.value || c.y.value !== LM[id].ybar.value)) off.push(`${id} constant ρ`);
    }
    // ρ not constant: the centre of mass and the centroid are apart on the presets the figure's ba-dense task names
    for (const id of ['plate-y', 'disk-1x', 'tri-x'] as LaminaId[]) {
      const c = centroid(id);
      if (Math.hypot(c.x.value - LM[id].xbar.value, c.y.value - LM[id].ybar.value) < 0.04) off.push(`${id} apart`);
    }
    expect(off).toEqual([]);
  });

  it('I_z = I_x + I_y for every plate (d² = x² + y²)', () => {
    const off = LAMINA_IDS.filter((id) => !near(LM[id].Ix.value + LM[id].Iy.value, LM[id].Iz.value, 1e-14));
    expect(off).toEqual([]);
    expect(inertia('disk', 'z').value).toBe(LM.disk.Iz.value);
  });

  it('momentAbout(c = x̄) = 0, and momentAbout is M(x̄ − c): the side moments differ by it at every c', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      for (const axis of ['x', 'y'] as const) {
        if (momentAbout(id, axis, balancePoint(id, axis)) !== 0) off.push(`${id} ${axis} at the balance point`);
        const [lo, hi] = cRange(id, axis);
        for (const c of grid(lo, hi, 6)) {
          const s = sideMoments(id, axis, c);
          if (!near(s.upper - s.lower, momentAbout(id, axis, c), 1e-7)) off.push(`${id} ${axis} c = ${c}`);
          if (s.lower < -1e-12 || s.upper < -1e-12) off.push(`${id} ${axis} c = ${c}: a negative side`);
          if (Math.max(s.lower, s.upper) > momentScale(id, axis) * (1 + 1e-9)) off.push(`${id} ${axis} c = ${c}: above the bar scale`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the default balance line of each preset lies in its range and is not at the centre of mass (≥ 0.25 away)', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      for (const axis of ['x', 'y'] as const) {
        const c = LM[id].c0[axis];
        if (fixC(id, axis, c) !== c) off.push(`${id} ${axis} out of range`);
        if (Math.abs(c - balancePoint(id, axis)) < 0.25) off.push(`${id} ${axis} too close`);
        if (Math.round(c * 100) / 100 !== c) off.push(`${id} ${axis} off the 0.01 grid`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the outline lies on the boundary: every vertex satisfies one describing inequality with equality', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      for (const [x, y] of outline(id, 24)) {
        const p = LM[id].pieces.find((q) => x >= q.a && x <= q.b);
        if (!p || Math.min(Math.abs(y - p.g1.f(x)), Math.abs(y - p.g2.f(x))) > 1e-12) off.push(`${id} (${x}, ${y})`);
        if (!inside(id, x, y)) off.push(`${id} (${x}, ${y}) outside`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the d² of each axis and the TeX strings render with KaTeX in strict mode', () => {
    expect(dist2('z', 3, 4)).toBe(25);
    expect(dist2('x', 3, 4)).toBe(16);
    expect(dist2('y', 3, 4, [1, 0])).toBe(4);
    const bad: string[] = [];
    const tex = (s: string, w: string) => {
      try {
        katex.renderToString(s, { throwOnError: true, strict: 'error' });
      } catch {
        bad.push(`${w}: ${s}`);
      }
    };
    for (const id of LAMINA_IDS) {
      const l = LM[id];
      tex(l.regionTex, `${id} region`);
      tex(l.rho.tex, `${id} ρ`);
      for (const k of ['M', 'xbar', 'ybar', 'Ix', 'Iy', 'Iz'] as const) tex(l[k].tex, `${id} ${k}`);
      tex(l.centroid.x.tex, `${id} cx`);
      tex(l.centroid.y.tex, `${id} cy`);
      for (const p of l.pieces) {
        tex(p.g1.tex, `${id} g1`);
        tex(p.g2.tex, `${id} g2`);
      }
      for (const a of ['x', 'y', 'z'] as const) tex(integrand(id, a).tex, `${id} integrand ${a}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('lamina: convergence of the Riemann probes', () => {
  it('the clipped cells tile the plate: each between 0 and ΔxΔy, together the midpoint sum of the strip lengths', () => {
    // the clipped areas come from 8 sub-columns per cell with the exact y-overlap, so their total is EXACTLY the midpoint
    // sum of g₂ − g₁ over the 8n sub-columns (an identity); that sum → the area as n grows (the convergence test below)
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      const [x0, x1, y0, y1] = LM[id].box;
      for (const n of [4, 12, 24]) {
        const cells = laminaCells(id, n);
        const full = ((x1 - x0) / n) * ((y1 - y0) / n);
        if (cells.some((c) => c.area <= 0 || c.area > full * (1 + 1e-12))) off.push(`${id} n = ${n} cell area`);
        const w = (x1 - x0) / (8 * n);
        let mid = 0;
        for (let k = 0; k < 8 * n; k++) {
          const x = x0 + (k + 0.5) * w;
          const p = LM[id].pieces.find((q) => x >= q.a && x <= q.b);
          if (p) mid += Math.max(0, p.g2.f(x) - p.g1.f(x)) * w;
        }
        if (relativeError(cells.reduce((s, c) => s + c.area, 0), mid) > 1e-12) off.push(`${id} n = ${n} total`);
      }
    }
    expect(off).toEqual([]);
  });

  it('riemannMass, riemannCentre and riemannInertia → the stored values, the error shrinking as n grows', () => {
    const off: string[] = [];
    for (const id of LAMINA_IDS) {
      const l = LM[id];
      const err = (n: number) => {
        const [cx, cy] = riemannCentre(id, n);
        return Math.max(
          Math.abs(riemannMass(id, n) - l.M.value) / l.M.value,
          Math.abs(cx - l.xbar.value) / Math.max(1, Math.abs(l.xbar.value)),
          Math.abs(cy - l.ybar.value) / Math.max(1, Math.abs(l.ybar.value)),
          ...(['x', 'y', 'z'] as const).map((a) => Math.abs(riemannInertia(id, a, n) - inertia(id, a).value) / inertia(id, a).value),
        );
      };
      const e16 = err(16);
      const e96 = err(96);
      if (!(e96 < 5e-4)) off.push(`${id} n = 96: ${e96}`);
      if (!(e96 < e16 / 8)) off.push(`${id} not shrinking: ${e16} → ${e96}`);
    }
    expect(off).toEqual([]);
  });

  it('the inertia probe about an axis through another centre is the sum of d² ρ ΔA with that centre', () => {
    // about the vertical line x = 1 through (1, 0): ∬ (x − 1)² ρ dA, by Simpson
    const id: LaminaId = 'tri-x';
    const exact = plateIntegral(id, (x, y) => (x - 1) ** 2 * rho(id, x, y));
    expect(relativeError(riemannInertia(id, 'y', 96, [1, 0]), exact)).toBeLessThan(1e-3);
  });
});
