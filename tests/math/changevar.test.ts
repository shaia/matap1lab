import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError } from '~/math/analysis';
import {
  CV,
  CV_IDS,
  N_MAX,
  boxImage,
  cellAt,
  cellAtXY,
  cellBox,
  cellImage,
  cellMid,
  changeSum,
  cvTex,
  fixCell,
  fixN,
  imageArea,
  jAt,
  jinvAt,
  linCell,
  rescaleCell,
  steps,
  type CvId,
} from '~/math/changevar';
import { shoelace } from '~/math/jacobmap';
import { det, simpson } from '~/math/multivar';

// Closed forms checked with sympy on 2026-12-01 (screens/tools/changevar_check.py, values also in
// screens/tools/ch12_presets.py): J of rotated −1/2, parallelogram 1/3, hyperbola −1/(2u), elliptic 2u, polar u; Jinv
// −2, 3, −2y/x, 1/√(x² + 4y²), 1/√(x² + y²); J·Jinv(map) = 1; the transformed integrands uv/2, (u + v)/9,
// v^{3/2}/(2u^{3/2}), 2u, u³ cos v sin v; the values 2, 3, (√2 − 1/√3)(10√5 − 2/5), 2π, 15/8.

const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

/** interior points of D* (5% in from each side: polar / elliptic's inverse is singular at u = 0 and at the seam) */
const inner = (id: CvId, n = 8) => {
  const b = CV[id].box;
  const pad = (r: readonly [number, number]) => [r[0] + 0.05 * (r[1] - r[0]), r[1] - 0.05 * (r[1] - r[0])] as const;
  const [u0, u1] = pad(b.u);
  const [v0, v1] = pad(b.v);
  const out: [number, number][] = [];
  for (const u of grid(u0, u1, n)) for (const v of grid(v0, v1, n)) out.push([u, v]);
  return out;
};

/** a 2D Simpson over D* of a function of (u, v) */
const simpson2 = (id: CvId, g: (u: number, v: number) => number, m = 600) => {
  const b = CV[id].box;
  return simpson((u) => simpson((v) => g(u, v), b.v[0], b.v[1], m), b.u[0], b.u[1], m);
};

