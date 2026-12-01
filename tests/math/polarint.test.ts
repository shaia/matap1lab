import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { simpson } from '~/math/multivar';
import {
  FN_IDS,
  GAUSS_FULL,
  GAUSS_HALF,
  GAUSS_LIMIT,
  GAUSS_QUARTER_TEX,
  PF,
  PR,
  PX,
  REGION_IDS,
  boundary,
  cellArea,
  cellAt,
  cellIndexAt,
  cells,
  exactValue,
  fnsFor,
  gaussQuarter,
  gaussSquare,
  numericValue,
  offered,
  polarSum,
  rMid,
  toPolar,
} from '~/math/polarint';
import { relativeError } from '~/math/vec';

/** an exact 0 (2x − y on a full turn) is a cancellation of symmetric halves: rounding of a sum of ~10⁴ terms of size ≤ 10 */
const ZERO_ABS = 1e-9;
const close = (a: number, b: number, rel: number) => (b === 0 ? Math.abs(a) < ZERO_ABS : relativeError(a, b) <= rel);

describe('exact identities: the stored table and the cells', () => {
  it('every PX value equals a 2D Simpson in (r, θ) of f · r', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      for (const f of FN_IDS) {
        const v = PX[g][f];
        if (!v) continue;
        // Simpson's error is ∝ h⁴ · f⁗: e^{r²} r on [0, 2] needs 400 panels per variable for 10⁻⁸
        const s = numericValue(g, f, true, 400);
        if (!close(s, v.value, 1e-8)) off.push(`${g}/${f}: Simpson ${s} vs ${v.text} = ${v.value}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the two numerical-only pairs match sympy (cardioid/exp, offset/exp)', () => {
    expect(exactValue('cardioid', 'exp')).toBeNull();
    expect(exactValue('offset', 'exp')).toBeNull();
    // sympy N(…, 15), screens/tools/polarint_check.py
    expect(relativeError(numericValue('cardioid', 'exp', true, 800), 36.0406191059437)).toBeLessThan(1e-9);
    expect(relativeError(numericValue('offset', 'exp', true, 800), 24.8876713683199)).toBeLessThan(1e-9);
    // the figure's default resolution (200 panels) is good to 10⁻⁷, far below the 4 digits it prints
    expect(relativeError(numericValue('cardioid', 'exp'), 36.0406191059437)).toBeLessThan(1e-7);
  });

  it('the table is complete: every offered pair is exact or one of the two numerical ones; inv only away from the origin', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      for (const f of FN_IDS) {
        const numericOnly = f === 'exp' && (g === 'cardioid' || g === 'offset');
        if (offered(g, f) && !PX[g][f] && !numericOnly) off.push(`${g}/${f} offered without a value`);
        if (!offered(g, f) && PX[g][f]) off.push(`${g}/${f} has a value but is not offered`);
        if (f === 'inv' && offered(g, f) !== PR[g].r1.f(PR[g].alpha.value) > 0) off.push(`${g}/inv offered wrongly`);
      }
      if (fnsFor(g).length !== FN_IDS.filter((f) => offered(g, f)).length) off.push(`${g} fnsFor`);
    }
    expect(off).toEqual([]);
  });

  it('the area column equals ∫ ½(r₂² − r₁²) dθ by Simpson and the value for f = 1', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      const p = PR[g];
      const s = simpson((th) => 0.5 * (p.r2.f(th) ** 2 - p.r1.f(th) ** 2), p.alpha.value, p.beta.value, 2000);
      if (relativeError(s, p.area.value) > 1e-10) off.push(`${g}: Simpson ${s} vs ${p.area.value}`);
      if (PX[g].one?.value !== p.area.value) off.push(`${g}: PX one ≠ area`);
    }
    expect(off).toEqual([]);
  });

  it('½(r_out² − r_in²)Δθ = r_mid Δr Δθ for every cell on a grid of radii and angles', () => {
    const off: string[] = [];
    for (let a = 0; a <= 3; a += 0.25) {
      for (let b = a; b <= 3.5; b += 0.25) {
        for (const dth of [0.01, 0.3, Math.PI / 7, 2]) {
          const lhs = cellArea(a, b, dth);
          const rhs = rMid(a, b) * (b - a) * dth;
          if (Math.abs(lhs - rhs) > 1e-14 * Math.max(1, lhs)) off.push(`${a} ${b} ${dth}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the cells tile the staircase: their areas add up to the polar sum of 1 (with r)', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      for (const [nr, nt] of [
        [1, 1],
        [4, 12],
        [7, 5],
      ]) {
        const sum = cells(g, nr, nt).reduce((acc, c) => acc + cellArea(c.rIn, c.rOut, c.th1 - c.th0), 0);
        if (relativeError(sum, polarSum(g, 'one', nr, nt)) > 1e-12) off.push(`${g} ${nr}×${nt}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('cellIndexAt finds every cell from its middle point (the inverse of cellAt)', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      for (const [nr, nt] of [
        [4, 12],
        [9, 31],
      ]) {
        for (let j = 0; j < nt; j++) {
          for (let i = 0; i < nr; i++) {
            const c = cellAt(g, nr, nt, i, j);
            if (c.r2 - c.r1 < 1e-9) continue; // a wedge of zero length has no inside
            const rm = rMid(c.rIn, c.rOut);
            const q = cellIndexAt(g, nr, nt, rm * Math.cos(c.thMid), rm * Math.sin(c.thMid));
            if (q.i !== i || q.j !== j) off.push(`${g} ${nr}×${nt} (${i}, ${j}) → (${q.i}, ${q.j})`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('every boundary point lies on the region: α ≤ θ ≤ β and r₁(θ) ≤ r ≤ r₂(θ), with r = r₁ or r = r₂ or θ at an end', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      const p = PR[g];
      for (const [x, y] of boundary(g, 120)) {
        const { r, th } = toPolar(g, x, y);
        if (r < 1e-12) continue; // the origin
        const t = th > p.beta.value + 1e-9 ? th - 2 * Math.PI : th; // the point at θ = α + 2π of a full turn
        const r1 = p.r1.f(t);
        const r2 = p.r2.f(t);
        const onEdge = Math.abs(r - r1) < 1e-9 || Math.abs(r - r2) < 1e-9 || Math.abs(t - p.alpha.value) < 1e-9 || Math.abs(t - p.beta.value) < 1e-9;
        if (!onEdge || r < r1 - 1e-9 || r > r2 + 1e-9) off.push(`${g} (${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every stored TeX renders under KaTeX strict', () => {
    const all: string[] = [GAUSS_QUARTER_TEX, GAUSS_LIMIT.tex, GAUSS_HALF.tex, GAUSS_FULL.tex];
    for (const g of REGION_IDS) {
      const p = PR[g];
      all.push(p.tex, p.alpha.tex, p.beta.tex, p.r1.tex, p.r2.tex, p.area.tex);
      for (const v of Object.values(PX[g])) if (v) all.push(v.tex);
    }
    for (const f of FN_IDS) all.push(PF[f].tex, PF[f].polarTex);
    const bad: string[] = [];
    for (const s of all) {
      try {
        katex.renderToString(s, { throwOnError: true, strict: 'error' });
      } catch {
        bad.push(s);
      }
    }
    expect(bad).toEqual([]);
  });

  it('each integrand in r, θ is f(r cos θ, r sin θ)', () => {
    const polar: Record<string, (r: number, t: number) => number> = {
      one: () => 1,
      r: (r) => r,
      exp: (r) => Math.exp(r * r),
      inv: (r) => 1 / (r * r),
      '2x-y': (r, t) => 2 * r * Math.cos(t) - r * Math.sin(t),
      x2: (r, t) => r * r * Math.cos(t) ** 2,
    };
    const off: string[] = [];
    for (const f of FN_IDS) {
      for (const r of [0.3, 1, 1.7]) {
        for (const t of [0.1, 1.2, 2.5, 4, 5.9]) {
          const a = PF[f].f(r * Math.cos(t), r * Math.sin(t));
          const b = polar[f](r, t);
          if (Math.abs(a - b) > 1e-12 * Math.max(1, Math.abs(b))) off.push(`${f} ${r} ${t}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('convergence: the polar Riemann sum', () => {
  it('polarSum → PX with error ∝ 1/n² (halving the cells divides the error by about 4)', () => {
    const off: string[] = [];
    for (const g of REGION_IDS) {
      for (const f of FN_IDS) {
        const v = PX[g][f];
        if (!v) continue;
        const e1 = Math.abs(polarSum(g, f, 16, 16) - v.value);
        const e2 = Math.abs(polarSum(g, f, 32, 32) - v.value);
        // the midpoint rule is exact for some pairs (1 on a disk, a linear integrand on a full turn): then both are rounding
        if (e1 < 1e-10 * Math.max(1, Math.abs(v.value))) {
          if (e2 > 1e-9 * Math.max(1, Math.abs(v.value))) off.push(`${g}/${f}: exact at 16 but not at 32`);
          continue;
        }
        const ratio = e1 / e2;
        if (!(ratio > 3.5 && ratio < 4.5)) off.push(`${g}/${f}: e16 ${e1}, e32 ${e2}, ratio ${ratio}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('without the factor r the sum tends to ∫∫ f dr dθ, a different number on the disk (except f = 1, where ∫₀² dr = ∫₀² r dr)', () => {
    const off: string[] = [];
    for (const f of ['r', 'exp', 'x2'] as const) {
      const noR = numericValue('disk', f, false);
      const s = polarSum('disk', f, 64, 64, false);
      if (relativeError(s, noR) > 2e-3) off.push(`${f}: sum ${s} vs ∫∫ f dr dθ ${noR}`);
      const exact = PX.disk[f]!.value;
      if (relativeError(noR, exact) < 0.05) off.push(`${f}: without r ${noR} is close to the right ${exact}`);
    }
    expect(off).toEqual([]);
    // the trap of the default state: the disk of radius 2 with f = 1 gives 4π both ways
    expect(relativeError(polarSum('disk', 'one', 4, 12, false), 4 * Math.PI)).toBeLessThan(1e-12);
    expect(relativeError(polarSum('disk', 'one', 4, 12, true), 4 * Math.PI)).toBeLessThan(1e-12);
    // and another region shows the slip with f = 1: the annulus, ∫₀^{2π}∫₁² dr dθ = 2π ≠ 3π
    expect(relativeError(polarSum('annulus', 'one', 4, 12, false), 2 * Math.PI)).toBeLessThan(1e-12);
  });
});

describe('analytic limits: the Gauss squeeze', () => {
  it('gaussQuarter(T) ≤ gaussSquare(T) ≤ gaussQuarter(T√2) for T on a grid', () => {
    const off: string[] = [];
    // T ≤ 4: beyond T ≈ 5 the gap (π/4)(e^{−T²} − e^{−2T²}) < 10⁻¹¹ is below Simpson's and the rounding's error
    for (let k = 1; k <= 80; k++) {
      const T = 0.05 * k;
      const lo = gaussQuarter(T);
      const mid = gaussSquare(T);
      const hi = gaussQuarter(T * Math.SQRT2);
      if (!(lo <= mid && mid <= hi)) off.push(`T = ${T}: ${lo} ≤ ${mid} ≤ ${hi}`);
    }
    expect(off).toEqual([]);
  });

  it('gaussQuarter(R) is the polar integral of e^{−r²} r over the quarter-disk (Simpson in r)', () => {
    const off: string[] = [];
    for (const R of [0.3, 1, 2, 3.5]) {
      const s = (Math.PI / 2) * simpson((r) => Math.exp(-r * r) * r, 0, R, 2000);
      if (relativeError(s, gaussQuarter(R)) > 1e-10) off.push(`R = ${R}`);
    }
    expect(off).toEqual([]);
  });

  it('both ends tend to π/4, so I(∞) = √π/2 and the full line gives √π', () => {
    expect(relativeError(gaussQuarter(6), GAUSS_LIMIT.value)).toBeLessThan(1e-14);
    expect(relativeError(gaussSquare(6), GAUSS_LIMIT.value)).toBeLessThan(1e-10);
    expect(relativeError(Math.sqrt(gaussSquare(6)), GAUSS_HALF.value)).toBeLessThan(1e-10);
    expect(relativeError(2 * GAUSS_HALF.value, GAUSS_FULL.value)).toBeLessThan(1e-15);
    // the gap between the ends closes: at T = 3 it is (π/4)(e^{−9} − e^{−18}) ≈ 9.7·10⁻⁵
    expect(gaussQuarter(3 * Math.SQRT2) - gaussQuarter(3)).toBeLessThan(1e-4);
  });
});