describe('changevar: exact identities of the stored closed forms', () => {
  it('inverse ∘ map = identity and map ∘ inverse = identity on a grid of D*', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const P = CV[id];
      for (const [u, v] of inner(id)) {
        const [x, y] = P.map.fn(u, v);
        const [uu, vv] = P.inverse.fn(x, y);
        if (Math.abs(uu - u) > 1e-12 * Math.max(1, Math.abs(u)) || Math.abs(vv - v) > 1e-12 * Math.max(1, Math.abs(v))) off.push(`${id} inv∘map (${u}, ${v})`);
        const [xx, yy] = P.map.fn(uu, vv);
        if (Math.abs(xx - x) > 1e-12 * Math.max(1, Math.abs(x)) || Math.abs(yy - y) > 1e-12 * Math.max(1, Math.abs(y))) off.push(`${id} map∘inv (${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('J = ∂(x, y)/∂(u, v) matches det of the central differences of the map', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const F = CV[id].map.fn;
      for (const [u, v] of inner(id)) {
        const J = [
          [centralDiff((s) => F(s, v)[0], u), centralDiff((t) => F(u, t)[0], v)],
          [centralDiff((s) => F(s, v)[1], u), centralDiff((t) => F(u, t)[1], v)],
        ];
        const D = det(J);
        // central differences with h = 1e-5: error O(h²) plus rounding ~1e-11 / h
        if (relativeError(D, jAt(id, u, v)) > 1e-6) off.push(`${id} (${u}, ${v}): ${D} vs ${jAt(id, u, v)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('Jinv = ∂(u, v)/∂(x, y) matches det of the central differences of the inverse, and J · Jinv = 1', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const P = CV[id];
      const G = P.inverse.fn;
      for (const [u, v] of inner(id)) {
        const [x, y] = P.map.fn(u, v);
        const Ji = det([
          [centralDiff((s) => G(s, y)[0], x), centralDiff((t) => G(x, t)[0], y)],
          [centralDiff((s) => G(s, y)[1], x), centralDiff((t) => G(x, t)[1], y)],
        ]);
        if (relativeError(Ji, jinvAt(id, u, v)) > 1e-6) off.push(`${id} Jinv (${u}, ${v}): ${Ji} vs ${jinvAt(id, u, v)}`);
        const prod = jAt(id, u, v) * jinvAt(id, u, v);
        if (Math.abs(prod - 1) > 1e-13) off.push(`${id} J·Jinv (${u}, ${v}) = ${prod}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored transformed integrand is f(x(u, v), y(u, v))·|J| on a grid of D*', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const P = CV[id];
      for (const [u, v] of inner(id)) {
        const [x, y] = P.map.fn(u, v);
        const a = P.fxy.f(x, y) * Math.abs(P.J.f(u, v));
        const b = P.fJ.f(u, v);
        if (Math.abs(a - b) > 1e-13 * Math.max(1, Math.abs(b))) off.push(`${id} (${u}, ${v}): ${a} vs ${b}`);
      }
    }
    expect(off).toEqual([]);
  });

  // Simpson's error is O(h⁴); hyperbola's u^{−3/2} near u = ½ needs m = 600 per axis for 1e−9
  it('every stored value equals a 2D Simpson in (u, v) of f(x(u, v), y(u, v))·|J|', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const P = CV[id];
      const s = simpson2(id, (u, v) => {
        const [x, y] = P.map.fn(u, v);
        return P.fxy.f(x, y) * Math.abs(P.J.f(u, v));
      });
      if (relativeError(s, P.value.v) > 1e-9) off.push(`${id}: ${s} vs ${P.value.v}`);
    }
    expect(off).toEqual([]);
  });

  it('rotated and parallelogram: the value also by a direct x-y computation over D (vertical strips, split at x = 1)', () => {
    const strips = (f: (x: number, y: number) => number, lo: (x: number) => number, hi: (x: number) => number, a: number, b: number) =>
      simpson((x) => simpson((y) => f(x, y), lo(x), hi(x), 40), a, b, 40);
    // rotated: 0 ≤ x + y ≤ 2, 0 ≤ x − y ≤ 2: x ∈ [0, 1] between −x and x, x ∈ [1, 2] between x − 2 and 2 − x
    const fr = CV.rotated.fxy.f;
    const rot = strips(fr, (x) => -x, (x) => x, 0, 1) + strips(fr, (x) => x - 2, (x) => 2 - x, 1, 2);
    // parallelogram: 0 ≤ 2x − y ≤ 3, 0 ≤ x + y ≤ 3: x ∈ [0, 1] between −x and 2x, x ∈ [1, 2] between 2x − 3 and 3 − x
    const fp = CV.parallelogram.fxy.f;
    const par = strips(fp, (x) => -x, (x) => 2 * x, 0, 1) + strips(fp, (x) => 2 * x - 3, (x) => 3 - x, 1, 2);
    // polynomial integrands of degree ≤ 3 on each strip piece: Simpson is exact up to rounding
    expect(Math.abs(rot - CV.rotated.value.v)).toBeLessThan(1e-12);
    expect(Math.abs(par - CV.parallelogram.value.v)).toBeLessThan(1e-12);
  });

  it('the midpoint sum is exact for every n where the transformed integrand is bilinear (rotated, parallelogram, elliptic)', () => {
    const off: string[] = [];
    for (const id of ['rotated', 'parallelogram', 'elliptic'] as const) {
      for (let n = 1; n <= N_MAX; n++) {
        const s = changeSum(id, n);
        if (relativeError(s, CV[id].value.v) > 1e-13) off.push(`${id} n = ${n}: ${s}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('withJ = false is the sum of f ΔuΔv: |J| constant gives the value / |J| (rotated ×2, parallelogram ×3)', () => {
    expect(relativeError(changeSum('rotated', 4, false), 2 * CV.rotated.value.v)).toBeLessThan(1e-13);
    expect(relativeError(changeSum('parallelogram', 4, false), 3 * CV.parallelogram.value.v)).toBeLessThan(1e-13);
    // elliptic: f = 1, so the sum without |J| is the area of D*, 2π, not the area of D
    expect(relativeError(changeSum('elliptic', 7, false), 2 * Math.PI)).toBeLessThan(1e-13);
  });

  it('every readout TeX renders in KaTeX strict mode', () => {
    const bad: string[] = [];
    for (const id of CV_IDS) {
      for (const [k, t] of Object.entries(cvTex(id))) {
        try {
          katex.renderToString(t, { throwOnError: true, strict: 'error' });
        } catch (e) {
          bad.push(`${id}.${k}: ${(e as Error).message}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('changevar: convergence', () => {
  it('changeSum → value with error ∝ 1/n² (hyperbola, polar): halving the cells divides the error by ≈ 4', () => {
    const off: string[] = [];
    for (const id of ['hyperbola', 'polar'] as const) {
      const V = CV[id].value.v;
      // the asymptotic regime: hyperbola's u^{−3/2} near u = ½ is pre-asymptotic below n = 16 (ratio 3.4 at n = 8)
      let prev = Math.abs(changeSum(id, 16) - V);
      for (const n of [32, 64, 128]) {
        const e = Math.abs(changeSum(id, n) - V);
        const r = prev / e;
        if (!(r > 3.8 && r < 4.2)) off.push(`${id} n = ${n}: ratio ${r}`);
        prev = e;
      }
      // the figure's finest grid agrees to 1% (hyperbola 0.52%, polar 0.12%)
      if (relativeError(changeSum(id, N_MAX), V) > 1e-2) off.push(`${id} n = 16: ${changeSum(id, N_MAX)}`);
    }
    expect(off).toEqual([]);
  });

  it('imageArea / (Δu Δv) → |J(u*, v*)| as a centred cell shrinks: error ∝ h² (every preset)', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      for (const [u, v] of inner(id, 3)) {
        const J = Math.abs(jAt(id, u, v));
        let prev = NaN;
        for (const h of [0.08, 0.04, 0.02, 0.01]) {
          const A = Math.abs(shoelace(boxImage(id, u - h / 2, u + h / 2, v - h / 2, v + h / 2, 64)));
          const e = Math.abs(A / (h * h) - J) / J;
          if (e > 0.02) off.push(`${id} (${u}, ${v}) h = ${h}: error ${e}`);
          // the error falls (by ≈ 4 per halving, until it reaches the shoelace's sampling floor)
          if (Number.isFinite(prev) && prev > 1e-7 && e > prev / 2.5) off.push(`${id} (${u}, ${v}) h = ${h}: ${prev} → ${e}`);
          prev = e;
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the cells of the n × n grid: their image areas sum to the area of D = ∬_{D*} |J|, each close to |J(u*, v*)| ΔuΔv', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const n = 16;
      const [du, dv] = steps(id, n);
      const area = simpson2(id, (u, v) => Math.abs(jAt(id, u, v)), 100);
      let sum = 0;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const A = imageArea(id, i, j, n);
          sum += A;
          const [u, v] = cellMid(id, i, j, n);
          // second order in the cell's size: worst at hyperbola's column u ∈ [½, 0.656] (≈ (Δu)² J″/(24 J) ≈ 0.8%)
          if (relativeError(A, Math.abs(jAt(id, u, v)) * du * dv) > 2e-2) off.push(`${id} cell (${i}, ${j})`);
        }
      }
      if (relativeError(sum, area) > 1e-3) off.push(`${id} total ${sum} vs ${area}`);
    }
    expect(off).toEqual([]);
  });
});

describe('changevar: the grid and the figure helpers', () => {
  it('cellAt and cellAtXY find the cell of every midpoint and of its image; nothing outside D*', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      for (const n of [1, 4, 7, 16]) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const [u, v] = cellMid(id, i, j, n);
            const c = cellAt(id, n, u, v);
            if (!c || c[0] !== i || c[1] !== j) off.push(`${id} uv n = ${n} (${i}, ${j})`);
            const [x, y] = CV[id].map.fn(u, v);
            const d = cellAtXY(id, n, x, y);
            if (!d || d[0] !== i || d[1] !== j) off.push(`${id} xy n = ${n} (${i}, ${j})`);
          }
        }
      }
      const b = CV[id].box;
      if (cellAt(id, 4, b.u[0] - 0.01, b.v[0]) !== null || cellAt(id, 4, b.u[1], b.v[1] + 0.01) !== null) off.push(`${id} outside`);
    }
    expect(cellAtXY('hyperbola', 4, -1, 1)).toBeNull();
    expect(cellAtXY('polar', 4, 0.5, 0.5)).toBeNull();
    expect(off).toEqual([]);
  });

  it('cellBox, cellImage and linCell: the image starts at the image of the corner; the parallelogram has area |J(u*, v*)| ΔuΔv', () => {
    const off: string[] = [];
    for (const id of CV_IDS) {
      const n = 5;
      const [du, dv] = steps(id, n);
      for (const [i, j] of [[0, 0], [2, 3], [4, 4]] as const) {
        const [u0, , v0] = cellBox(id, i, j, n);
        const img = cellImage(id, i, j, n, 10);
        const c = CV[id].map.fn(u0, v0);
        if (img.length !== 40 || img[0][0] !== c[0] || img[0][1] !== c[1]) off.push(`${id} image (${i}, ${j})`);
        const [u, v] = cellMid(id, i, j, n);
        const par = Math.abs(shoelace(linCell(id, i, j, n)));
        if (relativeError(par, Math.abs(jAt(id, u, v)) * du * dv) > 1e-6) off.push(`${id} lin (${i}, ${j}): ${par}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('fixN, fixCell and rescaleCell keep indices inside the grid and the cell in place', () => {
    expect(fixN(0)).toBe(1);
    expect(fixN(12.4)).toBe(12);
    expect(fixN(40)).toBe(16);
    expect(fixCell([5, -1], 4)).toEqual([3, 0]);
    expect(fixCell([1.4, 2.6], 4)).toEqual([1, 3]);
    expect(rescaleCell([1, 1], 4, 12)).toEqual([4, 4]);
    expect(rescaleCell([4, 4], 12, 4)).toEqual([1, 1]);
    expect(rescaleCell([3, 0], 4, 1)).toEqual([0, 0]);
    expect(rescaleCell([0, 15], 16, 4)).toEqual([0, 3]);
  });
});
